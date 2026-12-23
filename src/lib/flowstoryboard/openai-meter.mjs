import { randomBytes, createHash } from 'node:crypto';

export function identifier(value) {
  return typeof value === 'string' && /^[a-z0-9_.:-]{1,120}$/i.test(value) && !/sk-|AIza|AQ\.|fxp_/i.test(value)
    ? value
    : null;
}

function count(n) {
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function isGeminiGenerateUrl(url) {
  return (
    typeof url === 'string' &&
    /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[^/:]+:generateContent/i.test(url)
  );
}

function geminiModelFromUrl(url) {
  const m = /\/models\/([^/:]+):generateContent/i.exec(String(url || ''));
  return m ? decodeURIComponent(m[1]) : null;
}

export function reportedUsage(body) {
  // Google Gemini native REST response
  if (body?.usageMetadata || Array.isArray(body?.candidates)) {
    const gm = body?.usageMetadata;
    const input = count(gm?.promptTokenCount);
    const output = count(gm?.candidatesTokenCount);
    const cached = count(gm?.cachedContentTokenCount);
    const parts = Array.isArray(body?.candidates?.[0]?.content?.parts)
      ? body.candidates[0].content.parts
      : [];
    const inlineImages = parts.filter((p) => p?.inlineData?.data).length;
    return {
      actual_model: identifier(body?.modelVersion),
      image_model: inlineImages > 0 ? identifier(body?.modelVersion) : null,
      input_tokens: input,
      cached_tokens: cached,
      output_tokens: output,
      total_tokens: count(gm?.totalTokenCount) ?? (input != null && output != null ? input + output : null),
      images: inlineImages,
    };
  }

  const u = body?.usage;
  const input = count(u?.input_tokens ?? u?.prompt_tokens);
  const output = count(u?.output_tokens ?? u?.completion_tokens);
  const images = Array.isArray(body?.output)
    ? body.output.filter((x) => x?.type === 'image_generation_call')
    : [];
  return {
    actual_model: identifier(body?.model),
    image_model: identifier(
      images[0]?.model || body?.tools?.find?.((x) => x?.type === 'image_generation')?.model,
    ),
    input_tokens: input,
    cached_tokens: count(u?.input_tokens_details?.cached_tokens ?? u?.prompt_tokens_details?.cached_tokens),
    output_tokens: output,
    total_tokens: count(u?.total_tokens) ?? (input != null && output != null ? input + output : null),
    images: Array.isArray(body?.output)
      ? images.filter((x) => x.result).length
      : Array.isArray(body?.choices)
        ? 0
        : null,
  };
}

// One instance per authenticated action. Only a verified bundle can reuse its nonce.
export function createMeter(db, userId, feature, category) {
  const meter = {
    actionId: randomBytes(12).toString('hex'),
    category: identifier(category),
    fetchFor(source, phase, fallbackKey) {
      if (
        !userId ||
        !['admin_primary', 'admin_image', 'admin_gemini', 'server_env', 'server_env_failover'].includes(source)
      )
        return globalThis.fetch;
      return async (url, init) => {
        const isOpenAi = [
          'https://api.openai.com/v1/chat/completions',
          'https://api.openai.com/v1/responses',
        ].includes(url);
        const isGemini = isGeminiGenerateUrl(url);
        if (!isOpenAi && !isGemini) return globalThis.fetch(url, init);
        const start = Date.now();
        let response, failure;
        try {
          response = await globalThis.fetch(url, init);
          return response;
        } catch (error) {
          failure = error?.name === 'AbortError' ? 'timeout' : 'network_error';
          throw error;
        } finally {
          try {
            const body = await response
              ?.clone?.()
              .json()
              .catch(() => null);
            const headers = new Headers(init?.headers);
            const key = isGemini
              ? headers.get('x-goog-api-key')?.trim()
              : headers
                  .get('authorization')
                  ?.replace(/^Bearer /i, '')
                  .trim();
            const request = JSON.parse(init?.body || '{}');
            const status =
              failure ||
              (!response?.ok || body?.error || ['failed', 'cancelled'].includes(body?.status)
                ? 'failed'
                : !body || body.status === 'incomplete'
                  ? 'incomplete'
                  : 'success');
            const parsedUsage = reportedUsage(body);
            const geminiReqModel = isGemini ? geminiModelFromUrl(url) : null;
            const row = {
              created_at: new Date(start).toISOString(),
              user_id: userId,
              action_id: meter.actionId,
              feature: identifier(feature) || 'other',
              category_id: meter.category,
              phase,
              source: fallbackKey && key === fallbackKey.trim() ? 'server_env_failover' : source,
              fingerprint: key ? createHash('sha256').update(key).digest('hex').slice(0, 10) : null,
              requested_model: identifier(isGemini ? geminiReqModel : request.model),
              requested_image_model: identifier(
                isGemini && phase === 'image'
                  ? geminiReqModel
                  : request.tools?.find?.((t) => t?.type === 'image_generation')?.model,
              ),
              ...parsedUsage,
              status,
              http_status: response?.status ?? null,
              duration_ms: Date.now() - start,
              request_id: identifier(response?.headers?.get?.('x-request-id')),
            };
            const table = db.from('openai_usage_calls');
            if (table.insert) {
              const write = table.insert(row);
              const { error } = await (write.abortSignal?.(AbortSignal.timeout(2000)) ?? write);
              if (error) console.warn('[usage] Gagal menyimpan catatan panggilan AI.');
            }
          } catch {
            console.warn('[usage] Gagal menyimpan catatan panggilan AI.');
          }
        }
      };
    },
  };
  return meter;
}
