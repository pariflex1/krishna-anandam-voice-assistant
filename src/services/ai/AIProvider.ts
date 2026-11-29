import type {
  AIProviderName,
  AIRequestContext,
  ChatRequest,
  ChatResponse,
} from "@/types";

export interface AIProvider {
  readonly name: AIProviderName;
  generate(request: ChatRequest, context: AIRequestContext): Promise<ChatResponse>;
}
