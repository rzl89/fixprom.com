import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { CONNECTABLE_BYOK_PROVIDERS, getByokProviderSpec } from '@/lib/byok-providers.mjs';
import type { ProviderCredential, VideoGenerationJob, VideoJobStatus } from '@/types';

interface ByokState {
  isKmsConfigured: boolean;
  kmsMode: string;
  isLoadingVault: boolean;
  credentials: ProviderCredential[];
  jobs: VideoGenerationJob[];
  isSubmitting: boolean;

  // Actions
  setKmsConfigured: (status: boolean) => void;
  fetchVaultStatus: () => Promise<void>;
  saveServerCredential: (
    providerId: string,
    fieldValues: Record<string, string>
  ) => Promise<{ ok: boolean; message: string; verifiedEndpoint?: string; verificationStatus?: 'active' | 'unverified' | 'failed' }>;
  removeServerCredential: (providerIdOrName: string) => Promise<{ ok: boolean; message?: string }>;
  purgeAllServerCredentials: () => Promise<{ ok: boolean }>;
  dispatchVideoSceneJob: (params: {
    providerId?: string;
    projectId: string;
    sceneNumber: number;
    modelId: string;
    prompt: string;
    aspectRatio?: string;
    durationSec?: number;
    imageUrl?: string;
    remoteModelId?: string;
  }) => Promise<{ ok: boolean; job?: VideoGenerationJob; message?: string }>;
  pollVideoJob: (job: VideoGenerationJob) => Promise<{ status: VideoJobStatus; outputUrl?: string; error?: string }>;
  renderfulInvoke: (payload: Record<string, unknown>) => Promise<{ ok: boolean; status?: number; data?: any; message?: string }>;

  // Legacy-compatible state helpers (never write secrets to browser storage)
  addCredential: (provider: string, maskedKey: string) => void;
  removeCredential: (provider: string) => void;
  purgeAllCredentials: () => void;
  createJob: (projectId: string, sceneNumber: number, modelId: string) => VideoGenerationJob;
  updateJobStatus: (jobId: string, status: VideoJobStatus, outputUrl?: string, error?: string) => void;
  clearCompletedJobs: () => void;
  resetVaultOnSignOut: () => void;
}

const LEGACY_STORAGE_KEYS = ['temporaforge_byok_credentials_v1'];
const LEGACY_SESSION_PREFIX = 'tf_vault_ephemeral_';

/**
 * Purges any legacy Base64/ephemeral secrets that older builds might have placed in Web Storage.
 */
function scrubLegacyBrowserSecrets() {
  if (typeof window === 'undefined') return;
  try {
    for (const k of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(k);
    }
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(LEGACY_SESSION_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage access errors
  }
}

scrubLegacyBrowserSecrets();

export const DEFAULT_BYOK_CREDENTIALS: ProviderCredential[] = CONNECTABLE_BYOK_PROVIDERS.map((spec) => ({
  id: spec.credId,
  providerId: spec.id,
  modelId: spec.modelId,
  provider: spec.name,
  maskedKey: 'Belum dikonfigurasi',
  status: 'unconfigured',
  createdAt: new Date().toISOString(),
}));

async function getUserBearerHeader(): Promise<Record<string, string> | null> {
  if (!isSupabaseConfigured()) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return null;
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.access_token}`,
  };
}

export const useByokStore = create<ByokState>((set, get) => ({
  isKmsConfigured: false,
  kmsMode: 'checking',
  isLoadingVault: false,
  credentials: DEFAULT_BYOK_CREDENTIALS,
  jobs: [],
  isSubmitting: false,

  setKmsConfigured: (status) => set({ isKmsConfigured: status }),

  fetchVaultStatus: async () => {
    scrubLegacyBrowserSecrets();
    const headers = await getUserBearerHeader();
    if (!headers) {
      set({ isKmsConfigured: false, kmsMode: 'unauthenticated' });
      return;
    }
    set({ isLoadingVault: true });
    try {
      const res = await fetch('/api/byok?scope=byok&byokAction=status', {
        method: 'GET',
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        set({
          isKmsConfigured: Boolean(data.kmsConfigured),
          kmsMode: String(data.kmsMode || 'managed_server_secret'),
          credentials: Array.isArray(data.providers) ? data.providers : DEFAULT_BYOK_CREDENTIALS,
          jobs: Array.isArray(data.jobs) ? data.jobs : get().jobs,
        });
      } else {
        set({ isKmsConfigured: false, kmsMode: 'unavailable' });
      }
    } catch {
      set({ isKmsConfigured: false, kmsMode: 'offline' });
    } finally {
      set({ isLoadingVault: false });
    }
  },

  saveServerCredential: async (providerId, fieldValues) => {
    const headers = await getUserBearerHeader();
    if (!headers) {
      return { ok: false, message: 'Sesi login tidak ditemukan. Silakan login ulang.' };
    }
    const res = await fetch('/api/byok', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        scope: 'byok',
        byokAction: 'save_credential',
        providerId,
        credentials: fieldValues,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.success) {
      return {
        ok: false,
        message: data?.message || 'Gagal memverifikasi atau mengenkripsi kredensial ke server.',
      };
    }

    const next = get().credentials.map((c) =>
      c.providerId === data.providerId
        ? {
            ...c,
            maskedKey: String(data.maskedKey || '••••'),
            status: (data.verificationStatus || 'active') as ProviderCredential['status'],
            verificationMessage: data.verificationMessage ? String(data.verificationMessage) : undefined,
            lastUsedAt: new Date().toISOString(),
          }
        : c
    );
    set({ credentials: next });
    return {
      ok: true,
      message: data.message || 'Kredensial terverifikasi & dienkripsi di Vault.',
      verifiedEndpoint: data.verifiedEndpoint,
      verificationStatus: data.verificationStatus || 'active',
    };
  },

  removeServerCredential: async (providerIdOrName) => {
    const spec = getByokProviderSpec(providerIdOrName);
    if (!spec) return { ok: false, message: 'Provider tidak dikenal.' };
    const headers = await getUserBearerHeader();
    if (!headers) return { ok: false, message: 'Sesi login berakhir.' };

    const res = await fetch('/api/byok', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        scope: 'byok',
        byokAction: 'remove_credential',
        providerId: spec.id,
      }),
    }).catch(() => null);
    if (!res?.ok) return { ok: false, message: 'Gagal mencabut kredensial dari Vault.' };

    set({
      credentials: get().credentials.map((c) =>
        c.providerId === spec.id
          ? { ...c, maskedKey: 'Belum dikonfigurasi', status: 'unconfigured', lastUsedAt: undefined }
          : c
      ),
    });
    return { ok: true };
  },

  purgeAllServerCredentials: async () => {
    scrubLegacyBrowserSecrets();
    const headers = await getUserBearerHeader();
    if (!headers) return { ok: false };
    const response = await fetch('/api/byok', {
      method: 'POST',
      headers,
      body: JSON.stringify({ scope: 'byok', byokAction: 'purge_all' }),
    }).catch(() => null);
    if (!response?.ok) return { ok: false };
    set({ credentials: DEFAULT_BYOK_CREDENTIALS });
    return { ok: true };
  },

  dispatchVideoSceneJob: async ({
    providerId = '',
    projectId,
    sceneNumber,
    modelId,
    prompt,
    aspectRatio = '9:16',
    durationSec = 8,
    imageUrl = '',
    remoteModelId = '',
  }) => {
    const headers = await getUserBearerHeader();
    if (!headers) return { ok: false, message: 'Sesi login tidak ditemukan.' };

    set({ isSubmitting: true });
    try {
      const res = await fetch('/api/byok', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          scope: 'byok',
          byokAction: 'submit_job',
          ...(providerId ? { providerId } : {}),
          projectId,
          sceneNumber,
          modelId,
          prompt,
          aspectRatio,
          durationSec,
          ...(imageUrl ? { imageUrl } : {}),
          ...(remoteModelId ? { remoteModelId } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.job) {
        return {
          ok: false,
          message: data?.message || 'Gagal mengirim job video ke provider.',
        };
      }
      const newJob = data.job as VideoGenerationJob;
      set({ jobs: [newJob, ...get().jobs] });
      return { ok: true, job: newJob };
    } catch (err: any) {
      return { ok: false, message: err?.message || 'Kesalahan jaringan saat dispatch video.' };
    } finally {
      set({ isSubmitting: false });
    }
  },

  pollVideoJob: async (job) => {
    const headers = await getUserBearerHeader();
    if (!headers || !job.providerJobId) {
      return { status: job.status };
    }
    const res = await fetch('/api/byok', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        scope: 'byok',
        byokAction: 'poll_job',
        jobId: job.id,
        providerId: job.providerId,
        modelId: job.modelId,
        providerJobId: job.providerJobId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.success && data?.status) {
      get().updateJobStatus(job.id, data.status, data.outputUrl || undefined, data.error || undefined);
      return { status: data.status, outputUrl: data.outputUrl || undefined, error: data.error || undefined };
    }
    return { status: job.status };
  },

  renderfulInvoke: async (payload) => {
    const headers = await getUserBearerHeader();
    if (!headers) return { ok: false, status: 401, message: 'Sesi login tidak ditemukan. Silakan login ulang.' };
    try {
      const res = await fetch('/api/byok', {
        method: 'POST',
        headers,
        body: JSON.stringify({ scope: 'byok', ...payload }),
      });
      const rawText = await res.text().catch(() => '');
      let data: Record<string, any> = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }
      if (!res.ok || !data?.success) {
        const snippet =
          !data?.message && !data?.error && rawText
            ? rawText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180)
            : '';
        let fallbackMessage = `Permintaan BYOK gagal (HTTP ${res.status}).`;
        if (res.status === 413) {
          fallbackMessage = 'Ukuran file gambar terlalu besar untuk server (HTTP 413). Gunakan gambar lebih kecil (maks. ~2 MB).';
        } else if (res.status === 504 || res.status === 524) {
          fallbackMessage = `Server provider melewati batas waktu (HTTP ${res.status}). Silakan coba lagi.`;
        } else if (snippet) {
          fallbackMessage = `Permintaan BYOK gagal (HTTP ${res.status}): ${snippet}`;
        }
        return {
          ok: false,
          status: res.status,
          data,
          message: data?.message || data?.error || fallbackMessage,
        };
      }
      return { ok: true, status: res.status, data };
    } catch (error) {
      return { ok: false, status: 0, message: error instanceof Error ? error.message : 'Kesalahan jaringan saat menghubungi provider BYOK.' };
    }
  },

  addCredential: (provider, maskedKey) => {
    const spec = getByokProviderSpec(provider);
    set({
      credentials: get().credentials.map((c) =>
        (spec && c.providerId === spec.id) || c.provider.toLowerCase().includes(provider.toLowerCase())
          ? { ...c, maskedKey, status: 'active', lastUsedAt: new Date().toISOString() }
          : c
      ),
    });
  },

  removeCredential: (provider) => {
    void get().removeServerCredential(provider);
  },

  purgeAllCredentials: () => {
    void get().purgeAllServerCredentials();
  },

  createJob: (projectId, sceneNumber, modelId) => {
    const newJob: VideoGenerationJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      projectId,
      sceneNumber,
      modelId,
      status: 'queued',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set({ jobs: [newJob, ...get().jobs] });
    return newJob;
  },

  updateJobStatus: (jobId, status, outputUrl, error) => {
    set({
      jobs: get().jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status,
              outputUrl: outputUrl || j.outputUrl,
              error: error || j.error,
              updatedAt: new Date().toISOString(),
            }
          : j
      ),
    });
  },

  clearCompletedJobs: () => {
    set({
      jobs: get().jobs.filter(
        (j) => j.status === 'queued' || j.status === 'submitted' || j.status === 'processing'
      ),
    });
  },

  resetVaultOnSignOut: () => {
    scrubLegacyBrowserSecrets();
    set({
      isKmsConfigured: false,
      kmsMode: 'unauthenticated',
      isLoadingVault: false,
      credentials: DEFAULT_BYOK_CREDENTIALS,
      jobs: [],
      isSubmitting: false,
    });
  },
}));

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('fixprom:auth-signout', () => {
    useByokStore.getState().resetVaultOnSignOut();
  });
}
