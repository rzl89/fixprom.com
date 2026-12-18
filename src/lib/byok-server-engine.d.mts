export interface EncryptedDatabaseRow {
  masked_suffix: string;
  iv: string;
  auth_tag: string;
  encrypted_data: string;
  encrypted_data_key: string;
}

export function resolveVaultMasterKey(env?: NodeJS.ProcessEnv): {
  configured: boolean;
  mode: string;
  keyBuffer: Buffer | null;
};

export function maskCredentialValue(secretPayload?: Record<string, string>): string;
export function encryptEnvelopePayload(
  secretObject: Record<string, string>,
  env?: NodeJS.ProcessEnv
): EncryptedDatabaseRow;
export function decryptEnvelopePayload(
  row: EncryptedDatabaseRow,
  env?: NodeJS.ProcessEnv
): Record<string, string>;

export function verifyByokProviderHandshake(
  providerId: string,
  creds: Record<string, string>,
  fetchImpl?: typeof fetch
): Promise<{ ok: boolean; status?: number; message?: string; verifiedEndpoint?: string }>;

export function dispatchByokVideoJob(opts: {
  providerId: string;
  creds: Record<string, string>;
  prompt: string;
  aspectRatio?: string;
  durationSec?: number;
  imageUrl?: string;
  imageId?: string;
  modelId?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ providerJobId: string; status: string }>;

export function pollByokVideoJob(opts: {
  providerId: string;
  creds: Record<string, string>;
  providerJobId: string;
  fetchImpl?: typeof fetch;
}): Promise<{ status: string; outputUrl?: string; error?: string }>;

export function handleByokRequest(req: any, res: any, ctx: any): Promise<any>;
export function signKlingJwt(accessKey: string, secretKey: string, nowSec?: number): string;
export function buildTencentTc3Headers(opts: {
  secretId: string;
  secretKey: string;
  service?: string;
  host?: string;
  action?: string;
  version?: string;
  region?: string;
  payloadJson?: string;
  timestampSec?: number;
}): Record<string, string>;
