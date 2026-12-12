export function buildSafeStdioToolPayload(
  toolName: string,
  rawArgs: Record<string, unknown>,
  customOpenAiKey?: string
): Record<string, any>;

export function validateFixpromGatewayUrl(rawUrl?: string): string;
