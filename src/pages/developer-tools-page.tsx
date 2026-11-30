import React, { useState, useEffect, useCallback } from 'react';
import {
  Terminal,
  Key,
  Copy,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ExternalLink,
  Download,
  ChevronRight,
  Code2,
  Cpu,
  Plug,
  Info,
  Sparkles,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore, getMcpDeletedCategoryIds } from '@/stores/admin-store';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';

interface ApiKeyAccessLog {
  client_ip: string;
  client_type: string;
  endpoint: string;
  status: string;
  reason?: string | null;
  created_at: string;
}

interface ApiKeyState {
  hasKey: boolean;
  keyPrefix: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  boundIp?: string | null;
  lastIp?: string | null;
  currentIp?: string | null;
  ipLockEnabled?: boolean;
  ipResetCount?: number;
  accessLogs?: ApiKeyAccessLog[];
  isPro: boolean;
}

type TabId = 'apikey' | 'chatgpt' | 'claude' | 'gemini' | 'cursor' | 'api';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'apikey', label: 'API Key', icon: <Key className="w-4 h-4" /> },
  { id: 'chatgpt', label: 'ChatGPT', icon: <Cpu className="w-4 h-4" /> },
  { id: 'claude', label: 'Claude Chat / Desktop', icon: <Terminal className="w-4 h-4" /> },
  { id: 'gemini', label: 'Gemini', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'cursor', label: 'Cursor / Windsurf', icon: <Code2 className="w-4 h-4" /> },
  { id: 'api', label: 'Direct API', icon: <Plug className="w-4 h-4" /> },
];

const MCP_URL = 'https://www.fixprom.com/api/mcp';

function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };
  return { copied, copy };
}

function CodeBlock({ code, id, label }: { code: string; id: string; label?: string }) {
  const { copied, copy } = useCopy();
  return (
    <div className="relative group">
      {label && <p className="text-xs text-zinc-400 mb-1.5 font-medium">{label}</p>}
      <div className="relative bg-zinc-950 border border-white/8 rounded-xl overflow-hidden">
        <pre className="text-xs text-zinc-300 p-4 overflow-x-auto font-mono leading-relaxed whitespace-pre-wrap break-all">
          {code}
        </pre>
        <button
          onClick={() => copy(code, id)}
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all opacity-0 group-hover:opacity-100 border border-white/5"
          title="Salin"
        >
          {copied === id
            ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

function InfoBox({ children, type = 'info' }: { children: React.ReactNode; type?: 'info' | 'warn' }) {
  return (
    <div className={clsx(
      'flex gap-2.5 p-3.5 rounded-xl border text-xs',
      type === 'warn'
        ? 'bg-amber-950/30 border-amber-500/20 text-amber-200'
        : 'bg-blue-950/20 border-blue-500/15 text-blue-200',
    )}>
      <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 w-7 h-7 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-xs font-bold text-amber-400">
        {n}
      </div>
      <div className="flex-1 space-y-3 pb-6 border-b border-white/5 last:border-0 last:pb-0">
        <p className="text-sm font-semibold text-zinc-100 mt-0.5">{title}</p>
        {children}
      </div>
    </div>
  );
}

// ─── Tab: API Key Generator ───────────────────────────────────────────────────
function ApiKeyTab({ isPro }: { isPro: boolean }) {
  const { user } = useAuthStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 39900);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const [state, setState] = useState<ApiKeyState | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [resettingIp, setResettingIp] = useState(false);
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const { copied, copy } = useCopy();

  const fetchKeyState = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/manage-apikey?action=get', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const json = await res.json();
      if (json.success) setState(json);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    queueMicrotask(() => {
      void fetchKeyState();
    });
  }, [fetchKeyState]);

  const handleGenerate = async () => {
    setGenerating(true); setMsg(null); setRawKey(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/manage-apikey?action=generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (json.success) {
        setRawKey(json.rawKey); setShowKey(true);
        setMsg({ type: 'ok', text: 'Key baru berhasil dibuat. Salin sekarang — tidak bisa dilihat lagi setelah halaman ditutup.' });
        fetchKeyState();
      } else {
        setMsg({ type: 'err', text: json.message || 'Gagal generate key.' });
      }
    } finally { setGenerating(false); }
  };

  const handleRevoke = async () => {
    if (!confirm('Cabut API key aktif? Semua integrasi yang menggunakannya akan berhenti bekerja.')) return;
    setRevoking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await fetch('/api/manage-apikey?action=revoke', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' },
      });
      setRawKey(null);
      setMsg({ type: 'ok', text: 'API key berhasil dicabut.' });
      fetchKeyState();
    } finally { setRevoking(false); }
  };

  const handleResetIpLock = async () => {
    setResettingIp(true);
    setMsg(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/manage-apikey?action=reset_ip', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}`, 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (json.success) {
        setMsg({ type: 'ok', text: json.message || 'Kunci IP berhasil diperbarui ke perangkat ini.' });
        fetchKeyState();
      } else {
        setMsg({ type: 'err', text: json.message || 'Gagal memperbarui kunci IP.' });
      }
    } finally { setResettingIp(false); }
  };

  if (!isPro) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-5 text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <Lock className="w-6 h-6 text-amber-400" />
        </div>
        <div className="space-y-1.5">
          <p className="text-base font-semibold text-zinc-100">Developer Tools — Khusus Pro</p>
          <p className="text-sm text-zinc-400 max-w-xs">
            Generate API key, sambungkan Fixprom ke ChatGPT, Claude, Cursor, Windsurf, atau akses langsung via REST API. Semua fitur tersedia di paket Pro.
          </p>
        </div>
        <NavLink
          to="/pricing"
          className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black transition-colors shadow-lg shadow-amber-500/20"
        >
          Upgrade ke Pro <ChevronRight className="w-4 h-4" />
        </NavLink>
        <p className="text-xs text-zinc-500">{formattedMonthlyPrice}/bulan · 350 Kredit · API Access Penuh</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-zinc-100 mb-1">API Key Anda</h3>
        <p className="text-xs text-zinc-400">
          Format: <code className="bg-zinc-800 px-1 rounded text-zinc-200">fxp_...</code> —
          gunakan sebagai <code className="bg-zinc-800 px-1 rounded text-zinc-200">Authorization: Bearer {'<key>'}</code> di semua integrasi.
          Fixprom hanya menyimpan hash SHA-256, bukan raw key.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-zinc-900 border border-white/8 space-y-3">
        {loading ? (
          <p className="text-xs text-zinc-400 animate-pulse">Memeriksa status key...</p>
        ) : state?.hasKey ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" />
                <span className="text-xs font-semibold text-emerald-400">Key Aktif</span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">
                Dibuat: {state.createdAt ? new Date(state.createdAt).toLocaleDateString('id-ID') : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs bg-zinc-950 rounded-lg px-3 py-2 border border-white/5">
              <span className="text-zinc-300">{state.keyPrefix}...</span>
              <span className="text-zinc-600">{'*'.repeat(28)}</span>
            </div>
            {state.lastUsedAt && (
              <p className="text-[10px] text-zinc-500">
                Terakhir digunakan: {new Date(state.lastUsedAt).toLocaleString('id-ID')}
              </p>
            )}
            <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="space-y-0.5 text-zinc-400">
                <p>
                  IP Terikat (Device Lock):{' '}
                  <code className="text-emerald-300 bg-zinc-950 px-1.5 py-0.5 rounded font-mono">
                    {state.boundIp || state.currentIp || 'Menunggu koneksi pertama'}
                  </code>
                </p>
                {state.lastIp && (
                  <p className="text-[10px] text-zinc-500">
                    IP akses terakhir: <span className="font-mono text-zinc-400">{state.lastIp}</span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetIpLock}
                disabled={resettingIp}
                className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 transition-colors disabled:opacity-50"
              >
                {resettingIp ? 'Menyimpan...' : 'Kunci ke IP Saat Ini'}
              </button>
            </div>
            {state.accessLogs && state.accessLogs.length > 0 && (
              <div className="pt-2 border-t border-white/5 space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Log Akses IP Terbaru
                </p>
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {state.accessLogs.map((log, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
                      <span>{log.client_ip} · {log.endpoint}</span>
                      <span className={log.status.startsWith('blocked') ? 'text-red-400' : 'text-emerald-400'}>
                        {log.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-zinc-400">Belum ada API key aktif. Klik tombol di bawah untuk generate.</p>
        )}
      </div>

      {rawKey && (
        <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-semibold text-amber-300">Salin sekarang — tidak muncul lagi</span>
            </div>
            <button onClick={() => setShowKey(!showKey)} className="text-zinc-400 hover:text-zinc-200 transition-colors">
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {showKey && (
            <div className="relative group">
              <div className="font-mono text-xs text-amber-200 bg-zinc-950 rounded-lg px-3 py-2.5 border border-amber-500/20 break-all pr-10">
                {rawKey}
              </div>
              <button
                onClick={() => copy(rawKey, 'rawkey')}
                className="absolute top-2 right-2 p-1 rounded bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 transition-colors"
              >
                {copied === 'rawkey' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      )}

      {msg && (
        <div className={clsx(
          'flex items-center gap-2 text-xs px-3 py-2 rounded-lg border',
          msg.type === 'ok'
            ? 'bg-emerald-950/30 border-emerald-500/20 text-emerald-300'
            : 'bg-red-950/30 border-red-500/20 text-red-300',
        )}>
          {msg.type === 'ok'
            ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          {msg.text}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black transition-colors disabled:opacity-50"
        >
          <RefreshCw className={clsx('w-3.5 h-3.5', generating && 'animate-spin')} />
          {state?.hasKey ? 'Rotasi Key Baru' : 'Generate API Key'}
        </button>
        {state?.hasKey && (
          <button
            onClick={handleRevoke}
            disabled={revoking}
            className="flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Cabut Key
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Tab: ChatGPT ─────────────────────────────────────────────────────────────
function ChatGptTab({ isPro }: { isPro: boolean }) {
  return (
    <div className="space-y-8">
      <InfoBox type="info">
        ChatGPT kini mendukung koneksi langsung ke <strong>MCP server</strong> via URL (bukan lagi hanya Custom GPT Actions).
        Fixprom menyediakan endpoint MCP di <code className="bg-blue-900/40 px-1 rounded">{MCP_URL}</code>.
        Butuh akun <strong>ChatGPT Pro, Team, Enterprise, atau Edu</strong>.
        {!isPro && <span className="ml-1 text-amber-300 font-medium">— Juga butuh Fixprom Pro API key.</span>}
      </InfoBox>

      <div className="space-y-6">
        <Step n={1} title='Buka chatgpt.com → klik "Plugin" di sidebar kiri → klik ikon "+"'>
          <p className="text-xs text-zinc-400">
            Atau navigasi langsung ke <code className="bg-zinc-800 px-1 rounded text-zinc-200">chatgpt.com/plugins</code>.
            Pilih <strong className="text-zinc-200">Tambahkan server MCP kustom</strong>.
          </p>
        </Step>

        <Step n={2} title='Isi formulir "Tambahkan server MCP kustom"'>
          <div className="text-xs text-zinc-400 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-[90px_1fr] gap-y-1.5 items-start">
              <span className="text-zinc-500">Nama</span>
              <span className="text-zinc-200 font-medium">Fixprom - FlowStoryboard Pro</span>
              <span className="text-zinc-500">Deskripsi</span>
              <span className="text-zinc-200">9-panel storyboard image prompts & timed 10-second video prompts for Google Flow & Veo 2</span>
              <span className="text-zinc-500">Koneksi</span>
              <span className="text-zinc-200">URL server</span>
            </div>
          </div>
          <CodeBlock code={MCP_URL} id="chatgpt-url" label="URL Server" />
        </Step>

        <Step n={3} title='Autentikasi — Kunci API (Direkomendasikan & Paling Stabil)'>
          <div className="text-xs text-zinc-400 space-y-2">
            <p>
              Pada dropdown <strong className="text-zinc-200">Autentikasi</strong> di ChatGPT, pilih <strong className="text-amber-400">Kunci API (API Key / Bearer)</strong>.
            </p>
            <div className="p-3 rounded-lg bg-zinc-950 border border-white/5 space-y-1.5 text-[11px]">
              <p>• <strong>Jenis Autentikasi:</strong> <code className="text-amber-300 font-mono">Bearer</code></p>
              <p>• <strong>Kunci API:</strong> Masukkan API Key Fixprom Pro Anda (<code className="text-amber-300 font-mono">fxp_...</code>) dari tab <strong className="text-zinc-200">API Key</strong></p>
            </div>
            <p className="text-[11px] text-zinc-500">
              Catatan: Fixprom juga mendukung autentikasi <em>OAuth 2.1 + PKCE S256</em> (RFC 9728 & RFC 8414). Namun, opsi <strong>Kunci API</strong> lebih direkomendasikan karena bebas gangguan pop-up browser blocker.
            </p>
          </div>
        </Step>

        <Step n={4} title='Centang persetujuan risiko → klik "Buat sebagai plugin" / "Simpan"'>
          <p className="text-xs text-zinc-400">
            ChatGPT akan langsung mengonfirmasi koneksi server dan mengimpor 5 tool inti FlowStoryboard-Pro (serta tool kompatibilitas):
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <code className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-amber-300 font-mono">flowstoryboard_get_workflow</code>
            <code className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-zinc-200 font-mono">flowstoryboard_get_templates</code>
            <code className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-zinc-200 font-mono">flowstoryboard_build_negative_prompts</code>
            <code className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-amber-300 font-mono">flowstoryboard_build_timeline</code>
            <code className="bg-zinc-800 px-2 py-0.5 rounded text-xs text-emerald-300 font-mono">flowstoryboard_validate</code>
          </div>

          <div className="mt-3 p-3 rounded-lg bg-blue-950/30 border border-blue-500/20 text-[11px] text-blue-200 space-y-1">
            <p className="font-semibold text-blue-300">💡 Solusi jika muncul "We couldn't confirm the connection":</p>
            <p>1. Buka <strong>Settings (Pengaturan)</strong> ChatGPT → menu <strong>Connected apps / Aplikasi Terhubung</strong>.</p>
            <p>2. Hapus / cabut draft plugin <em>Fixprom Creative Engine</em> atau yang gagal terhubung sebelumnya.</p>
            <p>3. Tambahkan kembali dengan memilih metode <strong className="text-white">Kunci API</strong> dan masukkan API key <code className="bg-blue-900/50 px-1 rounded text-white">fxp_...</code>.</p>
          </div>
        </Step>

        <Step n={5} title='Mulai gunakan di chat'>
          <p className="text-xs text-zinc-400">
            Ketik di ChatGPT:{' '}
            <em className="text-zinc-200">"Gunakan FlowStoryboard Pro untuk buatkan storyboard iklan produk kopi botol dingin 10 detik gaya cinematic photorealistic"</em>
            {' '}— ChatGPT akan memanggil tool FlowStoryboard Pro secara otomatis.
          </p>
        </Step>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <a
          href="/FlowStoryboard_Pro.zip"
          download="FlowStoryboard_Pro.zip"
          className="inline-flex items-center gap-2 text-xs font-semibold py-2 px-3.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-500/30 transition-colors shadow"
        >
          <Download className="w-3.5 h-3.5" /> Unduh Paket Plugin (FlowStoryboard_Pro.zip)
        </a>

        <a
          href={`${MCP_URL}?health=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Verifikasi endpoint MCP
        </a>
      </div>
    </div>
  );
}

// ─── Tab: Claude Desktop ──────────────────────────────────────────────────────
function ClaudeTab() {
  const mcpRemoteBridge = `{
  "mcpServers": {
    "fixprom": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "${MCP_URL}",
        "--header",
        "Authorization: Bearer fxp_<API_KEY_ANDA>"
      ]
    }
  }
}`;

  return (
    <div className="space-y-8">
      <InfoBox type="info">
        Claude Desktop mendukung dua cara: <strong>(A) UI Connectors</strong> — tambah URL langsung di Settings,
        atau <strong>(B) config file</strong> menggunakan <code className="bg-blue-900/40 px-1 rounded">mcp-remote</code> sebagai bridge.
        Cara A lebih mudah; Cara B untuk pengguna advanced yang perlu header custom.
      </InfoBox>

      {/* Cara A */}
      <div>
        <p className="text-xs font-bold text-violet-400 uppercase tracking-wider mb-4">Cara A — UI (Disarankan)</p>
        <div className="space-y-6">
          <Step n={1} title="Buka Claude Desktop → Settings">
            <div className="text-xs text-zinc-400 space-y-1">
              <p>• <strong className="text-zinc-200">macOS:</strong> klik menu <strong>Claude</strong> di menu bar atas → <strong>Settings...</strong> (atau ⌘,)</p>
              <p>• <strong className="text-zinc-200">Windows:</strong> klik ikon menu kiri atas → <strong>File → Settings</strong></p>
            </div>
          </Step>

          <Step n={2} title='Klik tab "Connectors" → "Add custom connector"'>
            <CodeBlock code={MCP_URL} id="claude-url-a" label="URL MCP Server Fixprom" />
          </Step>

          <Step n={3} title="Restart Claude Desktop">
            <p className="text-xs text-zinc-400">
              Setelah restart, Fixprom tools akan muncul otomatis. Ketik di chat:{' '}
              <em className="text-zinc-200">"Buatkan storyboard 9 panel untuk video horor viral"</em>
            </p>
          </Step>
        </div>
      </div>

      <div className="border-t border-white/5 pt-6">
        <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Cara B — Config File (Advanced)</p>
        <div className="space-y-6">
          <Step n={1} title="Install Node.js v18+ jika belum ada">
            <CodeBlock code="node --version  # harus v18 atau lebih baru" id="claude-node" />
          </Step>

          <Step n={2} title="Buka file konfigurasi Claude Desktop">
            <div className="text-xs text-zinc-400 space-y-1">
              <p>• <strong className="text-zinc-200">macOS:</strong> <code className="bg-zinc-800 px-1 rounded">~/Library/Application Support/Claude/claude_desktop_config.json</code></p>
              <p>• <strong className="text-zinc-200">Windows:</strong> <code className="bg-zinc-800 px-1 rounded">%APPDATA%\Claude\claude_desktop_config.json</code></p>
            </div>
          </Step>

          <Step n={3} title="Tambahkan konfigurasi berikut (ganti API_KEY_ANDA)">
            <CodeBlock code={mcpRemoteBridge} id="claude-config-b" label="claude_desktop_config.json" />
            <InfoBox type="warn">
              Ganti <code className="bg-amber-900/40 px-1 rounded">fxp_{'<API_KEY_ANDA>'}</code> dengan API key Fixprom Anda dari tab API Key.
            </InfoBox>
          </Step>

          <Step n={4} title="Simpan file → Restart Claude Desktop">
            <p className="text-xs text-zinc-400">Claude akan mendeteksi 4 tools Fixprom secara otomatis.</p>
          </Step>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href="/FlowStoryboard_Pro-Claude.zip"
          download="FlowStoryboard_Pro-Claude.zip"
          className="inline-flex items-center gap-2 text-xs font-semibold py-2 px-3.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 transition-colors shadow"
        >
          <Download className="w-3.5 h-3.5" /> Unduh Paket Claude (FlowStoryboard_Pro-Claude.zip)
        </a>
        <a
          href={`${MCP_URL}?health=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Verifikasi endpoint MCP
        </a>
      </div>

      <InfoBox type="info">
        <strong>Claude Chat (Web) — Upload Plugin &amp; OAuth 2.1 Wajib:</strong> Buka{' '}
        <strong>claude.ai → Settings → Capabilities / Connectors</strong>, unggah{' '}
        <code className="bg-blue-900/40 px-1 rounded">FlowStoryboard_Pro-Claude.zip</code> (berisi{' '}
        <code className="bg-blue-900/40 px-1 rounded">.claude-plugin/plugin.json</code>,{' '}
        <code className="bg-blue-900/40 px-1 rounded">.mcp.json</code> OAuth discovery, dan thin-client{' '}
        <code className="bg-blue-900/40 px-1 rounded">SKILL.md</code> v2.1).
      </InfoBox>

      <InfoBox type="warn">
        <strong>Wajib Autentikasi OAuth 2.1 (Mode "Tanpa masuk" Ditolak):</strong> Server MCP Fixprom merespons
        HTTP 401 OAuth Challenge pada seluruh probe awal, sehingga Claude otomatis meminta login{' '}
        <strong>OAuth 2.1</strong> (<code className="bg-amber-900/40 px-1 rounded">/api/oauth/authorize</code>).
        Pengguna harus masuk dengan <strong>Email &amp; Kata Sandi akun Creator Pro</strong> atau{' '}
        <code className="bg-amber-900/40 px-1 rounded">API Key (fxp_...)</code> yang terkunci ke IP perangkat.
      </InfoBox>
    </div>
  );
}

// ─── Tab: Gemini (Gems, Google AI Studio & Gemini CLI / Antigravity) ──────────
function GeminiTab() {
  return (
    <div className="space-y-8">
      <InfoBox type="info">
        Paket <strong>FlowStoryboard_Pro-Gemini.zip</strong> berisi dua folder terpisah sesuai platform:
        <br />• <code className="bg-blue-900/40 px-1 rounded">gemini-web-keahlian/</code> — <strong>100% bebas .json</strong> (hanya <code className="bg-blue-900/40 px-1 rounded">.md</code>, <code className="bg-blue-900/40 px-1 rounded">.txt</code>, <code className="bg-blue-900/40 px-1 rounded">.py</code>) agar lolos upload di <strong>Gemini Web (Sesuaikan → Keahlian / Gems)</strong> + script <code className="bg-blue-900/40 px-1 rounded">fixprom_client.py</code> untuk autentikasi <code className="bg-blue-900/40 px-1 rounded">fxp_...</code>.
        <br />• <code className="bg-blue-900/40 px-1 rounded">gemini-cli-mcp/</code> — Berisi <code className="bg-blue-900/40 px-1 rounded">gemini-extension.json</code>, <code className="bg-blue-900/40 px-1 rounded">GEMINI.md</code>, <code className="bg-blue-900/40 px-1 rounded">openapi-fixprom.json</code>, dan <code className="bg-blue-900/40 px-1 rounded">SKILL.md</code> untuk <strong>Gemini CLI / Antigravity</strong>.
      </InfoBox>

      <div className="flex flex-wrap items-center gap-3">
        <a
          href="/FlowStoryboard_Pro-Gemini.zip"
          download="FlowStoryboard_Pro-Gemini.zip"
          className="inline-flex items-center gap-2 text-xs font-semibold py-2.5 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition-colors shadow"
        >
          <Download className="w-3.5 h-3.5" /> Unduh Paket Gemini (FlowStoryboard_Pro-Gemini.zip)
        </a>
        <a
          href="/fixprom-openapi.json"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs text-zinc-300 hover:text-white py-2 px-3 rounded-lg bg-white/5 border border-white/10 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Lihat OpenAPI Schema (JSON)
        </a>
      </div>

      <div>
        <p className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-4">Cara 1 — Gemini Web (Sesuaikan → Keahlian / Custom Gem)</p>
        <div className="space-y-6">
          <Step n={1} title="Ekstrak FlowStoryboard_Pro-Gemini.zip">
            <p className="text-xs text-zinc-400">
              Buka folder <code className="bg-zinc-800 px-1 rounded text-zinc-200">gemini-web-keahlian/</code>. Semua file di dalamnya berformat{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">.md</code>,{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">.txt</code>, dan{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">.py</code> (<code className="bg-zinc-800 px-1 rounded text-zinc-200">SKILL.md</code>,{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">GEMINI.md</code>,{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">openapi-fixprom.txt</code>,{' '}
              <code className="bg-zinc-800 px-1 rounded text-zinc-200">fixprom_client.py</code>) sehingga 100% kompatibel dengan upload Gemini Web.
            </p>
          </Step>
          <Step n={2} title='Buka gemini.google.com → Sesuaikan → Keahlian → "Tambahkan file"'>
            <p className="text-xs text-zinc-400">
              Upload folder <code className="bg-zinc-800 px-1 rounded text-zinc-200">gemini-web-keahlian/</code> (atau pilih semua file di dalamnya). Jangan upload folder <code className="bg-zinc-800 px-1 rounded text-zinc-200">gemini-cli-mcp/</code> ke Gemini Web karena mengandung <code className="bg-zinc-800 px-1 rounded text-zinc-200">.json</code>.
            </p>
          </Step>
          <Step n={3} title="Autentikasi & mulai gunakan">
            <p className="text-xs text-zinc-400">
              Ketik: <em className="text-zinc-200">"Mulai FlowStoryboard Pro"</em> — Gemini akan memandu pilihan kategori, durasi (10s–60s), gaya visual, dan voiceover, lalu mengeksekusi via <code className="bg-zinc-800 px-1 rounded text-zinc-200">fixprom_client.py</code> atau menyiapkan perintah <code className="bg-zinc-800 px-1 rounded text-zinc-200">curl</code> terotorisasi API Key <code className="bg-zinc-800 px-1 rounded text-zinc-200">fxp_...</code>.
            </p>
          </Step>
        </div>
      </div>

      <div className="border-t border-white/5 pt-6">
        <p className="text-xs font-bold text-violet-400 uppercase tracking-wider mb-4">Cara 2 — Gemini CLI / Antigravity MCP Extension</p>
        <div className="space-y-4">
          <Step n={1} title="Sambungkan endpoint MCP Fixprom">
            <CodeBlock code={MCP_URL} id="gemini-mcp-url" label="MCP Server URL (gemini-extension.json)" />
            <InfoBox type="warn">
              <strong>Wajib Otorisasi API Key Pro:</strong> Baik via MCP (<code className="bg-amber-900/40 px-1 rounded">gemini-extension.json</code>) maupun OpenAPI (<code className="bg-amber-900/40 px-1 rounded">/api/v1-tools</code>), sertakan header{' '}
              <code className="bg-amber-900/40 px-1 rounded">Authorization: Bearer fxp_{'<API_KEY_ANDA>'}</code>. Request generate tanpa API Key Pro akan ditolak (401).
            </InfoBox>
          </Step>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Cursor / Windsurf ───────────────────────────────────────────────────
function CursorTab() {
  const cursorGlobal = `{
  "mcpServers": {
    "fixprom": {
      "url": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer fxp_<API_KEY_ANDA>"
      }
    }
  }
}`;

  const cursorEnv = `{
  "mcpServers": {
    "fixprom": {
      "url": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer \${env:FIXPROM_API_KEY}"
      }
    }
  }
}`;

  const windsurfConfig = `{
  "mcpServers": {
    "fixprom": {
      "serverUrl": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer fxp_<API_KEY_ANDA>"
      }
    }
  }
}`;

  return (
    <div className="space-y-10">
      {/* Cursor */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 rounded bg-zinc-700 flex items-center justify-center">
            <Code2 className="w-3 h-3 text-zinc-300" />
          </div>
          <p className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Cursor</p>
        </div>
        <div className="space-y-6">
          <Step n={1} title="Buka atau buat file ~/.cursor/mcp.json (global untuk semua project)">
            <CodeBlock code={cursorGlobal} id="cursor-global" label="~/.cursor/mcp.json" />
            <InfoBox type="info">
              Untuk menjaga API key tidak masuk Git, gunakan environment variable:
            </InfoBox>
            <CodeBlock code={cursorEnv} id="cursor-env" label="Versi dengan env variable (aman di Git)" />
            <p className="text-xs text-zinc-500 mt-1">
              Lalu set di terminal: <code className="bg-zinc-800 px-1 rounded text-zinc-200">export FIXPROM_API_KEY=fxp_...</code>
            </p>
          </Step>

          <Step n={2} title="Simpan file → Restart Cursor">
            <p className="text-xs text-zinc-400">
              Buka panel <strong className="text-zinc-200">Customize → MCPs</strong> di Cursor untuk verifikasi koneksi.
              Jika gagal, cek <strong>Output Panel → MCP Logs</strong>.
            </p>
          </Step>

          <Step n={3} title="Gunakan di Cursor Chat">
            <p className="text-xs text-zinc-400">
              Ketik di Cursor Agent: <em className="text-zinc-200">"Gunakan Fixprom untuk buatkan 3 ide konten niche tech review"</em>
            </p>
          </Step>
        </div>
      </div>

      {/* Windsurf */}
      <div className="border-t border-white/5 pt-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-5 h-5 rounded bg-zinc-700 flex items-center justify-center">
            <Code2 className="w-3 h-3 text-zinc-300" />
          </div>
          <p className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Windsurf</p>
        </div>
        <div className="space-y-6">
          <Step n={1} title="Buka MCP config file Windsurf">
            <div className="text-xs text-zinc-400 space-y-1 mb-2">
              <p>• <strong className="text-zinc-200">macOS/Linux:</strong> <code className="bg-zinc-800 px-1 rounded">~/.codeium/windsurf/mcp_config.json</code></p>
              <p>• <strong className="text-zinc-200">Windows:</strong> <code className="bg-zinc-800 px-1 rounded">%APPDATA%\codeium\windsurf\mcp_config.json</code></p>
            </div>
            <InfoBox type="info">
              Cara cepat: Di Windsurf, klik ikon <strong>hammer/tools</strong> di toolbar Cascade → titik tiga <strong>(...)</strong> → <strong>Open MCP config file</strong>.
            </InfoBox>
          </Step>

          <Step n={2} title="Tambahkan konfigurasi Fixprom (pakai serverUrl, bukan url)">
            <CodeBlock code={windsurfConfig} id="windsurf-cfg" label="mcp_config.json — perhatikan: pakai serverUrl (bukan url)" />
            <InfoBox type="warn">
              Windsurf menggunakan field <code className="bg-amber-900/40 px-1 rounded">serverUrl</code> (bukan <code className="bg-amber-900/40 px-1 rounded">url</code>).
              Ini berbeda dengan Cursor — pastikan nama field-nya tepat.
            </InfoBox>
          </Step>

          <Step n={3} title="Simpan → Refresh Cascade panel">
            <p className="text-xs text-zinc-400">
              Klik <strong className="text-zinc-200">Refresh</strong> di panel Cascade atau restart Windsurf.
              Fixprom tools akan muncul di daftar tools Cascade.
            </p>
          </Step>
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Direct API ──────────────────────────────────────────────────────────
function DirectApiTab({ isPro }: { isPro: boolean }) {
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const mcpDeletedCategoryIds = getMcpDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const activeCategoryCount = CONTENT_CATEGORIES.length - mcpDeletedCategoryIds.length;
  const baseUrl = 'https://www.fixprom.com/api/v1-tools';

  const curlIdeas = `curl -X POST "${baseUrl}?action=generate_viral_ideas" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer fxp_<API_KEY>" \\
  -d '{
    "topic": "Kehidupan freelancer Indonesia",
    "category": "relatable-animation",
    "count": 3,
    "tone": "satir-komedi",
    "targetAudience": "Gen Z dan Milenial",
    "duration": "60s"
  }'`;

  const curlStoryboard = `curl -X POST "${baseUrl}?action=generate_storyboard" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer fxp_<API_KEY>" \\
  -d '{
    "ideaTitle": "Deadline 5 Menit Sebelum Jam 12",
    "premise": "Freelancer panik saat klien minta revisi mendadak.",
    "visualStyleId": "cinematic_realistic",
    "panelCount": 9,
    "targetModel": "google-veo-2",
    "dialogueLanguage": "Bahasa Indonesia santai"
  }'`;

  const curlFree = `# Tidak butuh auth
curl "${baseUrl}?action=list_categories"
curl "${baseUrl}?action=list_visual_styles"`;

  const curlMcpInit = `# Verifikasi MCP endpoint
curl -X POST "${MCP_URL}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer fxp_<API_KEY>" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-05","clientInfo":{"name":"test","version":"1.0"}}}'`;

  return (
    <div className="space-y-6">
      <InfoBox type="info">
        Dua endpoint tersedia: <code className="bg-blue-900/40 px-1 rounded">/api/v1-tools</code> (REST sederhana) dan
        <code className="bg-blue-900/40 px-1 mx-1 rounded">/api/mcp</code> (JSON-RPC MCP protocol).
        Gunakan <code className="bg-blue-900/40 px-1 rounded">/api/v1-tools</code> untuk integrasi kode langsung.
        {!isPro && <span className="ml-1 text-amber-300 font-medium">— Butuh Fixprom Pro API key untuk generate tools.</span>}
      </InfoBox>

      <div>
        <p className="text-xs font-semibold text-zinc-200 mb-2">Endpoint Tersedia</p>
        <div className="space-y-2 text-xs">
          {[
            { endpoint: '/api/v1-tools?action=list_categories', method: 'GET', auth: 'Tidak perlu', desc: 'Daftar ' + activeCategoryCount + ' kategori konten viral realistis' },
            { endpoint: '/api/v1-tools?action=list_visual_styles', method: 'GET', auth: 'Tidak perlu', desc: '14 gaya visual sinematik' },
            { endpoint: '/api/v1-tools?action=generate_viral_ideas', method: 'POST', auth: 'fxp_ key', desc: 'Generate 1–5 konsep ide viral' },
            { endpoint: '/api/v1-tools?action=generate_storyboard', method: 'POST', auth: 'fxp_ key', desc: 'Generate storyboard 4–15 panel' },
            { endpoint: '/api/mcp', method: 'POST', auth: 'fxp_ key / OAuth 2.1', desc: 'MCP JSON-RPC (5 tool FlowStoryboard-Pro + legacy compatibility)' },
          ].map((ep) => (
            <div key={ep.endpoint} className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900 border border-white/5">
              <span className={clsx(
                'shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded font-mono',
                ep.method === 'GET' ? 'bg-blue-500/15 text-blue-400' : 'bg-amber-500/15 text-amber-400',
              )}>{ep.method}</span>
              <div className="min-w-0">
                <code className="text-zinc-200 text-[11px]">{ep.endpoint}</code>
                <p className="text-zinc-500 mt-0.5">{ep.desc} · Auth: <span className="text-zinc-400">{ep.auth}</span></p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CodeBlock code={curlFree} id="api-free" label="List kategori & gaya visual (tanpa auth)" />
      <CodeBlock code={curlIdeas} id="api-ideas" label="Generate 3 ide viral (POST, butuh fxp_ key)" />
      <CodeBlock code={curlStoryboard} id="api-storyboard" label="Generate storyboard 9 panel (POST, butuh fxp_ key)" />
      <CodeBlock code={curlMcpInit} id="api-mcp-init" label="Test MCP endpoint (JSON-RPC initialize)" />

      <div className="p-4 rounded-xl bg-zinc-900 border border-white/8 space-y-3 text-xs">
        <p className="font-semibold text-zinc-200">Contoh response generate_viral_ideas</p>
        <CodeBlock code={`{
  "success": true,
  "ideas": [
    {
      "id": "idea-1",
      "title": "Judul tajam yang menarik",
      "hook": "Kalimat pembuka 0-3 detik yang langsung menyentak",
      "premise": "Konflik → Eskalasi → Twist",
      "visualStyleRecommendation": "01 — Ultra Photorealistic Cinematic",
      "emotionalPayoff": "Tertawa miris",
      "callToAction": "Kamu pernah ngalamin ini? Komen di bawah!"
    }
  ],
  "meta": { "topic": "...", "category": "...", "count": 3, "tier": "pro" }
}`} id="api-resp" />
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function DeveloperToolsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('apikey');
  const { isFeatureAccessible } = useSubscriptionStore();
  const { t } = useLanguageStore();

  const isPro = isFeatureAccessible('pro');

  return (
    <div className="min-h-screen bg-[#09090c] text-white">
      {/* Header */}
      <div className="border-b border-white/5 px-6 py-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
            <Terminal className="w-4 h-4 text-violet-400" />
          </div>
          <h1 className="text-lg font-bold text-zinc-100">Developer Tools</h1>
          {isPro ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              PRO ACTIVE
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20">
              <Lock className="w-2.5 h-2.5 inline mr-0.5" />PRO Required
            </span>
          )}
        </div>
        <p className="text-xs text-zinc-400 ml-11">
          {t(
            'Sambungkan Fixprom ke ChatGPT, Claude Chat/Desktop, Gemini, Cursor, Windsurf, atau akses langsung via API.',
            'Connect Fixprom to ChatGPT, Claude Chat/Desktop, Gemini, Cursor, Windsurf, or direct API access.',
          )}
        </p>
        <p className="text-[10px] text-zinc-600 ml-11 mt-0.5">
          MCP endpoint: <span className="font-mono text-zinc-500">{MCP_URL}</span>
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-white/5 px-6">
        <div className="flex gap-1 overflow-x-auto scrollbar-none py-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 px-3 py-2.5 rounded-t-lg text-xs font-medium whitespace-nowrap transition-all',
                activeTab === tab.id
                  ? 'text-violet-300 border-b-2 border-violet-400 bg-violet-500/8'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/4',
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-8 max-w-3xl">
        {activeTab === 'apikey' && <ApiKeyTab isPro={isPro} />}
        {activeTab === 'chatgpt' && <ChatGptTab isPro={isPro} />}
        {activeTab === 'claude' && <ClaudeTab />}
        {activeTab === 'gemini' && <GeminiTab />}
        {activeTab === 'cursor' && <CursorTab />}
        {activeTab === 'api' && <DirectApiTab isPro={isPro} />}
      </div>
    </div>
  );
}
