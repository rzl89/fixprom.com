import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import {
  Shield,
  Lock,
  Eye,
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
    <div className="rounded-xl bg-white border border-paper-line overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#FAF8F4] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="p-2 rounded-lg bg-paper text-cinema-accent border border-paper-line shrink-0">
            {section.icon}
          </span>
          <h2 className="font-display text-sm sm:text-base font-bold text-ink">{section.title}</h2>
        </div>
        {open ? (
          <ChevronDown className="w-4 h-4 text-ink-secondary shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-ink-secondary shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-5 text-xs sm:text-sm text-ink-secondary leading-relaxed space-y-3 border-t border-[#E5DFD3] pt-4">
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
            Layanan <strong className="text-ink">Fixprom</strong> (&ldquo;kami&rdquo;, &ldquo;Platform&rdquo;) dioperasikan oleh
            tim Fixprom yang berkedudukan di Serang, Banten, Indonesia.
          </p>
          <div className="p-3.5 rounded-lg bg-paper border border-[#E5DFD3] space-y-1 text-xs">
            <div className="flex items-center gap-2 text-ink font-semibold">
              <Mail className="w-3.5 h-3.5 text-cinema-accent" />
              Kontak Data Controller
            </div>
            <p>
              Email:{' '}
              <a href="mailto:support@fixprom.com" className="text-cinema-accent hover:text-[#96490D] underline font-medium">
                support@fixprom.com
              </a>
            </p>
            <p>
              Website:{' '}
              <a href="https://www.fixprom.com" className="text-cinema-accent hover:text-[#96490D] underline font-medium">
                https://www.fixprom.com
              </a>
            </p>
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
          <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3]">
            {[
              {
                cat: 'Data Akun (via Email/Password atau Google OAuth)',
                items: [
                  'Alamat email',
                  'Nama tampilan (display name)',
                  'Foto profil (hanya dari Google OAuth, opsional)',
                  'Password (dienkripsi — kami tidak pernah menyimpan password dalam teks biasa)',
                ],
              },
              {
                cat: 'Data Penggunaan Platform',
                items: [
                  'Proyek & ide konten yang Anda buat',
                  'Prompt yang Anda generate',
                  'Riwayat kredit AI yang digunakan',
                  'Preferensi bahasa (Indonesia/English)',
                ],
              },
              {
                cat: 'Data Teknis (Otomatis)',
                items: [
                  'Device fingerprint (hash anonim — untuk mencegah penyalahgunaan trial)',
                  'Jenis browser & sistem operasi (tidak teridentifikasi secara personal)',
                  'Log error (anonim, untuk perbaikan layanan)',
                ],
              },
              {
                cat: 'Data yang TIDAK Kami Kumpulkan',
                items: [
                  'Nomor kartu kredit / data pembayaran (diproses langsung oleh gateway pembayaran pihak ketiga)',
                  'Lokasi GPS atau lokasi real-time',
                  'Kontak atau buku alamat dari perangkat Anda',
                ],
              },
            ].map((group) => (
              <div key={group.cat} className="py-3">
                <p className="font-semibold text-ink text-xs mb-1.5">{group.cat}</p>
                <ul className="space-y-1 text-xs">
                  {group.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-ink-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-cinema-accent mt-1.5 shrink-0" />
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
        <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-xs">
          {[
            ['Menyediakan layanan platform', 'Autentikasi akun, generate prompt AI, menyimpan proyek & ide Anda'],
            ['Mencegah penyalahgunaan', 'Device fingerprint (hash anonim) digunakan untuk membatasi klaim Free Trial ganda pada perangkat yang sama'],
            ['Meningkatkan layanan', 'Analitik penggunaan fitur secara agregat & anonim (tidak terhubung ke identitas Anda)'],
            ['Komunikasi layanan', 'Email konfirmasi akun, notifikasi perubahan layanan penting'],
            ['Kepatuhan hukum', 'Merespons permintaan hukum yang sah dari otoritas berwenang'],
          ].map(([title, desc]) => (
            <div key={title} className="py-2.5 flex items-start gap-2.5">
              <ChevronRight className="w-3.5 h-3.5 text-cinema-accent mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-ink">{title}</p>
                <p className="text-ink-secondary mt-0.5">{desc}</p>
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
        <div className="space-y-3 text-xs">
          <p>
            Jika Anda memilih &ldquo;Lanjutkan dengan Google&rdquo;, kami menerima informasi berikut dari akun Google Anda:
          </p>
          <ul className="space-y-1.5">
            {[
              'Nama lengkap (full name)',
              'Alamat email Google Anda',
              'Foto profil (URL publik)',
              'ID unik Google (sub) — tidak pernah kami bagikan ke pihak ketiga',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2 text-ink-secondary">
                <span className="w-1.5 h-1.5 rounded-full bg-cinema-accent shrink-0" />
                {item}
              </li>
            ))}
          </ul>
          <div className="p-3.5 rounded-lg bg-paper border border-paper-line text-ink-secondary">
            <strong className="text-ink">Catatan:</strong> Kami menggunakan Google OAuth melalui Supabase Auth dengan PKCE flow.
            Kami tidak pernah menyimpan token Google Anda secara permanen. Anda dapat mencabut akses kapan saja di{' '}
            <a
              href="https://myaccount.google.com/permissions"
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-cinema-accent hover:text-[#96490D] font-medium"
            >
              Google Account Permissions
            </a>
            .
          </div>
        </div>
      ),
    },
    {
      id: 'storage',
      icon: <Lock className="w-4 h-4" />,
      title: '5. Penyimpanan & Keamanan Data',
      content: (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            { title: 'Enkripsi at-rest', desc: 'Data tersimpan di Supabase (PostgreSQL) dengan enkripsi AES-256 di-rest dan TLS 1.3 dalam-transit.' },
            { title: 'Row Level Security', desc: 'Kebijakan RLS Supabase memastikan hanya Anda yang dapat membaca & menulis data milik Anda.' },
            { title: 'No Third-Party Sharing', desc: 'Kami tidak menjual, menyewakan, atau berbagi data pribadi Anda ke pengiklan atau pihak ketiga manapun.' },
            { title: 'Retensi Data', desc: 'Data akun aktif disimpan selama akun Anda aktif. Setelah penghapusan akun, data dihapus dalam 30 hari.' },
          ].map((item) => (
            <div key={item.title} className="p-3.5 rounded-lg bg-[#EBF5F0] border border-[#C6E4D4]">
              <p className="font-semibold text-[#1F6F4A] mb-1">{item.title}</p>
              <p className="text-ink-secondary leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'rights',
      icon: <Shield className="w-4 h-4" />,
      title: '6. Hak-Hak Anda (UU PDP / GDPR)',
      content: (
        <div className="space-y-3 text-xs">
          <p>Anda memiliki hak-hak berikut terkait data pribadi Anda:</p>
          <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3]">
            {[
              { right: 'Akses', desc: 'Meminta salinan data pribadi yang kami simpan tentang Anda.' },
              { right: 'Koreksi', desc: 'Memperbarui nama tampilan, email, atau informasi profil kapan saja via halaman Settings.' },
              { right: 'Penghapusan', desc: 'Meminta penghapusan akun dan seluruh data Anda melalui email ke support@fixprom.com dengan subjek "Delete Account".' },
              { right: 'Portabilitas', desc: 'Meminta ekspor data proyek & ide dalam format JSON.' },
              { right: 'Keberatan', desc: 'Menolak pemrosesan data untuk tujuan analitik — hubungi support untuk menonaktifkan.' },
            ].map((item) => (
              <div key={item.right} className="py-2.5 flex items-start gap-3">
                <span className="font-mono font-semibold text-cinema-accent shrink-0 w-24">{item.right}</span>
                <p className="text-ink-secondary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <p>
            Untuk menggunakan hak-hak di atas, hubungi:{' '}
            <a href="mailto:support@fixprom.com" className="text-cinema-accent hover:text-[#96490D] underline font-medium">
              support@fixprom.com
            </a>
          </p>
        </div>
      ),
    },
    {
      id: 'cookies',
      icon: <FileText className="w-4 h-4" />,
      title: '7. Cookie & Penyimpanan Lokal',
      content: (
        <div className="space-y-3 text-xs">
          <p>Fixprom menggunakan cookie dan localStorage untuk:</p>
          <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3]">
            {[
              ['Session cookie (Supabase)', 'Menjaga sesi login Anda tetap aktif — wajib untuk fungsi autentikasi', 'Wajib'],
              ['Device fingerprint cookie', 'Hash anonim untuk membatasi klaim Free Trial ganda — tidak mengandung data pribadi', 'Keamanan'],
              ['Preferensi bahasa', 'Menyimpan pilihan bahasa (ID/EN) di localStorage', 'Fungsional'],
              ['Google Tag Manager', 'Pengukuran kunjungan halaman publik hanya setelah izin analitik. Pelacakan iklan tetap nonaktif.', 'Opsional'],
            ].map(([name, desc, type]) => (
              <div key={name} className="py-2.5 flex items-start gap-3">
                <span className="shrink-0 mt-0.5 px-2 py-0.5 rounded bg-paper text-ink font-mono font-semibold border border-paper-line">
                  {type}
                </span>
                <div>
                  <p className="font-semibold text-ink">{name}</p>
                  <p className="text-ink-secondary mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => window.dispatchEvent(new Event('fixprom:analytics-settings'))}
            className="rounded-lg border border-paper-line px-3 py-2 font-semibold hover:bg-paper-subtle">
            Ubah pilihan analitik
          </button>
        </div>
      ),
    },
    {
      id: 'third-party',
      icon: <AlertCircle className="w-4 h-4" />,
      title: '8. Layanan Pihak Ketiga',
      content: (
        <div className="divide-y divide-[#E5DFD3] border-y border-[#E5DFD3] text-xs">
          {[
            { name: 'Supabase', purpose: 'Database, autentikasi, dan penyimpanan data', link: 'https://supabase.com/privacy' },
            { name: 'Google OAuth', purpose: 'Autentikasi login via akun Google', link: 'https://policies.google.com/privacy' },
            { name: 'Vercel', purpose: 'Hosting dan pengiriman konten web', link: 'https://vercel.com/legal/privacy-policy' },
            { name: 'Google Analytics (GTM)', purpose: 'Pengukuran kunjungan situs publik dengan izin pengguna', link: 'https://policies.google.com/privacy' },
            { name: 'OpenAI / Anthropic / Google AI', purpose: 'API untuk generasi ide konten AI — input tidak disimpan oleh pihak ketiga untuk pelatihan', link: '#' },
          ].map((svc) => (
            <div key={svc.name} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{svc.name}</p>
                <p className="text-ink-secondary">{svc.purpose}</p>
              </div>
              {svc.link !== '#' && (
                <a
                  href={svc.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-xs text-cinema-accent hover:text-[#96490D] underline font-medium"
                >
                  Kebijakan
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
        <p className="text-xs">
          Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Perubahan material akan
          diumumkan melalui email terdaftar Anda atau notifikasi dalam aplikasi setidaknya 7 hari
          sebelum perubahan berlaku.
        </p>
      ),
    },
  ];

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink">
      {/* Header */}
      <header className="border-b border-paper-line bg-paper/92 backdrop-blur-md px-4 sm:px-6 py-3.5 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <FixpromLogo className="w-8 h-8" />
            <span className="font-display text-base font-bold text-ink">Fixprom</span>
          </NavLink>
          <div className="flex items-center gap-2">
            <NavLink
              to="/login"
              className="text-xs font-medium text-ink-secondary hover:text-ink transition-colors px-3 py-1.5 rounded-lg"
            >
              Masuk
            </NavLink>
            <NavLink
              to="/signup"
              className="text-xs text-paper font-medium bg-ink hover:bg-[#292724] px-3.5 py-1.5 rounded-lg transition-colors"
            >
              Daftar Gratis
            </NavLink>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-6">
        <div className="space-y-2.5 pb-4 border-b border-paper-line">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Kebijakan Privasi Fixprom
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Dokumen ini menjelaskan data apa yang kami kumpulkan, bagaimana kami melindunginya, dan hak-hak Anda sebagai pengguna.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary pt-1">
            <span>
              Terakhir diperbarui: <strong className="text-ink">{LAST_UPDATED}</strong>
            </span>
            <span>·</span>
            <span>
              Berlaku sejak: <strong className="text-ink">{EFFECTIVE_DATE}</strong>
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {sections.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>

        <div className="p-6 rounded-xl bg-[#EFECE4] border border-paper-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-ink">
              Ada Pertanyaan tentang Privasi Anda?
            </h3>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Tim kami merespons setiap permintaan terkait privasi maksimal dalam 48 jam.
            </p>
          </div>
          <a
            href="mailto:support@fixprom.com?subject=Privacy%20Inquiry%20-%20Fixprom"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-ink hover:bg-[#292724] text-paper text-xs font-medium rounded-lg transition-colors shrink-0"
          >
            <Mail className="w-3.5 h-3.5" />
            support@fixprom.com
          </a>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs text-ink-secondary pt-4 border-t border-paper-line">
          <NavLink to="/" className="hover:text-ink transition-colors">
            Beranda
          </NavLink>
          <span>·</span>
          <NavLink to="/help" className="hover:text-ink transition-colors">
            Bantuan
          </NavLink>
          <span>·</span>
          <NavLink to="/login" className="hover:text-ink transition-colors">
            Masuk
          </NavLink>
          <span>·</span>
          <span>© 2026 Fixprom</span>
        </div>
      </main>
    </div>
  );
};
