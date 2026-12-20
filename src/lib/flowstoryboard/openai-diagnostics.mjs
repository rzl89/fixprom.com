// Only copy known provider fields. Error messages can contain user input or credentials.
const accepted = new Set([
  'insufficient_quota',
  'billing_hard_limit_reached',
  'billing_not_active',
  'usage_limit_reached',
  'budget_exceeded',
  'credits_exhausted',
  'insufficient_credits',
  'rate_limit_exceeded',
  'rate_limit_error',
  'requests',
  'tokens',
  'server_error',
  'invalid_request_error',
  'organization_quota_exceeded',
  'project_quota_exceeded',
]);
const known = (value) => (accepted.has(value) ? value : undefined);

function classify(value) {
  if (
    /billing_hard_limit_reached|usage_limit_reached|budget_exceeded|billing hard limit|spending limit/i.test(
      value,
    )
  )
    return 'OPENAI_BILLING_LIMIT';
  if (/billing_not_active/i.test(value)) return 'OPENAI_BILLING_INACTIVE';
  if (/rate_limit_exceeded|rate_limit_error|rate limit reached|^requests$|^tokens$/i.test(value))
    return 'OPENAI_RATE_LIMITED';
  if (
    /insufficient_quota|insufficient_credits|credits_exhausted|organization_quota_exceeded|project_quota_exceeded|no credits remaining|exceeded your current quota/i.test(
      value,
    )
  )
    return 'OPENAI_QUOTA_EXHAUSTED';
}

export function openAiQuotaError(status, error, source) {
  if (status !== 429) return null;
  const code =
    classify(error?.code) || classify(error?.type) || classify(error?.message) || 'OPENAI_429_UNKNOWN';
  const personal = source === 'client_custom';
  let message = personal
    ? 'OpenAI menolak permintaan pada kunci pribadi Anda. Periksa kuota dan batas penggunaan API.'
    : 'OpenAI menolak permintaan karena kuota atau batas penggunaan. Kredit Fixprom Anda tidak dipotong. Hubungi admin Fixprom.';
  if (code === 'OPENAI_RATE_LIMITED')
    message = 'Batas permintaan OpenAI tercapai. Tunggu sebentar lalu coba lagi.';
  if (code === 'OPENAI_429_UNKNOWN')
    message = 'OpenAI membatasi permintaan ini (429). Penyebabnya belum dapat dipastikan.';
  return Object.assign(new Error(message), { status, code });
}

export function providerContext(headers) {
  const suffix = (name, pattern) => {
    const value = headers?.get?.(name);
    return pattern.test(value || '') ? value.slice(-6) : undefined;
  };
  return {
    organization: suffix('openai-organization', /^org[-_][a-zA-Z0-9_-]{10,100}$/),
    project: suffix('openai-project', /^proj_[a-zA-Z0-9_-]{10,100}$/),
  };
}

export function rejectionDetails(error, headers, model, clientRequestId) {
  const id = headers?.get?.('x-request-id');
  const retry = headers?.get?.('retry-after');
  return {
    code: known(error?.code),
    type: known(error?.type),
    requestId: /^(?:req_)?[a-f0-9-]{16,64}$/i.test(id || '') ? id : undefined,
    clientRequestId: /^[a-f0-9-]{36}$/i.test(clientRequestId || '') ? clientRequestId : undefined,
    model: /^(?:gpt-|o[1-9])[a-z0-9._-]{0,64}$/i.test(model || '') ? model : undefined,
    retrySeconds: /^\d{1,6}$/.test(retry || '') ? Number(retry) : undefined,
    ...providerContext(headers),
  };
}

// Legacy rows contain only a status string. Store the 429 report in the same
// atomic update as the status, so rotation or a successful call clears both.
export function readUsageStatus(value) {
  if (!value?.startsWith('{')) return { lastStatus: value || null };
  try {
    const { status, details } = JSON.parse(value);
    if (/^OPENAI_[A-Z0-9_]+$/.test(status) && details && typeof details === 'object')
      return { lastStatus: status, lastDiagnostic: details };
  } catch {
    /* A malformed historical value must not prevent opening the vault. */
  }
  return { lastStatus: null };
}
