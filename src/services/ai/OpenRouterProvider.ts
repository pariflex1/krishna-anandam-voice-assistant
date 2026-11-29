import OpenAI from "openai";
import { projectInfo, properties } from "@/data/project";
import { buildSystemPrompt } from "@/prompt";
import {
  applyVisitAnswer,
  isVisitComplete,
  normalizeVisitFlow,
  shouldStartVisitFlow,
  startVisitFlow,
  visitInvalidMessage,
  visitPromptForStage,
  visitSubmittingMessage,
  type VisitUpdate,
} from "@/services/visit/VisitFlow";
import type {
  AIRequestContext,
  ChatRequest,
  ChatResponse,
  UIAction,
  UIActionType,
  VisitStage,
} from "@/types";
import type { AIProvider } from "./AIProvider";
import {
  actionsForIntent,
  detectIntent,
  languageForReplyText,
} from "./intent";

const ALLOWED_ACTIONS: UIActionType[] = [
  "show_property",
  "show_project_location",
  "show_amenities",
  "show_gallery",
  "show_layout",
  "show_unit_plan",
  "show_finance",
  "show_contact_options",
];

const PROPERTY_IDS = new Set(properties.map((property) => property.id));

const JSON_INSTRUCTION = `RESPONSE FORMAT:

Return ONLY a valid JSON object with this exact shape:
{
  "reply": "Your natural spoken answer in plain text. No markdown, no bullet points.",
  "actions": [
    { "type": "show_property", "property_id": "villa_001" }
  ],
  "visitFlow": {
    "active": false,
    "stage": "idle",
    "details": {
      "name": "",
      "mobile": "",
      "city": "",
      "interest": "",
      "date": "",
      "time": "",
      "place": ""
    },
    "submit": false,
    "submitted": false,
    "submissionKey": ""
  },
  "submitVisit": false
}

Allowed action types:
- show_property (requires property_id: "villa_001" or "plot_001")
- show_project_location
- show_amenities
- show_gallery
- show_layout
- show_unit_plan
- show_finance
- show_contact_options

Only include actions that are relevant to the customer's question. Use an empty array when no screen action is needed. Never invent property ids.
During an active site-visit flow, keep visitFlow fields exactly as supplied by the app and set submitVisit to true only after the final yes.`;

function sanitizeActions(raw: unknown): UIAction[] {
  if (!Array.isArray(raw)) return [];
  const actions: UIAction[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as { type?: unknown; property_id?: unknown };
    if (typeof candidate.type !== "string") continue;
    if (!ALLOWED_ACTIONS.includes(candidate.type as UIActionType)) continue;

    const type = candidate.type as UIActionType;
    if (type === "show_property") {
      if (
        typeof candidate.property_id === "string" &&
        PROPERTY_IDS.has(candidate.property_id)
      ) {
        actions.push({ type, property_id: candidate.property_id });
      }
      continue;
    }

    actions.push({ type });
  }

  return actions;
}

function parseModelOutput(
  content: string,
  request: ChatRequest,
): { reply: string; actions: UIAction[]; submitVisit: boolean } {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start !== -1 && end > start) {
    try {
      const parsed = JSON.parse(content.slice(start, end + 1)) as {
        reply?: unknown;
        actions?: unknown;
        submitVisit?: unknown;
      };
      if (typeof parsed.reply === "string" && parsed.reply.trim().length > 0) {
        const actions = sanitizeActions(parsed.actions);
        return {
          reply: parsed.reply.trim(),
          actions:
            actions.length > 0
              ? actions
              : actionsForIntent(
                  detectIntent(request.message, request.history),
                ),
          submitVisit: parsed.submitVisit === true,
        };
      }
    } catch {
      // Fall through to plain-text handling.
    }
  }

  return {
    reply: content.trim(),
    actions: actionsForIntent(detectIntent(request.message, request.history)),
    submitVisit: false,
  };
}

export class OpenRouterProvider implements AIProvider {
  readonly name = "openrouter" as const;
  private client: OpenAI;
  private model: string;

  constructor() {
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY is not configured.");
    }

    this.model =
      process.env.OPENROUTER_MODEL?.trim() || "openrouter/free";
    this.client = new OpenAI({
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
      timeout: 25_000,
      maxRetries: 1,
      defaultHeaders: {
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000",
        "X-Title": projectInfo.name,
      },
    });
  }

  async generate(
    request: ChatRequest,
    context: AIRequestContext,
  ): Promise<ChatResponse> {
    const agentPrompt = buildSystemPrompt({
      businessName: projectInfo.name,
      request,
      knowledge: context.knowledge,
      retrieved: context.retrieved,
    });

    const systemMessage = `${agentPrompt}

${JSON_INSTRUCTION}`;

    const history = request.history.slice(-10).map((turn) => ({
      role: turn.role,
      content: turn.content,
    }));

    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.4,
      max_tokens: 500,
      messages: [
        { role: "system", content: systemMessage },
        ...history,
        { role: "user", content: request.message },
      ],
    });

    const content = completion.choices[0]?.message?.content ?? "";
    if (!content.trim()) {
      throw new Error("The AI provider returned an empty response.");
    }

    const { reply, actions, submitVisit } = parseModelOutput(content, request);
    const startsVisit = shouldStartVisitFlow(
      request.visitFlow,
      request.message,
      request.history,
    );
    let flow = startsVisit
      ? startVisitFlow(request.visitFlow)
      : normalizeVisitFlow(request.visitFlow);
    let update: VisitUpdate | undefined;

    if (flow?.active && !startsVisit) {
      update = applyVisitAnswer(flow, request.message, request.history);
      flow = update.flow;
    }

    if (flow?.active) {
      if (submitVisit && flow.stage === "review" && isVisitComplete(flow)) {
        flow = { ...flow, submit: true };
      }

      const activeReply = flow.submit
        ? visitSubmittingMessage(request.language)
        : update?.invalid
          ? visitInvalidMessage(
              `awaiting_${update.invalid}` as VisitStage,
              request.language,
            )
          : visitPromptForStage(flow, request.language);

      return {
        reply: activeReply,
        replyLanguage: request.language,
        actions: [],
        provider: "openrouter",
        visitFlow: flow,
      };
    }

    return {
      reply,
      replyLanguage: languageForReplyText(reply, request.language),
      actions,
      provider: "openrouter",
      visitFlow: flow,
    };
  }
}
