export const missing = 'Tidak tercatat';
export const sources: Record<string, string> = {
  admin_primary: 'Admin · Utama',
  admin_image: 'Admin · Gambar',
  admin_gemini: 'Admin · Gemini',
  server_env: 'Server · Vercel',
  server_env_failover: 'Server · Cadangan',
};
export const statuses: Record<string, string> = {
  success: 'Berhasil',
  failed: 'Gagal',
  incomplete: 'Tidak lengkap',
  network_error: 'Gangguan jaringan',
  timeout: 'Waktu habis',
  pending: 'Belum terkonfirmasi',
  blocked: 'Diblokir sebelum AI',
};
const labels: Record<string, string> = {
  generate_storyboard_bundle: 'Paket storyboard',
  generate_ideas: 'Buat ide',
  generate_storyboard: 'Storyboard',
  develop_story: 'Susun storyboard',
  enhance_idea: 'Sempurnakan ide',
  subscription_grant: 'Kredit langganan',
  grant_bonus: 'Bonus',
  welcome_signup_grant: 'Kredit awal',
  render_storyboard_image: 'Render storyboard',
  storyboard_render_medium: 'Render storyboard',
  analyze_reference_image: 'Analisis foto',
  regenerate_single_scene: 'Ulang adegan',
  regenerate_storyboard: 'Ulang storyboard',
  copy_ai_image_tool_prompt: 'Salin prompt gambar',
  cron_refresh_trends: 'Trend Radar otomatis',
  refresh_trend_radar_now: 'Trend Radar manual',
  optimize_category_prompt_ai: 'Optimasi system prompt',
};
export const featureName = (v: string) => labels[v] || v?.replaceAll('_', ' ') || missing;
export const day = (value: string | number) =>
  new Date(new Date(value).getTime() + 7 * 3600000).toISOString().slice(0, 10);
export const time = (v: string) =>
  new Date(v).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false });
export const fmt = (v?: number | null) =>
  v == null ? missing : v.toLocaleString('id-ID', { maximumFractionDigits: 8 });
export const dollars = (v?: number | null) => (v == null ? missing : 'US$' + fmt(v));
export const rupiah = (v?: number | null) => (v == null ? missing : 'Rp' + fmt(Math.round(v)));
export type User = { id: string; email: string; credits_balance: number };
type Entry = {
  id: string;
  created_at: string;
  action_id: string | null;
  user_id: string | null;
  category_id: string | null;
};
export type Credit = Entry & {
  amount: number;
  balance_after: number | null;
  action_type: string;
  model: string | null;
  gap?: number;
  currentGap?: number;
  allocationReset?: number;
};
export type Rate = {
  model: string;
  effective: string;
  input_usd: number;
  cached_usd: number;
  output_usd: number;
  image_usd: number | null;
  idr: number;
};
export type Call = Entry & {
  feature: string;
  phase: string;
  source: string;
  fingerprint: string | null;
  requested_model: string | null;
  actual_model: string | null;
  requested_image_model: string | null;
  image_model: string | null;
  input_tokens: number | null;
  cached_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
  images: number | null;
  status: string;
  http_status: number | null;
  duration_ms: number;
  request_id: string | null;
  usd?: number;
  idr?: number;
  rate?: Rate;
};
export type Data = { calls: Call[]; credits: Credit[]; users: User[]; rates: Rate[] };
export type Row = {
  key: string;
  userId: string;
  user?: User;
  created: string;
  feature: string;
  credits: Credit[];
  calls: Call[];
};
export const keyName = (c: Call) =>
  (sources[c.source] || missing) + (c.fingerprint ? ' · …' + c.fingerprint : '');
export function modelProvider(model?: string | null, source?: string | null): string {
  const m = String(model || '').trim().toLowerCase();
  const s = String(source || '').trim().toLowerCase();
  if (m.startsWith('gemini') || m.startsWith('models/gemini') || s.includes('gemini')) return 'Gemini';
  if (m.startsWith('gpt-') || m.startsWith('o1') || m.startsWith('o3') || m.startsWith('o4') || s === 'admin_primary' || s === 'admin_image') return 'OpenAI';
  if (m.startsWith('claude')) return 'Anthropic';
  if (m.startsWith('kling')) return 'Kling';
  if (m.startsWith('veo')) return 'Google Veo';
  if (m.startsWith('seedance') || m.startsWith('wan') || m.startsWith('sora')) return 'Video AI';
  return m ? 'Lainnya' : missing;
}
export const models = (c: Call) =>
  [c.actual_model, c.requested_model, c.requested_image_model, c.image_model].filter((v): v is string => !!v);
export const balanceIssue = (c: Credit) =>
  [
    c.gap ? 'Selisih transaksi ' + fmt(c.gap) : '',
    c.currentGap ? 'Selisih saldo saat ini ' + fmt(c.currentGap) : '',
  ]
    .filter(Boolean)
    .join(' · ');
export const allocationNote = (c: Credit) => c.allocationReset != null ? 'Alokasi ulang paket: saldo sebelumnya ' + fmt(c.allocationReset) + ' digantikan oleh ' + fmt(c.balance_after) + ' (bukan penambahan).' : '';
export const movement = (t: Credit) =>
  t.action_type === 'subscription_grant' ? 'Alokasi paket' : t.amount < 0
    ? 'Pemakaian'
    : /refund|reversal|pengembalian/i.test(t.action_type)
      ? 'Pengembalian'
      : 'Kredit masuk';
export function price(c: Call, rates: Rate[]): Call {
  const rate = [...rates].filter((r) => r.model === c.actual_model && r.effective <= day(c.created_at))
    .sort((a,b) => b.effective.localeCompare(a.effective))[0];
  if (!rate || c.input_tokens == null || c.output_tokens == null || (c.phase === 'image' && c.images == null) || (c.images && rate.image_usd == null) || (c.total_tokens != null && c.total_tokens !== c.input_tokens + c.output_tokens))
    return c;
  const cached = c.cached_tokens;
  if (
    (cached == null && c.input_tokens && rate.input_usd !== rate.cached_usd) ||
    (cached ?? 0) > c.input_tokens
  )
    return c;
  const usd =
    ((c.input_tokens - (cached ?? 0)) * rate.input_usd +
      (cached ?? 0) * rate.cached_usd +
      c.output_tokens * rate.output_usd) /
      1e6 +
    (c.images ?? 0) * (rate.image_usd ?? 0);
  return { ...c, rate, usd, idr: usd * rate.idr };
}
const byTime = (a: Entry, b: Entry) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id);
export function buildRows(data: Data) {
  const users = new Map(data.users.map((u) => [u.id, u]));
  const rates = [...data.rates].sort((a, b) => b.effective.localeCompare(a.effective));
  const rows = new Map<string, Row>();
  function entry(e: Entry, feature: string) {
    const userId = e.user_id || 'system';
    const key = userId + '/' + (e.action_id || e.id);
    let row = rows.get(key);
    if (!row) {
      row = {
        key,
        userId,
        user: users.get(userId),
        created: e.created_at,
        feature: feature || missing,
        credits: [],
        calls: [],
      };
      rows.set(key, row);
    }
    if (e.created_at < row.created) row.created = e.created_at;
    return row;
  }
  for (const c of [...data.calls].sort(byTime)) entry(c, c.feature).calls.push(price(c, rates));
  const last = new Map<string, Credit>();
  for (const raw of [...data.credits].sort(byTime)) {
    const c = { ...raw }, userId = c.user_id || 'system',
      prev = last.get(userId)?.balance_after;
    if (prev != null && c.balance_after != null) {
      // Historic subscription_grant rows recorded the full allowance, not a delta.
      // Preserve the raw amount and explicitly show the reset; do not count it as a debit.
      if (c.action_type === 'subscription_grant' && c.amount >= 0 && c.balance_after === c.amount && prev > 0)
        c.allocationReset = prev;
      else c.gap = c.balance_after - prev - c.amount;
    }
    last.set(userId, c);
    entry(c, c.action_type).credits.push(c);
  }
  for (const c of last.values()) {
    const current = users.get(c.user_id || 'system')?.credits_balance;
    if (current != null && c.balance_after != null) c.currentGap = current - c.balance_after;
  }
  return [...rows.values()].sort((a, b) => b.created.localeCompare(a.created));
}

export const emptyFilter = {
  from: '',
  to: '',
  query: '',
  feature: '',
  provider: '',
  source: '',
  model: '',
  status: '',
};
export function filtered(rows: Row[], f: typeof emptyFilter) {
  const query = f.query.trim().toLowerCase();
  const inRange = (e: Entry) =>
    (!f.from || day(e.created_at) >= f.from) && (!f.to || day(e.created_at) <= f.to);
  return rows
    .flatMap((r) => {
      if (query && !(r.userId + ' ' + (r.user?.email || '')).toLowerCase().includes(query)) return [];
      const credits = r.credits.filter((c) => inRange(c) && (!f.feature || r.feature === f.feature || c.action_type === f.feature));
      const calls = r.calls.filter(
        (c) =>
          inRange(c) &&
          (!f.feature || c.feature === f.feature || r.feature === f.feature) &&
          (!f.provider || modelProvider(c.actual_model || c.requested_model, c.source) === f.provider) &&
          (!f.source || keyName(c) === f.source) &&
          (!f.model || models(c).includes(f.model)) &&
          (!f.status || c.status === f.status),
      );
      if (!calls.length && (!credits.length || f.provider || f.model || f.source || f.status)) return [];
      const created = [calls[0]?.created_at, credits[0]?.created_at].filter(Boolean).sort()[0];
      return [{ ...r, calls, credits, created }];
    })
    .sort((a, b) => b.created.localeCompare(a.created));
}
export function sum<T>(items: T[], get: (t: T) => number | null | undefined) {
  let total: number | null = null;
  for (const item of items) {
    const n = get(item);
    if (n != null) total = (total ?? 0) + n;
  }
  return total;
}
export function metrics(rows: Row[]) {
  const calls = rows.flatMap((r) => r.calls),
    tx = rows.flatMap((r) => r.credits);
  const used = tx.reduce((n, c) => n + Math.max(-c.amount, 0), 0);
  const incoming = tx.reduce((n, c) => n + Math.max(c.amount - (c.allocationReset ?? 0), 0), 0);
  const refunds = tx.reduce((n, c) => n + (movement(c) === 'Pengembalian' ? c.amount : 0), 0);
  return {
    calls,
    tx,
    used,
    incoming,
    refunds,
    allocations: tx.filter(c => c.allocationReset != null).length,
    allocationRemoved: tx.reduce((n,c)=>n + Math.max((c.allocationReset ?? 0) - c.amount,0),0),
    successes: calls.filter(c=>c.status==='success').length,
    pending: calls.filter(c=>c.status==='pending').length,
    failed: calls.filter(c=>c.status!=='success' && c.status!=='pending' && c.status!=='blocked').length,
    blocked: calls.filter(c=>c.status==='blocked').length,
    missingSuccessfulUsage: calls.filter(c=>c.status==='success' && c.total_tokens==null).length,
    unknownUsage: calls.filter(c=>c.total_tokens==null).length,
    issues: tx.filter(balanceIssue).length,
    tokens: sum(calls, (c) => c.total_tokens),
    cached: sum(calls, (c) => c.cached_tokens),
    images: sum(calls, (c) => c.images),
    usd: sum(calls, (c) => c.usd),
    idr: sum(calls, (c) => c.idr),
    priced: calls.filter((c) => c.usd != null).length,
  };
}
export type ReportView = 'api' | 'credits';
export function reportView(rows: Row[], view: ReportView) {
  return rows.filter(r => view === 'api' ? r.calls.length > 0 : r.credits.length > 0);
}

export function groups<T>(items: T[], by: (v: T) => string) {
  const result = new Map<string, T[]>();
  for (const v of items) {
    const k = by(v);
    if (!result.has(k)) result.set(k, []);
    result.get(k)!.push(v);
  }
  return Array.from(result.entries());
}
