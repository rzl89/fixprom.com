export const RENDERFUL_BASE_URL: string;
export const DEFAULT_RENDERFUL_IMAGE_MODEL: string;
export class RenderfulApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status?: number, code?: string);
}
export interface RenderfulModel {
  id: string;
  name: string;
  provider: string;
  type: string;
  price: unknown;
}
export function verifyRenderfulKey(apiKey: string, fetchImpl?: typeof fetch): Promise<{ ok: boolean; verifiedEndpoint?: string; balance?: unknown; status?: number; message?: string }>;
export function listRenderfulModels(apiKey: string, type: string, fetchImpl?: typeof fetch): Promise<RenderfulModel[]>;
export function createRenderfulGeneration(apiKey: string, requestBody: Record<string, unknown>, fetchImpl?: typeof fetch): Promise<{ id: string; status: string; outputs: string[]; raw: Record<string, unknown> }>;
export function normalizeRenderfulStatus(status: unknown): 'queued' | 'processing' | 'completed' | 'failed';
export function normalizeOutputs(outputs: unknown): string[];
export function getRenderfulGeneration(apiKey: string, taskId: string, fetchImpl?: typeof fetch): Promise<{ id: string; status: 'queued' | 'processing' | 'completed' | 'failed'; outputs: string[]; error: string | null }>;
