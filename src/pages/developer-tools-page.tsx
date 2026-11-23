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
  ChevronRight,
  Code2,
  Cpu,
  Plug,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { NavLink } from 'react-router-dom';
import clsx from 'clsx';

// ─── Tipe ────────────────────────────────────────────────────────────────────
interface ApiKeyState {
  hasKey: boolean;
  keyPrefix: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  isPro: boolean;
}

type TabId = 'apikey' | 'chatgpt' | 'claude' | 'cursor' | 'api';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'apikey', label: 'API Key', icon: <Key className="w-4 h-4" /> },
  { id: 'chatgpt', label: 'ChatGPT Actions', icon: <Cpu className="w-4 h-4" /> },
  { id: 'claude', label: 'Claude Desktop', icon: <Terminal className="w-4 h-4" /> },
  { id: 'cursor', label: 'Cursor / Windsurf', icon: <Code2 className="w-4 h-4" /> },
  { id: 'api', label: 'Direct API', icon: <Plug className="w-4 h-4" /> },
];

// ─── Helper: copy to clipboard ───────────────────────────────────────────────
function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };
  return { copied, copy };
}

// ─── Code block dengan tombol copy ───────────────────────────────────────────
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
          {copied === id ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Step list ────────────────────────────────────────────────────────────────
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
      const token = session?.access_token;
      if (!token) return;
      const res = await fetch('/api/manage-apikey?action=get', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setState(json);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchKeyState(); }, [fetchKeyState]);

  const handleGenerate = async () => {
    setGenerating(true);
    setMsg(null);
    setRawKey(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const res = await fetch('/api/manage-apikey?action=generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (json.success) {
        setRawKey(json.rawKey);
        setShowKey(true);
        setMsg({ type: 'ok', text: 'Key baru berhasil dibuat. Salin sekarang — tidak bisa dilihat lagi.' });
        fetchKeyState();
      } else {
        setMsg({ type: 'err', text: json.message || 'Gagal generate key.' });
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async () => {
    if (!confirm('Cabut API key aktif? Semua integrasi yang menggunakannya akan berhenti.')) return;
    setRevoking(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      await fetch('/api/manage-apikey?action=revoke', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      setRawKey(null);
      setMsg({ type: 'ok', text: 'API key berhasil dicabut.' });
      fetchKeyState();
    } finally {
      setRevoking(false);
    }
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
            Generate API key, sambungkan Fixprom ke ChatGPT, Claude, Cursor, dan API langsung. Tersedia di paket Pro.
          </p>
        </div>
        <NavLink
          to="/pricing"
          className="flex items-center gap-2 text-sm font-semibold px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black transition-colors shadow-lg shadow-amber-500/20"
        >
          Upgrade ke Pro <ChevronRight className="w-4 h-4" />
        </NavLink>
        <p className="text-xs text-zinc-500">Rp 59.000/bulan · 350 Kredit · API Access</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-zinc-100 mb-1">API Key Anda</h3>
        <p className="text-xs text-zinc-400">
          Gunakan key ini sebagai <code className="bg-zinc-800 px-1 rounded text-zinc-200">Authorization: Bearer {'<key>'}</code> di semua integrasi Fixprom.
          Key disimpan sebagai hash — Fixprom tidak menyimpan raw key.
        </p>
      </div>

      {/* Status key */}
      <div className="p-4 rounded-xl bg-zinc-900 border border-white/8 space-y-3">
        {loading ? (
          <p className="text-xs text-zinc-400 animate-pulse">Mengambil status key...</p>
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
          </>
        ) : (
          <p className="text-xs text-zinc-400">Belum ada API key. Generate key pertama Anda.</p>
        )}
      </div>

      {/* Raw key (hanya muncul sesaat setelah generate) */}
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

      {/* Pesan status */}
      {msg && (
        <div className={clsx(
          'flex items-center gap-2 text-xs px-3 py-2 rounded-lg border',
          msg.type === 'ok'
            ? 'bg-emerald-950/30 border-emerald-500/20 text-emerald-300'
            : 'bg-red-950/30 border-red-500/20 text-red-300'
        )}>
          {msg.type === 'ok' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          {msg.text}
        </div>
      )}

      {/* Tombol aksi */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black transition-colors disabled:opacity-50"
        >
          <RefreshCw className={clsx('w-3.5 h-3.5', generating && 'animate-spin')} />
          {state?.hasKey ? 'Rotasi Key' : 'Generate Key'}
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

// ─── Tab: ChatGPT Actions ─────────────────────────────────────────────────────
function ChatGptTab({ isPro }: { isPro: boolean }) {
  const specUrl = 'https://fixprom.com/fixprom-openapi.json';
  return (
    <div className="space-y-8">
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/8 text-xs text-zinc-400 leading-relaxed">
        Hubungkan Fixprom ke ChatGPT sebagai <strong className="text-zinc-200">Custom GPT Action</strong>.
        ChatGPT bisa langsung memanggil <code className="bg-zinc-800 px-1 rounded text-zinc-200">generate_viral_ideas</code> dan <code className="bg-zinc-800 px-1 rounded text-zinc-200">generate_storyboard</code> dari dalam chat.
        {!isPro && (
          <span className="ml-1 text-amber-400 font-medium">— Fitur penuh memerlukan API Key Pro.</span>
        )}
      </div>

      <div className="space-y-6">
        <Step n={1} title='Buka ChatGPT → "My GPTs" → "Create a GPT"'>
          <p className="text-xs text-zinc-400">Atau edit GPT yang sudah ada. Klik tab <strong className="text-zinc-200">Configure</strong>, scroll ke bawah ke bagian <strong className="text-zinc-200">Actions</strong>.</p>
        </Step>

        <Step n={2} title='Klik "Add actions" → masukkan URL OpenAPI spec'>
          <CodeBlock code={specUrl} id="chatgpt-spec" label="URL Schema" />
          <p className="text-xs text-zinc-400">ChatGPT akan auto-import 4 tools: list_categories, list_visual_styles, generate_viral_ideas, generate_storyboard.</p>
        </Step>

        <Step n={3} title='Set Authentication (jika pakai API Key)'>
          <div className="text-xs text-zinc-400 space-y-1.5">
            <p>• Auth Type: <strong className="text-zinc-200">API Key</strong></p>
            <p>• Auth Header: <code className="bg-zinc-800 px-1 rounded text-zinc-200">Authorization</code></p>
            <p>• Value: <code className="bg-zinc-800 px-1 rounded text-zinc-200">Bearer {'<API Key Anda>'}</code></p>
          </div>
        </Step>

        <Step n={4} title='Simpan GPT dan mulai gunakan'>
          <p className="text-xs text-zinc-400">Ketik di ChatGPT: <em className="text-zinc-200">"Buatkan 3 ide konten viral tentang kehidupan kantor"</em> — ChatGPT akan memanggil Fixprom API secara otomatis.</p>
        </Step>
      </div>

      <a
        href={specUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-xs text-amber-400 hover:text-amber-300 transition-colors"
      >
        <ExternalLink className="w-3.5 h-3.5" /> Lihat OpenAPI Spec
      </a>
    </div>
  );
}

// ─── Tab: Claude Desktop ──────────────────────────────────────────────────────
function ClaudeTab({ isPro }: { isPro: boolean }) {
  const mcpConfig = `{
  "mcpServers": {
    "fixprom": {
      "command": "node",
      "args": ["/absolute/path/to/fixprom/mcp-server/index.mjs"],
      "env": {
        "FIXPROM_API_KEY": "<API Key Anda>",
        "OPENAI_API_KEY": "<OpenAI Key Anda>"
      }
    }
  }
}`;

  return (
    <div className="space-y-8">
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/8 text-xs text-zinc-400 leading-relaxed">
        Sambungkan Fixprom ke <strong className="text-zinc-200">Claude Desktop</strong> via MCP (Model Context Protocol).
        Claude bisa generate ide dan storyboard langsung dari chat tanpa buka browser.
        {!isPro && <span className="ml-1 text-amber-400 font-medium">— API Key Pro diperlukan.</span>}
      </div>

      <div className="space-y-6">
        <Step n={1} title="Install Node.js (v18+) dan clone/download MCP server Fixprom">
          <CodeBlock code="git clone https://github.com/rzl89/contentfinder.git fixprom" id="claude-git" />
          <CodeBlock code="cd fixprom/mcp-server && npm install" id="claude-npm" />
        </Step>

        <Step n={2} title='Buka file konfigurasi Claude Desktop'>
          <div className="text-xs text-zinc-400 space-y-1">
            <p>• <strong className="text-zinc-200">macOS:</strong> <code className="bg-zinc-800 px-1 rounded">~/Library/Application Support/Claude/claude_desktop_config.json</code></p>
            <p>• <strong className="text-zinc-200">Windows:</strong> <code className="bg-zinc-800 px-1 rounded">%APPDATA%\Claude\claude_desktop_config.json</code></p>
          </div>
        </Step>

        <Step n={3} title="Tambahkan konfigurasi MCP Fixprom">
          <CodeBlock code={mcpConfig} id="claude-config" label="claude_desktop_config.json" />
          <p className="text-xs text-zinc-400">Ganti <code className="bg-zinc-800 px-1 rounded text-zinc-200">/absolute/path/to/fixprom</code> dengan path folder hasil clone di langkah 1.</p>
        </Step>

        <Step n={4} title="Restart Claude Desktop">
          <p className="text-xs text-zinc-400">Setelah restart, Claude akan mendeteksi 4 tools Fixprom. Coba ketik: <em className="text-zinc-200">"Gunakan Fixprom untuk buatkan storyboard 9 panel horor"</em>.</p>
        </Step>
      </div>
    </div>
  );
}

// ─── Tab: Cursor / Windsurf ───────────────────────────────────────────────────
function CursorTab() {
  const mcpJson = `{
  "mcpServers": {
    "fixprom": {
      "command": "node",
      "args": ["./mcp-server/index.mjs"],
      "env": {
        "FIXPROM_API_KEY": "<API Key Anda>",
        "OPENAI_API_KEY": "<OpenAI Key Anda>"
      }
    }
  }
}`;

  return (
    <div className="space-y-8">
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/8 text-xs text-zinc-400 leading-relaxed">
        Tambahkan Fixprom sebagai <strong className="text-zinc-200">MCP Tool</strong> di <strong className="text-zinc-200">Cursor</strong> atau <strong className="text-zinc-200">Windsurf</strong>.
        AI coding assistant Anda bisa generate konten kreatif langsung dari dalam IDE.
      </div>

      <div className="space-y-6">
        <Step n={1} title="Clone MCP server ke folder project">
          <CodeBlock code="# Di root project Anda
git clone https://github.com/rzl89/contentfinder.git .fixprom-mcp
cd .fixprom-mcp/mcp-server && npm install && cd ../.." id="cursor-clone" />
        </Step>

        <Step n={2} title='Cursor: Buka Settings → Features → MCP Servers → "Add Server"'>
          <CodeBlock code={mcpJson} id="cursor-mcp" label=".cursor/mcp.json atau input di Settings UI" />
        </Step>

        <Step n={3} title="Windsurf: Edit ~/.codeium/windsurf/mcp_config.json">
          <CodeBlock code={mcpJson} id="windsurf-mcp" label="~/.codeium/windsurf/mcp_config.json" />
        </Step>

        <Step n={4} title="Restart IDE dan test">
          <p className="text-xs text-zinc-400">Di Cursor Chat / Windsurf Cascade, ketik: <em className="text-zinc-200">"@fixprom buatkan 3 ide konten untuk niche tech review"</em>.</p>
        </Step>
      </div>
    </div>
  );
}

// ─── Tab: Direct API ──────────────────────────────────────────────────────────
function DirectApiTab({ isPro }: { isPro: boolean }) {
  const baseUrl = 'https://fixprom.com/api/v1-tools';

  const curlIdeas = `curl -X POST "${baseUrl}?action=generate_viral_ideas" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer <API_KEY>" \\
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
  -H "Authorization: Bearer <API_KEY>" \\
  -d '{
    "ideaTitle": "Deadline 5 Menit Sebelum Jam 12",
    "premise": "Freelancer panik saat klien minta revisi mendadak.",
    "visualStyleId": "relatable-animation",
    "panelCount": 9,
    "dialogueLanguage": "Bahasa Indonesia santai"
  }'`;

  const curlCategories = `curl "${baseUrl}?action=list_categories"
curl "${baseUrl}?action=list_visual_styles"`;

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-white/8 text-xs text-zinc-400 leading-relaxed">
        Panggil Fixprom API langsung dari kode Anda. Base URL:{' '}
        <code className="bg-zinc-800 px-1 rounded text-zinc-200">{baseUrl}</code>
        {!isPro && <span className="ml-1 text-amber-400 font-medium">— API Key diperlukan untuk generate tools.</span>}
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold text-zinc-200 mb-2">Endpoint Tersedia</p>
          <div className="grid grid-cols-1 gap-2 text-xs">
            {[
              { action: 'list_categories', method: 'GET', auth: 'Tidak perlu', desc: 'Daftar 15+ kategori konten' },
              { action: 'list_visual_styles', method: 'GET', auth: 'Tidak perlu', desc: '14 gaya visual sinematik' },
              { action: 'generate_viral_ideas', method: 'POST', auth: 'API Key', desc: 'Generate 1–5 konsep ide viral' },
              { action: 'generate_storyboard', method: 'POST', auth: 'API Key', desc: 'Generate storyboard 4–15 panel' },
            ].map((ep) => (
              <div key={ep.action} className="flex items-start gap-3 p-3 rounded-lg bg-zinc-900 border border-white/5">
                <span className={clsx(
                  'shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded font-mono',
                  ep.method === 'GET' ? 'bg-blue-500/15 text-blue-400' : 'bg-amber-500/15 text-amber-400'
                )}>{ep.method}</span>
                <div className="min-w-0">
                  <code className="text-zinc-200">{ep.action}</code>
                  <p className="text-zinc-500 mt-0.5">{ep.desc} · Auth: {ep.auth}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <CodeBlock code={curlCategories} id="api-cat" label="Ambil kategori & gaya visual (tanpa auth)" />
        <CodeBlock code={curlIdeas} id="api-ideas" label="Generate 3 ide viral (POST, butuh API Key)" />
        <CodeBlock code={curlStoryboard} id="api-storyboard" label="Generate storyboard 9 panel (POST, butuh API Key)" />

        <div className="p-4 rounded-xl bg-zinc-900 border border-white/8 text-xs text-zinc-400 space-y-2">
          <p className="font-semibold text-zinc-200">Response generate_viral_ideas</p>
          <CodeBlock code={`{
  "success": true,
  "ideas": [
    {
      "id": "idea-1",
      "title": "...",
      "hook": "...",
      "premise": "...",
      "visualStyleRecommendation": "...",
      "emotionalPayoff": "...",
      "callToAction": "..."
    }
  ],
  "meta": { "topic": "...", "category": "...", "count": 3, "tier": "pro" }
}`} id="api-response" />
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export function DeveloperToolsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('apikey');
  const { subscription } = useSubscriptionStore();
  const { t } = useLanguageStore();

  const isPro = subscription.tier === 'pro' &&
    (!subscription.expiresAt || new Date(subscription.expiresAt) > new Date());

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
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">PRO</span>
          ) : (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20">
              <Lock className="w-2.5 h-2.5 inline mr-0.5" />PRO Required
            </span>
          )}
        </div>
        <p className="text-xs text-zinc-400 ml-11">
          {t(
            'Sambungkan Fixprom ke ChatGPT, Claude Desktop, Cursor, atau panggil langsung via API.',
            'Connect Fixprom to ChatGPT, Claude Desktop, Cursor, or call directly via API.'
          )}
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
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/4'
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
        {activeTab === 'claude' && <ClaudeTab isPro={isPro} />}
        {activeTab === 'cursor' && <CursorTab />}
        {activeTab === 'api' && <DirectApiTab isPro={isPro} />}
      </div>
    </div>
  );
}
