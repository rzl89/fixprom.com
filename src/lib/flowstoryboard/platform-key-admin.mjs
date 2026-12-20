import { randomUUID } from 'node:crypto';
import {
  PLATFORM_LLM_TABLE,
  PLATFORM_LLM_AUDIT_TABLE,
  PLATFORM_LLM_SLOTS,
  validatePlatformApiKeyFormat,
  encryptPlatformApiKey,
  decryptPlatformApiKey,
  clearPlatformLlmKeyCache,
  resolveSlotProvider,
  fingerprintApiKey,
  getPlatformLlmKeyStatus,
} from './platform-llm-vault.mjs';
import { syncProject, checkProvider, syncReady, deploymentStatus, KEY_NAMES } from './platform-key-sync.mjs';

const LOCK = 'platform_key_sync_lock';
const failure = (message) => ({ ok: false, message });

export async function adminKeyStatus(db, env = process.env) {
  const status = await getPlatformLlmKeyStatus({ supabaseClient: db, env });
  const deployments = new Map();
  for (const item of status.slots) {
    const sync = item.sync;
    if (!sync) continue;
    const current = fingerprintApiKey(env[KEY_NAMES[item.slot]]);
    sync.live = current === item.fingerprint;
    if (sync.deploymentId) {
      if (!deployments.has(sync.deploymentId))
        deployments.set(sync.deploymentId, deploymentStatus(sync.deploymentId, env));
      sync.deployment = await deployments.get(sync.deploymentId);
      delete sync.deploymentId;
    }
  }
  return { ...status, syncReady: syncReady(env) };
}

// A tombstone prevents a warm function or an older deployment from selecting the previous environment key.
function erased(slot) {
  return {
    slot,
    provider: resolveSlotProvider(slot),
    key_version: 'v1',
    kek_id: '',
    iv: '',
    auth_tag: '',
    encrypted_data: '',
    encrypted_data_key: '',
    masked_suffix: '',
    key_fingerprint: '',
    retired: true,
  };
}

export async function manageKey({ db, slot, operation, payload, actor, env = process.env }) {
  if (!PLATFORM_LLM_SLOTS.includes(slot) || !['save', 'delete', 'sync', 'test'].includes(operation))
    return failure('Permintaan tidak valid.');
  if (operation === 'delete' && payload.confirmDelete !== slot)
    return failure('Konfirmasi penghapusan di semua lingkungan diperlukan.');
  const owner = randomUUID();
  await db.from(LOCK).delete().lt('expires_at', new Date().toISOString());
  const { error } = await db.from(LOCK).insert({ owner });
  if (error) return failure('Brankas sedang sibuk atau belum siap. Coba lagi sebentar.');
  try {
    const { data, error: readError } = await db
      .from(PLATFORM_LLM_TABLE)
      .select('*')
      .in('slot', PLATFORM_LLM_SLOTS);
    if (readError || !Array.isArray(data)) return failure('Gagal membaca brankas.');
    const rows = Object.fromEntries(data.map((r) => [r.slot, r]));
    const old = rows[slot];
    const audit = async (action, row = old) => {
      const { error } = await db.from(PLATFORM_LLM_AUDIT_TABLE).insert({
        ...actor,
        slot,
        action,
        key_fingerprint: row?.key_fingerprint || null,
        masked_suffix: row?.masked_suffix || null,
      });
      if (error) throw new Error('Audit failed');
    };
    const saving = operation === 'save';
    const deleting = operation === 'delete';
    if (!saving && (!old || (old.retired && operation !== 'sync')))
      return failure('Belum ada kunci tersimpan.');
    const removing = deleting || (!saving && old?.retired);
    const now = new Date().toISOString();
    let key = '';
    let check = null;
    if (!removing) {
      const input = saving ? payload.apiKey : decryptPlatformApiKey(old, env);
      const validated = validatePlatformApiKeyFormat(slot, input);
      if (!validated.ok) return failure(validated.message);
      key = validated.value;
      check = await checkProvider(slot, key);
      if (!check.ok || operation === 'test') {
        await audit(check.ok ? 'test' : 'rejected');
        if (!saving) {
          const { error } = await db
            .from(PLATFORM_LLM_TABLE)
            .update({ sync_status: { ...old.sync_status, check, checkedAt: now } })
            .eq('slot', slot);
          if (error) return failure('Gagal menyimpan hasil pemeriksaan.');
        }
        return check;
      }
    }
    const slots = [slot];
    const image = rows.image;
    if (
      slot === 'primary' &&
      ((!removing && (!image || image.retired)) ||
        (old && !old.retired && image && !image.retired && image.key_fingerprint === old.key_fingerprint) ||
        (removing && image?.retired && image.sync_status?.linked))
    )
      slots.push('image');

    const pending = {
      check,
      checkedAt: now,
      removed: !!removing,
      deployment: 'pending',
      linked: slots.length === 2,
    };
    const entries = slots.map((s) => ({
      ...(removing ? erased(s) : { ...encryptPlatformApiKey(key, s, env), retired: false }),
      updated_at: now,
      updated_by: actor.actor_method,
      last_used_at: null,
      last_status: null,
      sync_status: pending,
    }));
    const write = saving || deleting || slots.some((s) => !rows[s] || !!rows[s].retired !== !!removing);
    await audit(operation, saving ? entries[0] : old);
    const result = write
      ? await db.from(PLATFORM_LLM_TABLE).upsert(entries, { onConflict: 'slot' })
      : await db.from(PLATFORM_LLM_TABLE).update({ sync_status: pending }).in('slot', slots);
    if (result.error) return failure('Gagal menyimpan perubahan di Supabase.');
    clearPlatformLlmKeyCache();
    const synced = await syncProject(Object.fromEntries(slots.map((s) => [s, key])), env);
    const { error: statusError } = await db
      .from(PLATFORM_LLM_TABLE)
      .update({ sync_status: { ...pending, ...synced } })
      .in('slot', slots);
    await audit(synced.deploymentId ? 'deployed' : 'pending', entries[0]);
    const message = removing ? 'Kunci dihapus dari Supabase.' : 'Kunci tersimpan di Supabase.';
    return {
      ok: true,
      partial: !!synced.reason || !!statusError,
      message:
        message +
        ' ' +
        (statusError
          ? 'Status Vercel belum tercatat.'
          : synced.reason || 'Variabel Vercel diperbarui. Redeploy dimulai.'),
    };
  } catch {
    return failure('Proses belum selesai. Muat ulang status brankas sebelum mencoba lagi.');
  } finally {
    await db.from(LOCK).delete().eq('owner', owner);
  }
}
