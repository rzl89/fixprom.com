import { supabase } from './supabase';

export const activeDeliveries = new Set<string>();
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export async function deliveryQuery(
  action: string,
  deliveryId?: string,
  part?: string,
  context = false,
  offset = 0,
) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Error('Silakan masuk kembali untuk membuka hasil.');
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, deliveryId, payload: { part, context, offset } }),
  });
  const body = await res.json();
  if (!res.ok) throw Object.assign(Error(body.message || 'Status belum tersedia.'), { status: res.status, code: res.status === 404 ? 'STUDIO_JOB_NOT_FOUND' : undefined });
  return body;
}
export function acknowledgeDelivery(id?: string) {
  if (id) {
    activeDeliveries.delete(id);
    void deliveryQuery('studio_ack', id).catch(() => {});
  }
}
export async function awaitDelivery(id: string, part: 'story' | 'image') {
  const until = Date.now() + 650000;
  let failures = 0;
  while (Date.now() < until) {
    let row;
    try {
      row = await deliveryQuery('studio_status', id, part);
      let cursor = row.nextOffset;
      while (part === 'image' && cursor) {
        const chunk = await deliveryQuery('studio_status', id, part, false, cursor);
        row.image.imageDataUrl += chunk.image.imageDataUrl;
        cursor = chunk.nextOffset;
      }
      failures = 0;
    } catch (err: any) {
      if ([401, 403, 404].includes(err.status) || ++failures >= 6) {
        activeDeliveries.delete(id);
        throw err;
      }
      await sleep(1500 * failures);
      continue;
    }
    window.dispatchEvent(new CustomEvent('studio-progress', { detail: { stage: row.stage, id } }));
    if (row[part]) return Response.json(row[part]);
    if (row.stage === 'error') {
      activeDeliveries.delete(id);
      return Response.json({ error: 'STUDIO_JOB_STOPPED', message: row.message || 'Layanan AI belum mengirim hasil.' }, { status: 503 });
    }
    await sleep(part === 'story' ? 2600 : 4200);
  }
  activeDeliveries.delete(id);
  throw Error('Pemrosesan tertunda. Hasil dapat dibuka kembali di Studio.');
}
