import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Shield,
  Lock,
  Eye,
  Trash2,
  Mail,
  Globe2,
  ChevronDown,
  ChevronRight,
  FileText,
  Users,
  Database,
  AlertCircle,
} from 'lucide-react';

const LAST_UPDATED = '29 November 2026';
const EFFECTIVE_DATE = '1 Desember 2026';

interface Section {
  id: string;
  icon: React.ReactNode;
  title: string;
  content: React.ReactNode;
}

const SectionCard: React.FC<{ section: Section }> = ({ section }) => {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-2xl bg-[#111115] border border-white/8 overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/3 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
            {section.icon}
          </span>
          <h2 className="text-sm font-semibold text-white">{section.title}</h2>
        </div>
        {open ? (
          <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-5 text-xs text-zinc-300 leading-relaxed space-y-3 border-t border-white/5 pt-4">
          {section.content}
        </div>
      )}
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  const sections: Section[] = [
    {
      id: 'controller',
      icon: <Users className="w-4 h-4" />,
      title: '1. Pengelola Data (Data Controller)',
      content: (
        <>
          <p>
            Layanan <strong className="text-white">Fixprom</strong> ("kami", "Platform") dioperasikan oleh
            tim Fixprom yang berkedudukan di Serang, Banten, Indonesia.
          </p>
          <div className="p-3 rounded-xl bg-white/5 border border-white/8 space-y-1">
            <div className="flex items-center gap-2 text-zinc-200 font-medium">
              <Mail className="w-3.5 h-3.5 text-amber-400" />
              Kontak Data Controller
            </div>
            <p className="text-zinc-400">Email: <a href="mailto:support@fixprom.com" className="text-amber-400 hover:text-amber-300 underline">support@fixprom.com</a></p>
            <p className="text-zinc-400">Website: <a href="https://www.fixprom.com" className="text-amber-400 hover:text-amber-300 underline">https://www.fixprom.com</a></p>
          </div>
        </>
      ),
    },
    {
      id: 'data-collected',
      icon: <Database className="w-4 h-4" />,
      title: '2. Data yang Kami Kumpulkan',
      content: (
        <div className="space-y-3">
          <p>Kami hanya mengumpulkan data yang diperlukan untuk menyediakan layanan:</p>
          <div className="space-y-2">
            {[
              {
                cat: 'Data Akun (via Email/Password atau Google OAuth)',
                items: ['Alamat email', 'Nama tampilan (display name)', 'Foto profil (hanya dari Google OAuth, opsional)', 'Password (dienkripsi — kami tidak pernah menyimpan password dalam teks biasa)'],
              },
              {
                cat: 'Data Penggunaan Platform',
                items: ['Proyek & ide konten yang Anda buat', 'Prompt yang Anda generate', 'Riwayat kredit AI yang digunakan', 'Preferensi bahasa (Indonesia/English)'],
              },
              {
                cat: 'Data Teknis (Otomatis)',
                items: ['Device fingerprint (hash anonim — untuk mencegah penyalahgunaan trial)', 'Jenis browser & sistem operasi (tidak teridentifikasi secara personal)', 'Log error (anonim, untuk perbaikan layanan)'],
              },
              {
                cat: 'Data yang TIDAK Kami Kumpulkan',
                items: ['Nomor kartu kredit / data pembayaran (diproses langsung oleh gateway pembayaran pihak ketiga)', 'Lokasi GPS atau lokasi real-time', 'Kontak atau rubrik dari perangkat Anda'],
              },
            ].map((group) => (
              <div key={group.cat} className="p-3 rounded-xl bg-white/5 border border-white/8">
                <p className="font-semibold text-zinc-200 mb-1.5">{group.cat}</p>
                <ul className="space-y-1">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-zinc-400">
                      <span className="w-1 h-1 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'purpose',
      icon: <Eye className="w-4 h-4" />,
      title: '3. Tujuan Penggunaan Data',
      content: (
        <div className="space-y-2">
          {[
            ['Menyediakan layanan platform', 'Autentikasi akun, generate prompt AI, menyimpan proyek & ide Anda'],
            ['Mencegah penyalahgunaan', 'Device fingerprint (hash anonim) digunakan untuk membatasi klaim Free Trial ganda pada perangkat yang sama'],
            ['Meningkatkan layanan', 'Analitik penggunaan fitur secara agregat & anonim (tidak terhubung ke identitas Anda)'],
            ['Komunikasi layanan', 'Email konfirmasi akun, notifikasi perubahan layanan penting'],
            ['Kepatuhan hukum', 'Merespons permintaan hukum yang sah dari otoritas berwenang'],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/8">
              <ChevronRight className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-zinc-200">{title}</p>
                <p className="text-zinc-400 mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'google-oauth',
      icon: <Globe2 className="w-4 h-4" />,
      title: '4. Login dengan Google (OAuth 2.0)',
      content: (
        <div className="space-y-3">
          <p>
            Jika Anda memilih "Lanjutkan dengan Google", kami menerima informasi berikut dari akun Google Anda:
          </p>
          <ul className="space-y-1.5">
            {[
              'Nama lengkap (full name)',
              'Alamat email Google Anda',
              'Foto profil (URL publik)',
              'ID unik Google (sub) — tidak pernah kami share ke pihak ketiga',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2 text-zinc-400">
                <span className="w-1 h-1 rounded-full bg-amber-400 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-[11px]">
            <strong>Catatan:</strong> Kami menggunakan Google OAuth melalui Supabase Auth dengan PKCE flow. 
            Kami tidak pernah menyimpan token Google Anda secara permanen. 
            Anda dapat mencabut akses kapan saja di{' '}
            <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer" className="underline text-blue-300 hover:text-blue-200">
              Google Account Permissions
            </a>.
          </div>
        </div>
      ),
    },
    {
      id: 'storage',
      icon: <Lock className="w-4 h-4" />,
      title: '5. Penyimpanan & Keamanan Data',
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: 'Enkripsi at-rest', desc: 'Data tersimpan di Supabase (PostgreSQL) dengan enkripsi AES-256 di-rest dan TLS 1.3 dalam-transit.' },
              { title: 'Row Level Security', desc: 'Kebijakan RLS Supabase memastikan hanya Anda yang dapat membaca & menulis data milik Anda.' },
              { title: 'No Third-Party Sharing', desc: 'Kami tidak menjual, menyewakan, atau berbagi data pribadi Anda ke pengiklan atau pihak ketiga manapun.' },
              { title: 'Retensi Data', desc: 'Data akun aktif disimpan selama akun Anda aktif. Setelah penghapusan akun, data dihapus dalam 30 hari.' },
            ].map((item) => (
              <div key={item.title} className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/15">
                <p className="font-semibold text-emerald-300 text-[11px] mb-1">{item.title}</p>
                <p className="text-zinc-400 text-[11px] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'rights',
      icon: <Shield className="w-4 h-4" />,
      title: '6. Hak-Hak Anda (PDPA / GDPR)',
      content: (
        <div className="space-y-3">
          <p>Anda memiliki hak-hak berikut terkait data pribadi Anda:</p>
          <div className="space-y-2">
            {[
              { right: 'Akses', desc: 'Meminta salinan data pribadi yang kami simpan tentang Anda.' },
              { right: 'Koreksi', desc: 'Memperbarui nama tampilan, email, atau informasi profil kapan saja via halaman Settings.' },
              { right: 'Penghapusan', desc: 'Meminta penghapusan akun dan seluruh data Anda. Email ke support@fixprom.com dengan subjek "Delete Account".' },
              { right: 'Portabilitas', desc: 'Meminta ekspor data proyek & ide dalam format JSON.' },
              { right: 'Keberatan', desc: 'Menolak pemrosesan data untuk tujuan analitik — hubungi support untuk menonaktifkan.' },
            ].map((item) => (
              <div key={item.right} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/8">
                <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg shrink-0 mt-0.5">{item.right}</span>
                <p className="text-zinc-400 text-[11px] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <p className="text-zinc-500 text-[11px]">
            Untuk menggunakan hak-hak di atas, hubungi:{' '}
            <a href="mailto:support@fixprom.com" className="text-amber-400 hover:text-amber-300 underline">support@fixprom.com</a>
          </p>
        </div>
      ),
    },
    {
      id: 'cookies',
      icon: <FileText className="w-4 h-4" />,
      title: '7. Cookie & Penyimpanan Lokal',
      content: (
        <div className="space-y-3">
          <p>Fixprom menggunakan cookie dan localStorage untuk:</p>
          <div className="space-y-1.5">
            {[
              ['Session cookie (Supabase)', 'Menjaga sesi login Anda tetap aktif — wajib untuk fungsi autentikasi', 'Wajib'],
              ['Device fingerprint cookie', 'Hash anonim untuk membatasi klaim Free Trial ganda — tidak mengandung data pribadi', 'Keamanan'],
              ['Preferensi bahasa', 'Menyimpan pilihan bahasa (ID/EN) di localStorage', 'Fungsional'],
              ['Google Analytics (GTM)', 'Analitik penggunaan fitur secara agregat — anonim', 'Analitik'],
            ].map(([name, desc, type]) => (
              <div key={name} className="flex items-start gap-3 p-2.5 rounded-lg bg-white/5 border border-white/8 text-[11px]">
                <span className={`shrink-0 mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                  type === 'Wajib' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                  type === 'Keamanan' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                  type === 'Analitik' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                  'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                }`}>{type}</span>
                <div>
                  <p className="font-semibold text-zinc-200">{name}</p>
                  <p className="text-zinc-400 mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-zinc-500 text-[11px]">
            Anda dapat menghapus cookie kapan saja melalui pengaturan browser Anda, namun hal ini mungkin mempengaruhi fungsi login.
          </p>
        </div>
      ),
    },
    {
      id: 'third-party',
      icon: <AlertCircle className="w-4 h-4" />,
      title: '8. Layanan Pihak Ketiga',
      content: (
        <div className="space-y-2">
          {[
            { name: 'Supabase', purpose: 'Database, autentikasi, dan penyimpanan data', link: 'https://supabase.com/privacy' },
            { name: 'Google OAuth', purpose: 'Autentikasi login via akun Google', link: 'https://policies.google.com/privacy' },
            { name: 'Vercel', purpose: 'Hosting dan pengiriman konten web', link: 'https://vercel.com/legal/privacy-policy' },
            { name: 'Google Analytics (GTM)', purpose: 'Analitik penggunaan fitur secara anonim', link: 'https://policies.google.com/privacy' },
            { name: 'OpenAI / Anthropic / Google AI', purpose: 'API untuk generasi ide konten AI — input tidak disimpan oleh kami', link: '#' },
          ].map((svc) => (
            <div key={svc.name} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-white/8">
              <div>
                <p className="font-semibold text-zinc-200 text-[12px]">{svc.name}</p>
                <p className="text-zinc-400 text-[11px]">{svc.purpose}</p>
              </div>
              {svc.link !== '#' && (
                <a
                  href={svc.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-[10px] text-blue-400 hover:text-blue-300 underline"
                >
                  Privacy Policy
                </a>
              )}
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'changes',
      icon: <FileText className="w-4 h-4" />,
      title: '9. Perubahan Kebijakan',
      content: (
        <p>
          Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan material akan
          diumumkan melalui email terdaftar Anda atau notifikasi dalam aplikasi setidaknya 7 hari
          sebelum perubahan berlaku. Tanggal "Terakhir Diperbarui" di bagian atas halaman ini selalu
          mencerminkan versi terkini.
        </p>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#06060a]">
      {/* Header */}
      <div className="border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md px-4 py-4 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-xl overflow-hidden border border-amber-500/30">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">Fixprom</span>
          </NavLink>
          <div className="flex items-center gap-2">
            <NavLink to="/login" className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5">
              Masuk
            </NavLink>
            <NavLink to="/signup" className="text-xs text-black font-semibold bg-amber-400 hover:bg-amber-300 px-3 py-1.5 rounded-lg transition-colors">
              Daftar Gratis
            </NavLink>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 py-10 pb-20 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-3 pb-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
            <Shield className="w-3.5 h-3.5" />
            Kebijakan Privasi Resmi
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Kebijakan Privasi Fixprom
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Kami berkomitmen melindungi privasi Anda. Dokumen ini menjelaskan data apa yang kami
            kumpulkan, bagaimana kami menggunakannya, dan hak-hak Anda sebagai pengguna.
          </p>
          <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-500 pt-1">
            <span>Terakhir diperbarui: <strong className="text-zinc-300">{LAST_UPDATED}</strong></span>
            <span className="text-zinc-700">|</span>
            <span>Berlaku sejak: <strong className="text-zinc-300">{EFFECTIVE_DATE}</strong></span>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-3">
          {sections.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>

        {/* Contact CTA */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-[#111115] to-amber-500/5 border border-amber-500/20 text-center space-y-3">
          <h3 className="text-base font-bold text-white">Ada Pertanyaan tentang Privasi Anda?</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Tim kami siap membantu dan merespons setiap pertanyaan atau permintaan terkait privasi
            dalam waktu maksimal 48 jam.
          </p>
          <a
            href="mailto:support@fixprom.com?subject=Privacy%20Inquiry%20-%20Fixprom"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black text-sm font-semibold rounded-xl transition-colors"
          >
            <Mail className="w-4 h-4" />
            support@fixprom.com
          </a>
        </div>

        {/* Footer nav */}
        <div className="flex items-center justify-center gap-4 text-[11px] text-zinc-600 pt-4 border-t border-white/5">
          <NavLink to="/" className="hover:text-zinc-300 transition-colors">Beranda</NavLink>
          <span>·</span>
          <NavLink to="/help" className="hover:text-zinc-300 transition-colors">Bantuan</NavLink>
          <span>·</span>
          <NavLink to="/login" className="hover:text-zinc-300 transition-colors">Masuk</NavLink>
          <span>·</span>
          <span className="text-zinc-500">© 2026 Fixprom</span>
        </div>
      </div>
    </div>
  );
};
