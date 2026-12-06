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

interface ApiKeyState {
  hasKey: boolean;
  keyPrefix: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  isPro: boolean;
}

type TabId = 'apikey' | 'chatgpt' | 'claude' | 'gemini' | 'api';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'apikey', label: 'API Key', icon: <Key className="w-4 h-4" /> },
  { id: 'chatgpt', label: 'ChatGPT', icon: <Cpu className="w-4 h-4" /> },
  { id: 'claude', label: 'Claude Chat / Desktop', icon: <Terminal className="w-4 h-4" /> },
  { id: 'gemini', label: 'Gemini', icon: <Sparkles className="w-4 h-4" /> },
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
      {label && <p className="text-xs text-ink font-semibold mb-1.5">{label}</p>}
      <div className="relative bg-ink border border-ink rounded-xl overflow-hidden">
        <pre className="text-xs text-paper p-4 overflow-x-auto font-mono leading-relaxed whitespace-pre-wrap break-all">
          {code}
        </pre>
        <button
          type="button"
          onClick={() => copy(code, id)}
          className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-paper transition-[opacity,background-color,color] duration-150 opacity-0 group-hover:opacity-100 border border-white/15 cursor-pointer"
          title="Salin"
        >
          {copied === id
            ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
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
        ? 'bg-[#fbf7f2] border-cinema-accent/30 text-ink'
        : 'bg-paper border-paper-line text-ink-secondary',
    )}>
      <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-cinema-accent" />
      <span className="leading-relaxed">{children}</span>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="shrink-0 w-7 h-7 rounded-full bg-ink text-paper flex items-center justify-center text-xs font-bold font-mono">
        {n}
      </div>
      <div className="flex-1 space-y-3 pb-6 border-b border-paper-line last:border-0 last:pb-0">
        <p className="text-sm font-semibold text-ink mt-0.5">{title}</p>
        {children}
      </div>
    </div>
  );
}

// ─── Tab: API Key Generator ───────────────────────────────────────────────────
function ApiKeyTab({ isPro }: { isPro: boolean }) {
  const { user } = useAuthStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const [state, setState] = useState<ApiKeyState | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [revoking, setRevoking] = useState(false);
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

  if (!isPro) {
    return (
      <div className="flex flex-col items-center justify-center py-14 gap-5 text-center">
        <div className="w-14 h-14 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center">
          <Lock className="w-6 h-6 text-cinema-accent" />
        </div>
        <div className="space-y-1.5">
          <p className="font-display text-lg font-bold text-ink">Developer Tools — Khusus Pro</p>
          <p className="text-xs sm:text-sm text-ink-secondary max-w-xs leading-relaxed">
            Generate API key, sambungkan Fixprom ke ChatGPT, Claude, Gemini, atau akses langsung via REST API. Semua fitur tersedia di paket Pro.
          </p>
        </div>
        <NavLink
          to="/pricing"
          className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors"
        >
          Upgrade ke Pro <ChevronRight className="w-4 h-4" />
        </NavLink>
        <p className="text-xs text-ink-muted">{formattedMonthlyPrice}/bulan · 350 Kredit · API Access Penuh</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-sm font-bold text-ink mb-1">API Key Anda</h3>
        <p className="text-xs text-ink-secondary">
          Format: <code className="bg-paper-subtle px-1.5 py-0.5 rounded text-ink border border-paper-line font-mono">fxp_...</code> —
          gunakan sebagai <code className="bg-paper-subtle px-1.5 py-0.5 rounded text-ink border border-paper-line font-mono">Authorization: Bearer {'<key>'}</code> di semua integrasi eksternal Anda.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
        {loading ? (
          <p className="text-xs text-ink-secondary animate-pulse">Memeriksa status key...</p>
        ) : state?.hasKey ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-600" />
                <span className="text-xs font-semibold text-emerald-800">Key Aktif</span>
              </div>
              <span className="text-xs text-ink-muted font-mono">
                Dibuat: {state.createdAt ? new Date(state.createdAt).toLocaleDateString('id-ID') : '—'}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs bg-white rounded-lg px-3 py-2 border border-paper-line">
              <span className="text-ink font-semibold">{state.keyPrefix}...</span>
              <span className="text-ink-muted">{'*'.repeat(28)}</span>
            </div>
            {state.lastUsedAt && (
              <p className="text-xs text-ink-muted">
                Terakhir digunakan: {new Date(state.lastUsedAt).toLocaleString('id-ID')}
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-ink-secondary">Belum ada API key aktif. Klik tombol di bawah untuk generate.</p>
        )}
      </div>

      {rawKey && (
        <div className="p-4 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-cinema-accent" />
              <span className="text-xs font-semibold text-cinema-accent">Salin sekarang — tidak muncul lagi</span>
            </div>
            <button type="button" onClick={() => setShowKey(!showKey)} className="text-ink-secondary hover:text-ink transition-colors cursor-pointer">
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {showKey && (
            <div className="relative group">
              <div className="font-mono text-xs text-ink bg-white rounded-lg px-3 py-2.5 border border-paper-line break-all pr-10">
                {rawKey}
              </div>
              <button
                type="button"
                onClick={() => copy(rawKey, 'rawkey')}
                className="absolute top-2 right-2 p-1 rounded bg-paper-subtle hover:bg-paper text-ink border border-paper-line transition-colors cursor-pointer"
              >
                {copied === 'rawkey' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      )}

      {msg && (
        <div className={clsx(
          'flex items-center gap-2 text-xs px-3 py-2 rounded-lg border',
          msg.type === 'ok'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-700',
        )}>
          {msg.type === 'ok'
            ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          {msg.text}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={clsx('w-3.5 h-3.5', generating && 'animate-spin')} />
          {state?.hasKey ? 'Rotasi Key Baru' : 'Generate API Key'}
        </button>
        {state?.hasKey && (
          <button
            type="button"
            onClick={handleRevoke}
            disabled={revoking}
            className="flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors disabled:opacity-50 cursor-pointer"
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
        Unduh paket <strong className="text-ink">FlowStoryboard_Pro.zip</strong> dan unggah langsung ke menu Plugin ChatGPT untuk terhubung otomatis ke akun Fixprom Anda.
        {!isPro && <span className="ml-1 text-cinema-accent font-semibold">— Membutuhkan paket Creator Pro atau Studio Business aktif.</span>}
      </InfoBox>

      {/* Cara 1 — Upload Plugin ZIP */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs font-bold text-cinema-accent uppercase tracking-wider">
            Cara 1 — Upload Plugin ZIP (Disarankan)
          </p>
          <a
            href="/FlowStoryboard_Pro.zip"
            download="FlowStoryboard_Pro.zip"
            className="inline-flex items-center gap-2 text-xs font-semibold py-2 px-3.5 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Unduh FlowStoryboard_Pro.zip
          </a>
        </div>

        <div className="space-y-6">
          <Step n={1} title="Unduh paket plugin FlowStoryboard_Pro.zip">
            <p className="text-xs text-ink-secondary">
              Klik tombol unduh di atas untuk menyimpan paket plugin resmi Fixprom khusus ChatGPT.
            </p>
          </Step>

          <Step n={2} title='Buka chatgpt.com → menu "Plugin" → "Upload plugin"'>
            <p className="text-xs text-ink-secondary">
              Unggah file <code className="bg-paper-subtle px-1.5 py-0.5 rounded text-ink border border-paper-line font-mono">FlowStoryboard_Pro.zip</code> tanpa perlu mengekstraknya terlebih dahulu.
            </p>
          </Step>

          <Step n={3} title='Klik "Hubungkan / Connect" dan masukkan API Key fxp_...'>
            <p className="text-xs text-ink-secondary">
              Saat jendela koneksi Fixprom terbuka, masukkan <strong className="text-ink">API Key fxp_...</strong> yang telah Anda buat di tab <strong className="text-ink">API Key</strong>.
            </p>
          </Step>
        </div>
      </div>

      {/* Cara 2 — Koneksi Manual URL MCP */}
      <div className="border-t border-paper-line pt-6 space-y-6">
        <p className="text-xs font-bold text-ink uppercase tracking-wider">
          Cara 2 — Tambahkan Server MCP Manual (Alternatif jika Pakai API Key Bearer)
        </p>

        <Step n={1} title='Buka chatgpt.com → Plugin → "Tambahkan server MCP kustom"'>
          <div className="text-xs text-ink-secondary space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-[90px_1fr] gap-y-1.5 items-start">
              <span className="text-ink-muted">Nama</span>
              <span className="text-ink font-semibold">Fixprom - FlowStoryboard Pro</span>
              <span className="text-ink-muted">Koneksi</span>
              <span className="text-ink">URL server</span>
            </div>
          </div>
          <CodeBlock code={MCP_URL} id="chatgpt-url" label="URL Server MCP" />
        </Step>

        <Step n={2} title='Pilih Autentikasi: OAuth 2.1 atau Kunci API (Bearer fxp_...)'>
          <div className="text-xs text-ink-secondary space-y-2">
            <p>
              Pilih <strong className="text-cinema-accent">OAuth 2.1</strong> atau <strong className="text-ink">Kunci API (Bearer)</strong>, lalu gunakan API Key <code className="text-cinema-accent font-mono">fxp_...</code> yang sama dari tab <strong className="text-ink">API Key</strong>.
            </p>
          </div>
        </Step>

        <Step n={3} title='Mulai gunakan pilihan cepat 1 sesi & upload foto di chat'>
          <p className="text-xs text-ink-secondary">
            Ketik di ChatGPT:{' '}
            <em className="text-ink">"Buatkan iklan produk dengan upload foto produk dan model"</em>
            {' '}— ChatGPT akan memanggil <code className="bg-paper-subtle px-1 rounded text-cinema-accent border border-paper-line font-mono">start_product_ad</code> atau{' '}
            <code className="bg-paper-subtle px-1 rounded text-cinema-accent border border-paper-line font-mono">start_flowstoryboard</code> dan menampilkan semua pilihan cepat parameter sekaligus dalam 1 pesan (tanpa widget), sehingga Anda cukup balas 1 kali sambil melampirkan foto di chat.
          </p>

          <div className="mt-3 p-3 rounded-lg bg-paper border border-paper-line text-xs text-ink-secondary space-y-1">
            <p className="font-semibold text-ink">Solusi jika muncul "We couldn't confirm the connection":</p>
            <p>1. Buka <strong className="text-ink">Settings → Connected apps / Aplikasi Terhubung</strong> di ChatGPT.</p>
            <p>2. Hapus / cabut draft plugin <em>Fixprom</em> yang gagal sebelumnya, lalu upload ulang <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">FlowStoryboard_Pro.zip</code> atau sambungkan kembali via OAuth 2.1 / Bearer <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">fxp_...</code>.</p>
          </div>
        </Step>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <a
          href={`${MCP_URL}?health=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-cinema-accent hover:underline transition-colors"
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
        Claude Desktop mendukung dua cara: <strong className="text-ink">(A) UI Connectors</strong> — tambah URL langsung di Settings,
        atau <strong className="text-ink">(B) config file</strong> menggunakan <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">mcp-remote</code> sebagai bridge.
        Cara A lebih mudah; Cara B untuk pengguna advanced yang perlu header custom.
      </InfoBox>

      {/* Cara A */}
      <div>
        <p className="text-xs font-bold text-cinema-accent uppercase tracking-wider mb-4">Cara A — UI (Disarankan)</p>
        <div className="space-y-6">
          <Step n={1} title="Buka Claude Desktop → Settings">
            <div className="text-xs text-ink-secondary space-y-1">
              <p>· <strong className="text-ink">macOS:</strong> klik menu <strong>Claude</strong> di menu bar atas → <strong>Settings...</strong> (atau ⌘,)</p>
              <p>· <strong className="text-ink">Windows:</strong> klik ikon menu kiri atas → <strong>File → Settings</strong></p>
            </div>
          </Step>

          <Step n={2} title='Klik tab "Connectors" → "Add custom connector"'>
            <CodeBlock code={MCP_URL} id="claude-url-a" label="URL MCP Server Fixprom" />
          </Step>

          <Step n={3} title="Restart Claude Desktop">
            <p className="text-xs text-ink-secondary">
              Setelah restart, Fixprom tools akan muncul otomatis. Ketik di chat:{' '}
              <em className="text-ink">"Buatkan storyboard 9 panel untuk video horor viral"</em>
            </p>
          </Step>
        </div>
      </div>

      <div className="border-t border-paper-line pt-6">
        <p className="text-xs font-bold text-ink uppercase tracking-wider mb-4">Cara B — Config File (Advanced)</p>
        <div className="space-y-6">
          <Step n={1} title="Install Node.js v18+ jika belum ada">
            <CodeBlock code="node --version  # harus v18 atau lebih baru" id="claude-node" />
          </Step>

          <Step n={2} title="Buka file konfigurasi Claude Desktop">
            <div className="text-xs text-ink-secondary space-y-1">
              <p>· <strong className="text-ink">macOS:</strong> <code className="bg-paper-subtle px-1 rounded text-ink border border-paper-line font-mono">~/Library/Application Support/Claude/claude_desktop_config.json</code></p>
              <p>· <strong className="text-ink">Windows:</strong> <code className="bg-paper-subtle px-1 rounded text-ink border border-paper-line font-mono">%APPDATA%\Claude\claude_desktop_config.json</code></p>
            </div>
          </Step>

          <Step n={3} title="Tambahkan konfigurasi berikut (ganti API_KEY_ANDA)">
            <CodeBlock code={mcpRemoteBridge} id="claude-config-b" label="claude_desktop_config.json" />
            <InfoBox type="warn">
              Ganti <code className="bg-white px-1 rounded text-cinema-accent border border-paper-line font-mono">fxp_{'<API_KEY_ANDA>'}</code> dengan API key Fixprom Anda dari tab API Key.
            </InfoBox>
          </Step>

          <Step n={4} title="Simpan file → Restart Claude Desktop">
            <p className="text-xs text-ink-secondary">Claude akan mendeteksi 4 tools Fixprom secara otomatis.</p>
          </Step>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <a
          href="/FlowStoryboard_Pro-Claude.zip"
          download="FlowStoryboard_Pro-Claude.zip"
          className="inline-flex items-center gap-2 text-xs font-semibold py-2 px-3.5 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors"
        >
          <Download className="w-3.5 h-3.5" /> Unduh Paket Claude (FlowStoryboard_Pro-Claude.zip)
        </a>
        <a
          href={`${MCP_URL}?health=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-cinema-accent hover:underline transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Verifikasi endpoint MCP
        </a>
      </div>

      <InfoBox type="info">
        <strong className="text-ink">Claude Chat (Web):</strong> Buka{' '}
        <strong className="text-ink">claude.ai → Settings → Capabilities / Connectors</strong>, unggah{' '}
        <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">FlowStoryboard_Pro-Claude.zip</code>, lalu masuk dengan akun Fixprom atau{' '}
        <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">API Key (fxp_...)</code> saat diminta menghubungkan akun.
      </InfoBox>
    </div>
  );
}

// ─── Tab: Gemini (Web / Gem & Gemini CLI MCP) ────────────────────────────────
function GeminiTab() {
  const geminiMcpConfig = `{
  "mcpServers": {
    "fixprom": {
      "httpUrl": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer fxp_<API_KEY_ANDA>"
      }
    }
  }
}`;

  return (
    <div className="space-y-8">
      <InfoBox type="info">
        Gemini mendukung dua cara penggunaan Fixprom FlowStoryboard Pro: <strong className="text-ink">(A) Gemini Web / Gem + Gemini Bridge Runner</strong>{' '}
        (menggunakan instruksi pilihan cepat 1 sesi tanpa widget, ideal untuk upload foto produk &amp; model langsung di Gemini Chat) atau{' '}
        <strong className="text-ink">(B) Gemini CLI / MCP Client</strong> yang terhubung langsung ke <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">{MCP_URL}</code>.
      </InfoBox>

      {/* Cara A — Gemini Web / Gem + Bridge Runner */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-xs font-bold text-cinema-accent uppercase tracking-wider">
            Cara A — Gemini Web / Gemini Gem (Pilihan Cepat 1 Sesi)
          </p>
          <NavLink
            to="/gemini-runner"
            className="inline-flex items-center gap-2 text-xs font-semibold py-2 px-3.5 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Buka Gemini Bridge Runner
          </NavLink>
        </div>

        <div className="space-y-6">
          <Step n={1} title="Unduh atau salin SKILL.md dari Gemini Bridge Runner">
            <p className="text-xs text-ink-secondary">
              Buka halaman <strong className="text-ink">Gemini Bridge Runner</strong> lalu salin atau unduh{' '}
              <code className="bg-paper-subtle px-1 rounded text-ink border border-paper-line font-mono">SKILL.md</code>. Pasang sebagai instruksi{' '}
              <strong className="text-ink">Gemini Gem</strong> atau tempel di pesan pembuka chat Gemini Anda.
            </p>
          </Step>

          <Step n={2} title="Pilih semua parameter cepat sekaligus + unggah foto di chat Gemini">
            <p className="text-xs text-ink-secondary">
              Gemini akan menyajikan daftar pilihan cepat dalam <strong className="text-ink">1 pesan sesi</strong> (Jenis Proyek, Kategori, Model Gallery{' '}
              <code className="bg-paper-subtle px-1 rounded text-ink border border-paper-line font-mono">f_01..m_02</code> / upload foto model &amp; produk, Gaya Visual{' '}
              <code className="bg-paper-subtle px-1 rounded text-ink border border-paper-line font-mono">01–26</code>, Durasi, Rasio, Voiceover, dan CTA). Balas 1 kali sambil lampirkan foto produk/model di chat.
            </p>
          </Step>

          <Step n={3} title="Tempel JSON Payload ke Gemini Bridge Runner untuk otorisasi API Key">
            <p className="text-xs text-ink-secondary">
              Salin blok JSON Payload yang diberikan Gemini, tempel ke{' '}
              <NavLink to="/gemini-runner" className="text-cinema-accent font-semibold hover:underline">
                /gemini-runner
              </NavLink>{' '}
              beserta API Key <code className="bg-paper-subtle px-1 rounded text-cinema-accent border border-paper-line font-mono">fxp_...</code> Anda untuk menghasilkan{' '}
              <strong className="text-ink">KODE BLOK 1 (Image JSON)</strong> dan <strong className="text-ink">KODE BLOK 2 (Video + VO JSON)</strong>.
            </p>
          </Step>
        </div>
      </div>

      {/* Cara B — Gemini CLI / MCP HTTP */}
      <div className="border-t border-paper-line pt-6">
        <p className="text-xs font-bold text-ink uppercase tracking-wider mb-4">
          Cara B — Gemini CLI / Klien MCP HTTP Langsung
        </p>

        <div className="space-y-6">
          <Step n={1} title="Buka file konfigurasi MCP Gemini (~/.gemini/settings.json)">
            <CodeBlock code={geminiMcpConfig} id="gemini-mcp-cfg" label="~/.gemini/settings.json" />
            <InfoBox type="warn">
              Ganti <code className="bg-white px-1 rounded text-cinema-accent border border-paper-line font-mono">fxp_{'<API_KEY_ANDA>'}</code> dengan API Key Pro aktif Anda dari tab <strong className="text-ink">API Key</strong>.
            </InfoBox>
          </Step>

          <Step n={2} title="Mulai chat & panggil pilihan cepat 1 sesi">
            <p className="text-xs text-ink-secondary">
              Jalankan perintah di Gemini CLI:{' '}
              <em className="text-ink">"Gunakan Fixprom start_flowstoryboard dan tampilkan pilihan cepat parameter"</em> — seluruh opsi ditampilkan dalam 1 pesan tanpa widget HTML.
            </p>
          </Step>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <a
          href={`${MCP_URL}?health=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-cinema-accent hover:underline transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Verifikasi endpoint MCP
        </a>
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
        Dua endpoint tersedia: <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">/api/v1-tools</code> (REST sederhana) dan
        <code className="bg-white px-1 mx-1 rounded text-ink border border-paper-line font-mono">/api/mcp</code> (JSON-RPC MCP protocol).
        Gunakan <code className="bg-white px-1 rounded text-ink border border-paper-line font-mono">/api/v1-tools</code> untuk integrasi kode langsung.
        {!isPro && <span className="ml-1 text-cinema-accent font-semibold">— Butuh Fixprom Pro API key untuk generate tools.</span>}
      </InfoBox>

      <div>
        <p className="text-xs font-semibold text-ink mb-2">Endpoint Tersedia</p>
        <div className="space-y-2 text-xs">
          {[
            { endpoint: '/api/v1-tools?action=list_categories', method: 'GET', auth: 'Tidak perlu', desc: 'Daftar ' + activeCategoryCount + ' kategori konten viral realistis' },
            { endpoint: '/api/v1-tools?action=list_visual_styles', method: 'GET', auth: 'Tidak perlu', desc: '26 gaya visual sinematik resmi (01–26)' },
            { endpoint: '/api/v1-tools?action=list_time_travel_locations', method: 'GET', auth: 'Tidak perlu', desc: 'Katalog lokasi riset sejarah Nusantara, folklore & masa depan (Time Travel)' },
            { endpoint: '/api/v1-tools?action=generate_viral_ideas', method: 'POST', auth: 'fxp_ key', desc: 'Generate 1–5 konsep ide viral (1 Ide = 1 Kredit)' },
            { endpoint: '/api/v1-tools?action=generate_storyboard', method: 'POST', auth: 'fxp_ key', desc: 'Storyboard lengkap (3 Kredit JSON / 15 Kredit Foto Referensi+Model + Render Visual)' },
            { endpoint: '/api/v1-tools?action=render_storyboard_image', method: 'POST', auth: 'fxp_ key', desc: 'Render gambar visual grid storyboard beresolusi tinggi (15 Kredit)' },
            { endpoint: '/api/mcp', method: 'POST', auth: 'fxp_ key / OAuth 2.1', desc: 'MCP JSON-RPC v2.6 (16 tools FlowStoryboard-Pro lengkap)' },
          ].map((ep) => (
            <div key={ep.endpoint} className="flex items-start gap-3 p-3 rounded-lg bg-paper border border-paper-line">
              <span className={clsx(
                'shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded font-mono border',
                ep.method === 'GET' ? 'bg-white text-ink border-paper-line' : 'bg-cinema-accent/10 text-cinema-accent border-cinema-accent/25',
              )}>{ep.method}</span>
              <div className="min-w-0">
                <code className="text-ink font-semibold text-xs">{ep.endpoint}</code>
                <p className="text-ink-secondary mt-0.5">{ep.desc} · Auth: <span className="text-ink font-medium">{ep.auth}</span></p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CodeBlock code={curlFree} id="api-free" label="List kategori & gaya visual (tanpa auth)" />
      <CodeBlock code={curlIdeas} id="api-ideas" label="Generate 3 ide viral (POST, butuh fxp_ key)" />
      <CodeBlock code={curlStoryboard} id="api-storyboard" label="Generate storyboard 9 panel (POST, butuh fxp_ key)" />
      <CodeBlock code={curlMcpInit} id="api-mcp-init" label="Test MCP endpoint (JSON-RPC initialize)" />

      <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3 text-xs">
        <p className="font-semibold text-ink">Contoh response generate_viral_ideas</p>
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
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Header */}
      <div className="bg-white border border-paper-line rounded-xl p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-lg bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-cinema-accent" />
            </div>
            <h1 className="font-display text-xl font-bold text-ink">Developer Tools</h1>
            {isPro ? (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                PRO ACTIVE
              </span>
            ) : (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25">
                <Lock className="w-2.5 h-2.5 inline mr-0.5" />PRO Required
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-ink-secondary ml-11">
            {t(
              'Sambungkan Fixprom ke ChatGPT, Claude Chat/Desktop, Gemini, atau akses langsung via API.',
              'Connect Fixprom to ChatGPT, Claude Chat/Desktop, Gemini, or direct API access.',
            )}
          </p>
          <p className="text-xs text-ink-muted ml-11 mt-0.5">
            MCP endpoint: <span className="font-mono text-ink-secondary">{MCP_URL}</span>
          </p>
        </div>

        <NavLink
          to="/gemini-runner"
          className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Buka Gemini Bridge Runner (Unduh SKILL.md)
        </NavLink>
      </div>

      {/* Main Card with Tabs & Content */}
      <div className="bg-white border border-paper-line rounded-xl overflow-hidden">
        <div className="border-b border-paper-line px-4 sm:px-6 bg-paper/50">
          <div className="flex gap-1 overflow-x-auto scrollbar-none py-2">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer border',
                  activeTab === tab.id
                    ? 'bg-white text-ink border-paper-line font-semibold shadow-2xs'
                    : 'text-ink-secondary hover:text-ink hover:bg-white/60 border-transparent',
                )}
              >
                <span className={activeTab === tab.id ? 'text-cinema-accent' : 'text-ink-muted'}>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-8 max-w-3xl">
          {activeTab === 'apikey' && <ApiKeyTab isPro={isPro} />}
          {activeTab === 'chatgpt' && <ChatGptTab isPro={isPro} />}
          {activeTab === 'claude' && <ClaudeTab />}
          {activeTab === 'gemini' && <GeminiTab />}
          {activeTab === 'api' && <DirectApiTab isPro={isPro} />}
        </div>
      </div>
    </div>
  );
}
