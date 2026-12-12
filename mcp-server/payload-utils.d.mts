export const DEFAULT_GATEWAY_URL: string;
export function validateFixpromGatewayUrl(rawUrl?: string): string;
export function buildSafeStdioToolPayload(
  toolName: 'fixprom_generate_ideas' | 'fixprom_generate_storyboard',
  rawArgs: Record<string, unknown>,
  customOpenAiKey?: string
): Record<string, unknown>;
