/**
 * Pure MCP stdio payload helpers.
 * Kept separate from the MCP SDK bootstrap so application tests can import
 * request sanitization without requiring the optional stdio-server dependency.
 */

export const DEFAULT_GATEWAY_URL = 'https://www.fixprom.com/api/v1-tools';

const ALLOWED_GATEWAY_HOSTS = [
  /^fixprom\.com$/i,
  /^www\.fixprom\.com$/i,
  /^contentfinder[a-z0-9-]*\.vercel\.app$/i,
  /^localhost$/i,
  /^127\.0\.0\.1$/i,
];

export function validateFixpromGatewayUrl(rawUrl = DEFAULT_GATEWAY_URL) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || DEFAULT_GATEWAY_URL).trim());
  } catch {
    throw new Error('FIXPROM_BASE_URL bukan URL yang valid.');
  }
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (!isLocal && parsed.protocol !== 'https:') {
    throw new Error('FIXPROM_BASE_URL wajib menggunakan HTTPS untuk melindungi API key.');
  }
  if (!ALLOWED_GATEWAY_HOSTS.some((re) => re.test(parsed.hostname))) {
    throw new Error(`Host FIXPROM_BASE_URL tidak diizinkan (${parsed.hostname}).`);
  }
  return parsed.toString().replace(/\/+$/, '');
}

const TOOL_ALLOWED_ARG_KEYS = Object.freeze({
  fixprom_generate_ideas: [
    'topic','category','categoryId','subcategoryId','subcatName','subcatDescription',
    'tropeArchetype','cliffhangerStyle','count','tone','targetAudience','duration',
    'cameraMode','dialogLanguage','dialogueMode','targetModel','timeTravelLocationId',
    'episodeNumber','totalEpisodes',
  ],
  fixprom_generate_storyboard: [
    'ideaTitle','premise','categoryId','subcategoryId','subcatName','subcatDescription',
    'tropeArchetype','cliffhangerStyle','visualStyleId','targetModel','duration','panelCount',
    'aspectRatio','projectType','cameraMode','voiceoverLanguage','dialogueMode','dialoguePsychology',
    'includeVoiceover','timeTravelLocationId','episodeNumber','totalEpisodes',
  ],
});

/**
 * Whitelist client arguments and force the server-owned action and API key.
 * Prompt-injected action/customApiKey values are never trusted.
 */
export function buildSafeStdioToolPayload(toolName, rawArgs, customOpenAiKey = '') {
  const allowedKeys = TOOL_ALLOWED_ARG_KEYS[toolName] || [];
  const safeArgs = {};
  if (rawArgs && typeof rawArgs === 'object') {
    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(rawArgs, key) && rawArgs[key] !== undefined) {
        safeArgs[key] = rawArgs[key];
      }
    }
  }

  const fixedAction =
    toolName === 'fixprom_generate_ideas'
      ? 'generate_viral_ideas'
      : toolName === 'fixprom_generate_storyboard'
        ? 'generate_storyboard'
        : '';

  if (!fixedAction) throw new Error(`Tool tidak dikenal: ${toolName}`);

  const trimmedOpenAiKey = String(customOpenAiKey || '').trim();
  return {
    ...safeArgs,
    action: fixedAction,
    ...(trimmedOpenAiKey ? { customApiKey: trimmedOpenAiKey } : {}),
  };
}
