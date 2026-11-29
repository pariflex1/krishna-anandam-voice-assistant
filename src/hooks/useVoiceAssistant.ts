"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_LANGUAGE, projectInfo, properties } from "@/data/project";
import {
  isSpeechRecognitionSupported,
  SpeechRecognitionService,
  type SpeechErrorCode,
} from "@/services/speech/SpeechRecognition";
import {
  isSpeechSynthesisSupported,
  SpeechSynthesisService,
} from "@/services/speech/SpeechSynthesis";
import { normalizeMobile } from "@/services/visit/VisitFlow";
import type {
  ActivePanel,
  AIProviderName,
  ChatMessage,
  ChatResponse,
  ChatTurn,
  LanguageCode,
  UIAction,
  VisitFlow,
  VoiceState,
} from "@/types";

const STORAGE_KEY = "krishna-anandam-voice-language";
const RESUME_LISTENING_DELAY_MS = 250;

function initialWelcomeText(language: LanguageCode): string {
  if (language === "hi-IN") {
    return `नमस्ते जी! मैं ${projectInfo.name} का AI सहायक हूँ। आप विला, प्लॉट, कीमत, लोकेशन या सुविधाओं के बारे में पूछ सकते हैं।`;
  }
  if (language === "en-US") {
    return `Namaste! I am the AI assistant for ${projectInfo.name}. You can ask about villas, plots, pricing, location or amenities.`;
  }
  return `Namaste Ji! Main ${projectInfo.name} ka AI assistant hoon. Aap villa, plot, price, location ya amenities ke baare mein poochh sakte hain.`;
}

function welcomeDoneText(language: LanguageCode): string {
  if (language === "hi-IN") {
    return "धन्यवाद! आपका स्वागत संदेश व्हाट्सएप पर भेज दिया गया है।";
  }
  if (language === "en-US") {
    return "Thank you! Your welcome message has been sent on WhatsApp.";
  }
  return "Thank you! Aapka welcome message WhatsApp par bhej diya gaya hai.";
}

function fallbackErrorText(language: LanguageCode): string {
  if (language === "en-US") {
    return "Sorry, I couldn't get an answer just now. Please try again or contact the sales team.";
  }
  if (language === "hi-IN") {
    return "क्षमा करें, अभी उत्तर नहीं मिल सका। कृपया दोबारा कोशिश करें या सेल्स टीम से संपर्क करें।";
  }
  return "Maaf kijiye, abhi jawab nahi mil paya. Dobara try karein ya sales team se contact karein.";
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function recognitionErrorMessage(code: SpeechErrorCode): string {
  switch (code) {
    case "not-allowed":
      return "Microphone access was blocked. Please allow microphone permission and try again.";
    case "no-speech":
      return "I didn't catch that. Please speak again.";
    case "network":
      return "Voice recognition needs an internet connection. Please check your network or type your question.";
    case "audio-capture":
      return "No microphone was found. Please connect a microphone or type your question.";
    case "unsupported":
      return "Voice input isn't supported in this browser. Please type your question below.";
    default:
      return "Sorry, I couldn't hear that. Please try again or type your question.";
  }
}

export function useVoiceAssistant() {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const stateRef = useRef<VoiceState>("idle");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);

  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<ActivePanel | null>(null);
  const [provider, setProvider] = useState<AIProviderName | null>(null);
  const [visitFlow, setVisitFlow] = useState<VisitFlow | undefined>(undefined);
  const visitFlowRef = useRef<VisitFlow | undefined>(undefined);

  const [language, setLanguageState] = useState<LanguageCode>(DEFAULT_LANGUAGE);
  const languageRef = useRef<LanguageCode>(DEFAULT_LANGUAGE);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundRef = useRef(true);

  const [rate, setRateState] = useState(1);
  const rateRef = useRef(1);

  const recognitionRef = useRef<SpeechRecognitionService | null>(null);
  const synthesisRef = useRef<SpeechSynthesisService | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sendRef = useRef<(text: string) => void>(() => {});
  const resumeTimerRef = useRef<number | null>(null);
  const continuousRef = useRef(false);
  const welcomedRef = useRef(false);
  const welcomeSentRef = useRef(false);
  const customerDetailsRef = useRef<{ name: string; mobile: string } | null>(null);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const setState = useCallback((next: VoiceState) => {
    stateRef.current = next;
    setVoiceState(next);
  }, []);

  const pushMessage = useCallback((message: ChatMessage) => {
    messagesRef.current = [...messagesRef.current, message];
    setMessages(messagesRef.current);
  }, []);

  const applyActions = useCallback((actions: UIAction[] | undefined) => {
    if (!actions || actions.length === 0) return;

    for (const action of actions) {
      switch (action.type) {
        case "show_property": {
          const property = properties.find(
            (item) => item.id === action.property_id,
          );
          if (property) {
            setActivePanel({ type: "property", propertyId: property.id });
          }
          break;
        }
        case "show_project_location":
          setActivePanel({ type: "location" });
          break;
        case "show_amenities":
          setActivePanel({ type: "amenities" });
          break;
        case "show_gallery":
          setActivePanel({ type: "gallery" });
          break;
        case "show_layout":
          setActivePanel({ type: "layout" });
          break;
        case "show_unit_plan":
          setActivePanel({ type: "unit_plan" });
          break;
        case "show_finance":
          setActivePanel({ type: "finance" });
          break;
        case "show_contact_options":
          setActivePanel({ type: "contact" });
          break;
      }
    }
  }, []);

  const speak = useCallback(
    (text: string, language: LanguageCode, onComplete?: () => void) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (stateRef.current === "speaking") setState("idle");
        onComplete?.();
      };

      if (soundRef.current && synthesisRef.current) {
        setState("speaking");
        const hindiVoice = language === "hi-IN" || language === "en-IN";
        synthesisRef.current.speak(
          text,
          hindiVoice ? "hi-IN" : language,
          {
            rate: rateRef.current,
            preferFemale: hindiVoice,
            onEnd: finish,
            onError: finish,
          },
        );
      } else {
        finish();
      }
    },
    [setState],
  );

  const resumeListening = useCallback(() => {
    if (!continuousRef.current || !recognitionRef.current) return;

    clearResumeTimer();
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      if (!continuousRef.current || !recognitionRef.current) return;
      recognitionRef.current.start(true);
    }, RESUME_LISTENING_DELAY_MS);
  }, [clearResumeTimer]);

  const sendWelcome = useCallback(
    async (name: string, mobile: string, onComplete?: () => void) => {
      const normalized = normalizeMobile(mobile);
      const cleanName = name.trim();
      const complete = () => onComplete?.();

      if (!normalized || !cleanName || welcomeSentRef.current) {
        complete();
        return;
      }

      welcomeSentRef.current = true;
      customerDetailsRef.current = { name: cleanName, mobile: normalized };

      try {
        const response = await fetch("/api/whatsapp/welcome", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: cleanName, mobile: normalized }),
        });
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          throw new Error(
            payload?.error ?? "Unable to send the welcome message.",
          );
        }

        const text = welcomeDoneText(languageRef.current);
        pushMessage({
          id: createId(),
          role: "assistant",
          text,
          lang: languageRef.current,
          at: Date.now(),
        });
        speak(text, languageRef.current, complete);
      } catch (caught) {
        welcomeSentRef.current = false;
        const message =
          caught instanceof Error
            ? caught.message
            : "Unable to send the welcome message.";
        setError(message);
        setState("error");
        pushMessage({
          id: createId(),
          role: "assistant",
          text: fallbackErrorText(languageRef.current),
          lang: languageRef.current,
          at: Date.now(),
        });
        window.setTimeout(() => {
          if (stateRef.current === "error") setState("idle");
          complete();
        }, 4500);
      }
    },
    [pushMessage, setState, speak],
  );

  const pushInitialWelcome = useCallback(() => {
    if (welcomedRef.current) return;
    welcomedRef.current = true;

    visitFlowRef.current = undefined;
    setVisitFlow(undefined);

    const text = initialWelcomeText(languageRef.current);
    pushMessage({
      id: createId(),
      role: "assistant",
      text,
      lang: languageRef.current,
      at: Date.now(),
    });
  }, [pushMessage]);

  const pauseRecognitionForResponse = useCallback(() => {
    clearResumeTimer();
    recognitionRef.current?.pause();
  }, [clearResumeTimer]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      pauseRecognitionForResponse();
      synthesisRef.current?.cancel();
      abortRef.current?.abort();
      setError(null);
      setInterim("");
      setState("thinking");

      const useLang = languageRef.current;
      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        text: trimmed,
        lang: useLang,
        at: Date.now(),
      };
      pushMessage(userMessage);

      const history: ChatTurn[] = messagesRef.current
        .filter((message) => message.id !== userMessage.id)
        .slice(-12)
        .map((message) => ({ role: message.role, content: message.text }));

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history,
            language: useLang,
            visitFlow: visitFlowRef.current,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            payload?.error ?? `Request failed (${response.status})`,
          );
        }

        const data = (await response.json()) as ChatResponse;
        const replyLanguage = data.replyLanguage ?? useLang;

        pushMessage({
          id: createId(),
          role: "assistant",
          text: data.reply,
          lang: replyLanguage,
          at: Date.now(),
        });

        setProvider(data.provider);
        if (data.visitFlow) {
          visitFlowRef.current = data.visitFlow;
          setVisitFlow(data.visitFlow);
          const { name, mobile } = data.visitFlow.details;
          if (name && mobile) {
            customerDetailsRef.current = { name, mobile };
          }
        }
        applyActions(data.actions);

        const details = data.visitFlow?.details;
        const shouldSendWelcome =
          data.visitSubmission?.status === "saved" &&
          !welcomeSentRef.current &&
          Boolean(details?.name && details?.mobile);

        speak(data.reply, replyLanguage, () => {
          if (shouldSendWelcome && details?.name && details?.mobile) {
            void sendWelcome(details.name, details.mobile, resumeListening);
          } else {
            resumeListening();
          }
        });
      } catch (caught) {
        if ((caught as Error).name === "AbortError") return;

        const message =
          caught instanceof Error
            ? caught.message
            : "Something went wrong. Please try again.";
        setError(message);
        setState("error");
        pushMessage({
          id: createId(),
          role: "assistant",
          text: fallbackErrorText(useLang),
          lang: useLang,
          at: Date.now(),
        });
        window.setTimeout(() => {
          if (stateRef.current === "error") setState("idle");
          resumeListening();
        }, 4500);
      }
    },
    [
      applyActions,
      pauseRecognitionForResponse,
      pushMessage,
      resumeListening,
      sendWelcome,
      setState,
      speak,
    ],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  useEffect(() => {
    const recognitionSupported = isSpeechRecognitionSupported();
    const synthesisSupported = isSpeechSynthesisSupported();

    if (synthesisSupported) {
      synthesisRef.current = new SpeechSynthesisService();
    }

    if (recognitionSupported) {
      recognitionRef.current = new SpeechRecognitionService({
        onStart: () => setState("listening"),
        onInterim: (text) => setInterim(text),
        onFinal: (text) => {
          setInterim("");
          if (stateRef.current === "thinking" || stateRef.current === "speaking") return;
          recognitionRef.current?.pause();
          sendRef.current(text);
        },
        onError: (code) => {
          setInterim("");
          if (code === "aborted") return;
          if (code === "no-speech" && continuousRef.current) {
            if (stateRef.current === "listening") setState("idle");
            return;
          }
          if (code !== "no-speech") continuousRef.current = false;
          clearResumeTimer();
          recognitionRef.current?.abort();
          setError(recognitionErrorMessage(code));
          setState("error");
          window.setTimeout(() => {
            if (stateRef.current === "error") setState("idle");
            if (continuousRef.current) resumeListening();
          }, 4500);
        },
        onEnd: () => {
          setInterim("");
          if (stateRef.current === "listening" && !continuousRef.current) {
            setState("idle");
          }
        },
      });
      recognitionRef.current.setLanguage(languageRef.current);
    }

    const saved = window.localStorage.getItem(STORAGE_KEY);
    const restored: LanguageCode | null =
      saved === "en-IN" || saved === "en-US" || saved === "hi-IN"
        ? saved === "hi-IN" || saved === "en-US"
          ? saved
          : "en-IN"
        : null;

    queueMicrotask(() => {
      if (restored) {
        languageRef.current = restored;
        setLanguageState(restored);
        recognitionRef.current?.setLanguage(restored);
      }
      pushInitialWelcome();
    });

    return () => {
      continuousRef.current = false;
      clearResumeTimer();
      recognitionRef.current?.dispose();
      synthesisRef.current?.dispose();
      abortRef.current?.abort();
    };
  }, [clearResumeTimer, pushInitialWelcome, resumeListening, setState]);

  const startListening = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setError(
        "Voice input isn't supported in this browser. Please type your question below.",
      );
      setState("error");
      window.setTimeout(() => {
        if (stateRef.current === "error") setState("idle");
      }, 4500);
      return;
    }

    clearResumeTimer();
    synthesisRef.current?.cancel();
    abortRef.current?.abort();
    setError(null);
    setInterim("");
    continuousRef.current = true;
    recognition.start(true);
    setState("listening");
  }, [clearResumeTimer, setState]);

  const toggleMic = useCallback(() => {
    const current = stateRef.current;

    if (current === "listening") {
      continuousRef.current = false;
      clearResumeTimer();
      recognitionRef.current?.stop();
      setState("idle");
      return;
    }

    if (current === "thinking" || current === "speaking") {
      continuousRef.current = true;
      clearResumeTimer();
      synthesisRef.current?.cancel();
      abortRef.current?.abort();
      startListening();
      return;
    }

    startListening();
  }, [clearResumeTimer, setState, startListening]);

  const stopSpeaking = useCallback(() => {
    synthesisRef.current?.cancel();
    if (stateRef.current === "speaking") setState("idle");
    resumeListening();
  }, [resumeListening, setState]);

  const setLanguage = useCallback(
    (next: LanguageCode) => {
      languageRef.current = next;
      setLanguageState(next);
      recognitionRef.current?.setLanguage(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
      setError(null);
      if (stateRef.current === "error") setState("idle");
    },
    [setState],
  );

  const toggleSound = useCallback(() => {
    setSoundEnabled((previous) => {
      const next = !previous;
      soundRef.current = next;
      if (!next) {
        synthesisRef.current?.cancel();
        if (stateRef.current === "speaking") setState("idle");
        resumeListening();
      }
      return next;
    });
  }, [resumeListening, setState]);

  const setRate = useCallback((next: number) => {
    const clamped = Math.min(1.4, Math.max(0.6, next));
    rateRef.current = clamped;
    setRateState(clamped);
  }, []);

  const dismissPanel = useCallback(() => setActivePanel(null), []);

  const dismissError = useCallback(() => {
    setError(null);
    if (stateRef.current === "error") setState("idle");
  }, [setState]);

  const clearConversation = useCallback(() => {
    continuousRef.current = false;
    clearResumeTimer();
    recognitionRef.current?.abort();
    synthesisRef.current?.cancel();
    abortRef.current?.abort();
    welcomedRef.current = false;
    welcomeSentRef.current = false;
    customerDetailsRef.current = null;
    messagesRef.current = [];
    setMessages([]);
    visitFlowRef.current = undefined;
    setVisitFlow(undefined);
    setActivePanel(null);
    setProvider(null);
    setError(null);
    setInterim("");
    setState("idle");
    pushInitialWelcome();
  }, [clearResumeTimer, pushInitialWelcome, setState]);

  return {
    voiceState,
    messages,
    interim,
    error,
    activePanel,
    provider,
    visitFlow,
    language,
    soundEnabled,
    rate,
    sendText: send,
    toggleMic,
    stopSpeaking,
    setLanguage,
    toggleSound,
    setRate,
    dismissPanel,
    dismissError,
    clearConversation,
  };
}
