import { identifier } from './openai-meter.mjs';

const columns =
  'id,created_at,user_id,action_id,feature,category_id,phase,source,fingerprint,requested_model,actual_model,requested_image_model,image_model,input_tokens,cached_tokens,output_tokens,total_tokens,images,status,http_status,duration_ms,request_id';
const creditColumns =
  'id,created_at,user_id,amount,balance_after,action_type,action_id:metadata->>usage_action_id,category_id:metadata->>usage_category,model:metadata->>modelUsed';
const rateColumns = 'model,effective,input_usd,cached_usd,output_usd,image_usd,idr';

function validDate(d) {
  return (
    typeof d === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
  );
}

function rateData(r) {
  if (!identifier(r?.model) || !validDate(r.effective)) return null;
  const { model, effective, input_usd, cached_usd, output_usd, image_usd, idr } = r;
  if (
    ![input_usd, cached_usd, output_usd, image_usd ?? 0, idr].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 1e8,
    ) ||
    !idr
  )
    return null;
  return { model, effective, input_usd, cached_usd, output_usd, image_usd: image_usd ?? null, idr };
}

export async function usageAdmin(db, auth, req, res, action) {
  res.setHeader('Cache-Control', 'private, no-store');
  const deny = () => res.status(403).json({ error: 'MASTER_REQUIRED' });
  try {
    if (auth.method !== 'jwt_admin' || !auth.userId) return deny();
    const role = await db.from('admin_users').select('role').eq('id', auth.userId).maybeSingle();
    if (role.error || role.data?.role !== 'superadmin') return deny();
    if (action === 'usage_access') return res.status(200).json({ ok: true });
    if (action === 'usage_rate') {
      const rate = rateData(req.body?.rate);
      if (!rate) return res.status(400).json({ error: 'INVALID_RATE' });
      const { error } = await db.from('openai_usage_rates').upsert(rate, { onConflict: 'model,effective' });
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }
    const page = Number(req.query.page ?? 0);
    const until = req.query.until || new Date().toISOString();
    if (
      !Number.isSafeInteger(page) ||
      page < 0 ||
      page > 100000 ||
      typeof until !== 'string' ||
      !Number.isFinite(Date.parse(until)) ||
      new Date(until).toISOString() !== until
    )
      return res.status(400).json({ error: 'INVALID_PAGE' });
    const size = 500;
    const timed = (table, fields) =>
      db
        .from(table)
        .select(fields)
        .lte('created_at', until)
        .order('created_at', { ascending: false })
        .order('id');
    const pages = await Promise.all(
      [
        timed('openai_usage_calls', columns),
        timed('credit_transactions', creditColumns),
        db.from('profiles').select('id,email,credits_balance').order('id'),
        db
          .from('openai_usage_rates')
          .select(rateColumns)
          .order('effective', { ascending: false })
          .order('model'),
      ].map((q) => q.range(page * size, (page + 1) * size - 1)),
    );
    if (pages.some((p) => p.error || !Array.isArray(p.data))) throw new Error();
    const [calls, credits, users, rates] = pages.map((p) => p.data);
    return res.status(200).json({
      until,
      more: pages.some((p) => p.data.length === size),
      calls,
      users,
      rates,
      credits: credits.map((c) => ({
        ...c,
        action_id: /^[0-9a-f]{24}$/.test(c.action_id) ? c.action_id : null,
        action_type: identifier(c.action_type),
        category_id: identifier(c.category_id),
        model: identifier(c.model),
      })),
    });
  } catch {
    return res.status(503).json({ error: 'USAGE_UNAVAILABLE' });
  }
}
