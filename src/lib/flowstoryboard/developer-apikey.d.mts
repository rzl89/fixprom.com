export interface DeveloperApiKeyVerification {
  ok: boolean;
  status?: number;
  reason?: string;
  userId?: string;
  keyId?: string;
  keyPrefix?: string | null;
  planTier?: string;
  planActive?: boolean;
  hasCredits?: boolean;
}

export function verifyDeveloperApiKey(input?: {
  key?: string;
  keyId?: string;
}): Promise<DeveloperApiKeyVerification>;
