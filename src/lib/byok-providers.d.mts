export interface ByokProviderField {
  key: string;
  label: string;
  placeholder: string;
  secret: boolean;
  optional?: boolean;
}

export interface ByokProviderSpec {
  id: string;
  credId: string;
  modelId: string;
  name: string;
  vendor: string;
  authType:
    | 'single_key'
    | 'ak_sk_jwt'
    | 'bearer_versioned'
    | 'bearer_with_endpoint'
    | 'dashscope_async'
    | 'pika_or_fal'
    | 'pixverse_headers'
    | 'tc3_hmac'
    | 'single_key';
  fields: ByokProviderField[];
  headerSummary: string;
  docsUrl: string;
  allowedOrigins: string[];
  defaultRemoteModel: string;
}

export const BYOK_PROVIDERS: ByokProviderSpec[];
export const CONNECTABLE_BYOK_PROVIDERS: readonly ByokProviderSpec[];
export function supportsByokScene(modelId: string): boolean;
export const ALLOWED_PROVIDER_ORIGINS_MAP: Record<string, string[]>;
export const BYOK_DYNAMIC_CAPABILITIES: Readonly<Record<string, readonly string[]>>;
export const BYOK_SERVICE_LABELS: Readonly<Record<string, string>>;

export function getByokProviderSpec(idOrModelOrName?: string): ByokProviderSpec | null;
export function isUrlAllowlistedForProvider(providerId: string, targetUrl: string): boolean;

export function getByokCompatibilityModels(providerId: string, service: string): Array<{ id: string; name: string; provider?: string; type?: string }>;
