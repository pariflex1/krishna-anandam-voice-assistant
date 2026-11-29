import { NextResponse } from "next/server";
import { DemoProvider } from "@/services/ai/DemoProvider";
import { OpenRouterProvider } from "@/services/ai/OpenRouterProvider";
import { submitVisitLead } from "@/services/crm/SupabaseLeadClient";
import {
  getKnowledgeRaw,
  KnowledgeRetriever,
} from "@/services/knowledge/KnowledgeRetriever";
import { sendVisitNotification } from "@/services/notifications/WhatsAppClient";
import {
  buildSubmissionKey,
  isVisitComplete,
  normalizeVisitFlow,
  visitFailureMessage,
} from "@/services/visit/VisitFlow";
import type {
  ChatRequest,
  ChatResponse,
  ChatTurn,
  LanguageCode,
} from "@/types";

const ALLOWED_LANGUAGES: LanguageCode[] = ["hi-IN", "en-IN", "en-US"];
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_CONTENT = 2000;

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const SUBMISSION_TTL_MS = 10 * 60_000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const recentSubmissions = new Map<string, number>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }

  bucket.count += 1;
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, value] of rateBuckets) {
      if (now > value.resetAt) rateBuckets.delete(bucketKey);
    }
  }
  return bucket.count > RATE_MAX_REQUESTS;
}

function isRecentSubmission(key: string): boolean {
  const submittedAt = recentSubmissions.get(key);
  if (!submittedAt) return false;
  if (Date.now() - submittedAt > SUBMISSION_TTL_MS) {
    recentSubmissions.delete(key);
    return false;
  }
  return true;
}

function markSubmission(key: string): void {
  recentSubmissions.set(key, Date.now());
  if (recentSubmissions.size > 500) {
    const now = Date.now();
    for (const [submissionKey, submittedAt] of recentSubmissions) {
      if (now - submittedAt > SUBMISSION_TTL_MS) {
        recentSubmissions.delete(submissionKey);
      }
    }
  }
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function sanitizeHistory(raw: unknown): ChatTurn[] {
  if (!Array.isArray(raw)) return [];
  const turns: ChatTurn[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as { role?: unknown; content?: unknown };
    if (candidate.role !== "user" && candidate.role !== "assistant") continue;
    if (typeof candidate.content !== "string") continue;
    const content = candidate.content.trim().slice(0, MAX_HISTORY_CONTENT);
    if (!content) continue;
    turns.push({ role: candidate.role, content });
  }

  return turns.slice(-MAX_HISTORY_ITEMS);
}

function parseRequest(raw: unknown): ChatRequest | { error: string } {
  if (!raw || typeof raw !== "object") {
    return { error: "Invalid request body." };
  }

  const body = raw as {
    message?: unknown;
    history?: unknown;
    language?: unknown;
    visitFlow?: unknown;
  };

  if (typeof body.message !== "string") {
    return { error: "A message is required." };
  }

  const message = body.message.trim();
  if (!message) return { error: "A message is required." };
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { error: "Your message is too long. Please shorten it." };
  }

  const language = ALLOWED_LANGUAGES.includes(body.language as LanguageCode)
    ? (body.language as LanguageCode)
    : "hi-IN";

  return {
    message,
    history: sanitizeHistory(body.history),
    language,
    visitFlow: normalizeVisitFlow(body.visitFlow),
  };
}

export async function POST(request: Request) {
  try {
    if (isRateLimited(clientKey(request))) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a moment and try again." },
        { status: 429 },
      );
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON in request body." },
        { status: 400 },
      );
    }

    const parsed = parseRequest(raw);
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const retriever = new KnowledgeRetriever();
    const retrieved = retriever.retrieve(parsed.message, 4);
    const context = {
      knowledge: getKnowledgeRaw(),
      retrieved,
    };

    const requestedProvider = (process.env.AI_PROVIDER ?? "demo")
      .trim()
      .toLowerCase();
    const hasOpenRouterKey = Boolean(
      process.env.OPENROUTER_API_KEY?.trim(),
    );
    const useOpenRouter =
      requestedProvider === "openrouter" && hasOpenRouterKey;

    let response: ChatResponse;

    if (useOpenRouter) {
      try {
        response = await new OpenRouterProvider().generate(parsed, context);
      } catch (error) {
        console.error(
          "[api/chat] OpenRouter provider failed, falling back to demo mode:",
          error,
        );
        response = await new DemoProvider().generate(parsed, context);
      }
    } else {
      response = await new DemoProvider().generate(parsed, context);
    }

    const flow = response.visitFlow;
    if (
      flow?.active &&
      flow.submit &&
      !flow.submitted &&
      isVisitComplete(flow)
    ) {
      const key = buildSubmissionKey(flow);

      if (isRecentSubmission(key)) {
        response.visitFlow = {
          ...flow,
          submit: false,
          submitted: true,
          submissionKey: key,
        };
        response.reply =
          parsed.language === "en-US"
            ? "Your visit request has already been sent. The team will confirm shortly."
            : "Aapka visit request pehle hi bhej diya gaya hai. Team jald confirm karegi.";
        response.visitSubmission = {
          status: "saved",
          message: "Already submitted.",
        };
      } else {
        try {
          const { leadId } = await submitVisitLead(flow);
          markSubmission(key);
          let whatsapp: Awaited<ReturnType<typeof sendVisitNotification>>;
          try {
            whatsapp = await sendVisitNotification(flow);
          } catch (error) {
            console.error("[api/chat] WhatsApp notification failed:", error);
            whatsapp = { recipients: [], failed: [] };
          }
          response.visitFlow = {
            ...flow,
            submit: false,
            submitted: true,
            submissionKey: key,
          };
          response.reply =
            parsed.language === "en-US"
              ? "Thank you. Your visit request has been sent and our team will confirm shortly."
              : "Thank you ji. Aapka visit request bhej diya gaya hai, team jald confirm karegi.";
          response.visitSubmission = {
            status: "saved",
            message:
              whatsapp.recipients.length === 0 || whatsapp.failed.length > 0
                ? "Lead saved; WhatsApp notification failed."
                : "Lead saved and WhatsApp notification sent.",
            leadId,
            recipients: whatsapp.recipients,
          };
        } catch (error) {
          console.error("[api/chat] visit submission failed:", error);
          response.visitFlow = {
            ...flow,
            stage: "review",
            submit: false,
          };
          response.reply = visitFailureMessage(parsed.language);
          response.visitSubmission = {
            status: "failed",
            message: "Could not save the visit request.",
          };
        }
      }
    }

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/chat] Unexpected error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
