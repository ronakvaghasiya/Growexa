/**
 * Dashboard OpenAI adapter — re-exports @growexa/ai (server-only).
 * Kept for existing Studio/CRM import paths.
 */

export {
  isOpenAiConfigured,
  resolveAiModel,
  resolveMaxOutputTokens,
  redactText,
  redactRecord,
  structuredChat,
  toolChat,
  streamChat,
  type EnvMap,
  type AiUsage,
  type AiChatResult,
  type AiChatSuccess,
  type AiChatFailure,
  type AiErrorCode,
  type StructuredChatRequest,
  type ToolChatRequest,
  type ChatMessage,
  type ToolDefinition,
  type ToolCall,
  type StreamChunk,
} from "@growexa/ai";
