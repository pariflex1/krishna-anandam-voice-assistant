"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_LANGUAGE, properties } from "@/data/project";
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
const WELCOME_IDLE_MS = 60_000;

function welcomePromptText(language: LanguageCode): string {
  if (language === "hi-IN") {
    return "चैट समाप्त करने से पहले, कृपया अपना नाम और 10 अंकों का व्हाट्सएप नंबर बताएँ ताकि मैं आपको स्वागत संदेश भेज सकूँ।";
  }
  if (language === "en-US") {
    return "Before we finish, please share your name and 10-digit WhatsApp number so I can send you a welcome message.";
  }
  return "Chat khatam karne se pehle, kripya apna naam aur 10-digit WhatsApp number batayein taaki main aapko welcome message bhej sakoon.";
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

function welcomeInvalidText(language: LanguageCode): string {
  if (language === "hi-IN") {
    return "कृपया अपना नाम और मान्य 10 अंकों का मोबाइल नंबर एक ही संदेश में बताइए।";
  }
  if (language === "en-US") {
    return "Please share your name and a valid 10-digit mobile number together.";
  }
  return "Kripya apna naam aur valid 10-digit mobile number ek hi message mein batayein.";
}

function parseWelcomeDetails(text: string): { name: string; mobile: string } | null {
  const match = text.match(/(?:\+?91[\s-]*)?([6-9]\d{9})/);
  const mobile = match?.[1] ?? null;
  if (!mobile || normalizeMobile(mobile) !== mobile) return null;

  const name = match
    ? text
        .replace(match[0], " ")
        .replace(/[,\-:|]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";

  return name ? { name, mobile } : null;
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
      return "I didn't catch that. Please tap the mic and try again.";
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

function fallbackErrorText(language: LanguageCode): string {
  if (language === "en-US") {
    return "Sorry, I couldn't get an answer just now. Please try again or contact the sales team.";
  }
  if (language === "hi-IN") {
    return "क्षमा करें, अभी उत्तर नहीं मिल सका। कृपया दोबारा कोशिश करें या सेल्स टीम से संपर्क करें।";
  }
  return "Maaf kijiye, abhi jawab nahi mil paya. Dobara try karein ya sales team se contact karein.";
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
  const welcomeTimerRef = useRef<number | null>(null);
  const welcomePromptedRef = useRef(false);
  const welcomeSentRef = useRef(false);
  const customerDetailsRef = useRef<{ name: string; mobile: string } | null>(null);

  const clearWelcomeTimer = useCallback(() => {
    if (welcomeTimerRef.current !== null) {
      window.clearTimeout(welcomeTimerRef.current);
      welcomeTimerRef.current = null;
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

  const sendWelcome = useCallback(
    async (name: string, mobile: string) => {
      const normalized = normalizeMobile(mobile);
      const cleanName = name.trim();
      if (!normalized || !cleanName || welcomeSentRef.current) return;

      clearWelcomeTimer();
      welcomePromptedRef.current = false;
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

        welcomeSentRef.current = true;
        const text = welcomeDoneText(languageRef.current);
        pushMessage({
          id: createId(),
          role: "assistant",
          text,
          lang: languageRef.current,
          at: Date.now(),
        });

        if (soundRef.current && synthesisRef.current) {
          setState("speaking");
          const hindiVoice =
            languageRef.current === "hi-IN" ||
            languageRef.current === "en-IN";
          synthesisRef.current.speak(
            text,
            hindiVoice ? "hi-IN" : languageRef.current,
            {
              rate: rateRef.current,
              preferFemale: hindiVoice,
              onEnd: () => {
                if (stateRef.current === "speaking") setState("idle");
              },
              onError: () => {
                if (stateRef.current === "speaking") setState("idle");
              },
            },
          );
        } else {
          setState("idle");
        }
      } catch (caught) {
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
        }, 4500);
      }
    },
    [clearWelcomeTimer, pushMessage, setState],
  );

  const scheduleWelcome = useCallback(() => {
    clearWelcomeTimer();
    if (
      welcomeSentRef.current ||
      welcomePromptedRef.current ||
      messagesRef.current.length === 0
    ) {
      return;
    }

    welcomeTimerRef.current = window.setTimeout(() => {
      welcomeTimerRef.current = null;
      if (welcomeSentRef.current || welcomePromptedRef.current) return;

      const details = customerDetailsRef.current;
      if (details) {
        void sendWelcome(details.name, details.mobile);
        return;
      }

      welcomePromptedRef.current = true;
      const text = welcomePromptText(languageRef.current);
      pushMessage({
        id: createId(),
        role: "assistant",
        text,
        lang: languageRef.current,
        at: Date.now(),
      });

      if (soundRef.current && synthesisRef.current) {
        setState("speaking");
        const hindiVoice =
          languageRef.current === "hi-IN" || languageRef.current === "en-IN";
        synthesisRef.current.speak(
          text,
          hindiVoice ? "hi-IN" : languageRef.current,
          {
            rate: rateRef.current,
            preferFemale: hindiVoice,
            onEnd: () => {
              if (stateRef.current === "speaking") setState("idle");
            },
            onError: () => {
              if (stateRef.current === "speaking") setState("idle");
            },
          },
        );
      } else {
        setState("idle");
      }
    }, WELCOME_IDLE_MS);
  }, [clearWelcomeTimer, pushMessage, sendWelcome, setState]);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      clearWelcomeTimer();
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

      if (welcomePromptedRef.current) {
        const details = parseWelcomeDetails(trimmed);
        if (!details) {
          const text = welcomeInvalidText(useLang);
          pushMessage({
            id: createId(),
            role: "assistant",
            text,
            lang: useLang,
            at: Date.now(),
          });
          setState("idle");
          return;
        }
        await sendWelcome(details.name, details.mobile);
        return;
      }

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

        if (soundRef.current && synthesisRef.current) {
          setState("speaking");
          const hindiVoice = replyLanguage === "hi-IN" || replyLanguage === "en-IN";
          synthesisRef.current.speak(data.reply, hindiVoice ? "hi-IN" : replyLanguage, {
            rate: rateRef.current,
            preferFemale: hindiVoice,
            onEnd: () => {
              if (stateRef.current === "speaking") setState("idle");
              scheduleWelcome();
            },
            onError: () => {
              if (stateRef.current === "speaking") setState("idle");
              scheduleWelcome();
            },
          });
        } else {
          setState("idle");
          scheduleWelcome();
        }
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
        }, 4500);
      }
    },
    [
      applyActions,
      clearWelcomeTimer,
      pushMessage,
      scheduleWelcome,
      sendWelcome,
      setState,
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
          sendRef.current(text);
        },
        onError: (code) => {
          setInterim("");
          if (code === "aborted") return;
          setError(recognitionErrorMessage(code));
          setState("error");
          window.setTimeout(() => {
            if (stateRef.current === "error") setState("idle");
          }, 4500);
        },
        onEnd: () => {
          setInterim("");
          if (stateRef.current === "listening") setState("idle");
        },
      });
      recognitionRef.current.setLanguage(languageRef.current);
    }

    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en-IN" || saved === "en-US" || saved === "hi-IN") {
      const restored: LanguageCode =
        saved === "hi-IN" || saved === "en-US" ? saved : "en-IN";
      queueMicrotask(() => {
        languageRef.current = restored;
        setLanguageState(restored);
        recognitionRef.current?.setLanguage(restored);
      });
    }

    return () => {
      clearWelcomeTimer();
      recognitionRef.current?.dispose();
      synthesisRef.current?.dispose();
      abortRef.current?.abort();
    };
  }, [clearWelcomeTimer, setState]);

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

    clearWelcomeTimer();
    synthesisRef.current?.cancel();
    abortRef.current?.abort();
    setError(null);
    setInterim("");
    setState("listening");
    recognition.start();
  }, [clearWelcomeTimer, setState]);

  const toggleMic = useCallback(() => {
    const current = stateRef.current;

    if (current === "listening") {
      recognitionRef.current?.stop();
      return;
    }

    if (current === "thinking" || current === "speaking") {
      synthesisRef.current?.cancel();
      abortRef.current?.abort();
      startListening();
      return;
    }

    startListening();
  }, [startListening]);

  const stopSpeaking = useCallback(() => {
    synthesisRef.current?.cancel();
    if (stateRef.current === "speaking") setState("idle");
  }, [setState]);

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
      }
      return next;
    });
  }, [setState]);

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
    clearWelcomeTimer();
    welcomePromptedRef.current = false;
    welcomeSentRef.current = false;
    customerDetailsRef.current = null;
    synthesisRef.current?.cancel();
    abortRef.current?.abort();
    messagesRef.current = [];
    setMessages([]);
    visitFlowRef.current = undefined;
    setVisitFlow(undefined);
    setActivePanel(null);
    setError(null);
    setInterim("");
    setState("idle");
  }, [clearWelcomeTimer, setState]);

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
