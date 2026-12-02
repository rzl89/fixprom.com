export function extractSafeImageDataUrl(
  dataUrl: string,
  maxLen?: number
): {
  dataUrl: string;
  mimeType: string;
  cleanBase64: string;
} | null;

export function arrayBufferToBase64(arrayBuffer: ArrayBuffer): string;

export function parseImageDataUrlToBlob(dataUrl: string): {
  blob: Blob;
  mimeType: string;
  ext: string;
} | null;

export function callOpenAIResponsesImageTool(options?: {
  model?: string;
  samplingParams?: Record<string, unknown>;
  promptText?: string;
  imageDataUrls?: string[];
  size?: string;
  quality?: string;
  action?: string;
  outputFormat?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status?: number;
  reason?: string;
  error?: string;
  imageDataUrl?: string;
}>;

export function callOpenAIResponsesJson(options?: {
  model?: string;
  samplingParams?: Record<string, unknown>;
  systemPrompt?: string;
  userContentParts?: Array<Record<string, unknown>>;
  maxOutputTokens?: number;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status?: number;
  reason?: string;
  error?: string;
  data?: Record<string, unknown>;
  rawText?: string;
}>;
