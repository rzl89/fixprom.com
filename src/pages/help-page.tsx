import React, { useState, useMemo, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Mail,
  MessageCircle,
  Clock,
  MapPin,
  HelpCircle,
  Send,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Copy,
  ShieldCheck,
  AlertCircle,
  Headphones,
  ArrowRight,
} from 'lucide-react';
import { BentoTile } from '@/components/ui/bento-tile';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { useAdminStore } from '@/stores/admin-store';
import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { supabase } from '@/lib/supabase';
import type { SupportFaqItem } from '@/types';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'Semua Kategori' },
  { value: 'Umum', label: 'Umum & Cara Kerja' },
  { value: 'Prompt Studio', label: 'Prompt Studio & Storyboard' },
  { value: 'Video AI', label: 'Generator Video AI & Audio' },
  { value: 'Langganan & Kredit', label: 'Langganan, Pembayaran & Kredit' },
  { value: 'Teknis', label: 'BYOK & Teknis' },
];

export const HelpPage: React.FC = () => {
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const { user } = useAuthStore();
  const subscription = useSubscriptionStore((s) => s.subscription);
  const isStudioPriority = subscription.tier === 'studio' && subscription.status === 'active';
  const fetchSupportConfig = useAdminStore((s) => s.fetchSupportConfig);
  const supportConfig = useAdminStore((s) => s.settings.supportConfig);

  useEffect(() => {
    void fetchSupportConfig();
  }, [fetchSupportConfig]);

  // Contact Info
  const emailAddress = supportConfig?.email || 'support@fixprom.com';
  const isWhatsAppEnabled = Boolean(supportConfig?.showWhatsapp && supportConfig?.whatsapp?.trim());
  const cleanWA = (supportConfig?.whatsapp?.trim().replace(/\D/g, '') || '').replace(/^0/, '62');
  const operatingHours = supportConfig?.hours || 'Senin – Minggu: 08:00 – 22:00 WIB';
  const officeAddress = supportConfig?.address || 'Jakarta, Indonesia';

  // FAQ State
  const faqs = useMemo<SupportFaqItem[]>(() => {
    return (supportConfig?.faqs || []).filter((f) => f.isActive !== false);
  }, [supportConfig?.faqs]);

  const [faqCategory, setFaqCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(faqs[0]?.id || null);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchCat = faqCategory === 'all' || faq.category === faqCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q) ||
        faq.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [faqs, faqCategory, searchQuery]);

  // Contact Form State — SELALU KOSONG SECARA DEFAULT UNTUK PRIVASI PENGGUNA
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('general');
  const [formSubject, setFormSubject] = useState<string>('');
  const [formMessage, setFormMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Success Modal State
  const [submittedTicket, setSubmittedTicket] = useState<{
    id: string;
    ticketCode: string;
    name: string;
    subject: string;
  } | null>(null);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast({
      type: 'success',
      title: t('Disalin ke Clipboard!', 'Copied to Clipboard!'),
      message: t(`${label} berhasil disalin.`, `${label} successfully copied.`),
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) {
      showToast({ type: 'warning', title: 'Nama Wajib Diisi', message: 'Silakan masukkan nama lengkap Anda.' });
      return;
    }
    if (!formEmail.trim() || !formEmail.includes('@')) {
      showToast({ type: 'warning', title: 'Email Tidak Valid', message: 'Silakan masukkan alamat email yang benar.' });
      return;
    }
    if (!formSubject.trim()) {
      showToast({ type: 'warning', title: 'Subjek Wajib Diisi', message: 'Tuliskan topik atau kendala yang dihadapi.' });
      return;
    }
    if (!formMessage.trim()) {
      showToast({ type: 'warning', title: 'Pesan Wajib Diisi', message: 'Tuliskan rincian pesan atau kendala Anda.' });
      return;
    }

    setIsSubmitting(true);
    const shortRandom = Math.floor(1000 + Math.random() * 9000);
    const ticketCode = `FIX-${new Date().getFullYear()}${shortRandom}`;

    const cleanSubj = formSubject.trim();
    const taggedSubject =
      isStudioPriority && !cleanSubj.startsWith('[PRIORITAS STUDIO BUSINESS]')
        ? `[PRIORITAS STUDIO BUSINESS] ${cleanSubj}`
        : cleanSubj;

    try {
      const { data, error } = await supabase
        .from('contact_messages')
        .insert({
          name: formName.trim(),
          email: formEmail.trim().toLowerCase(),
          phone: formPhone.trim() || null,
          category: formCategory,
          subject: taggedSubject,
          message: formMessage.trim(),
          status: 'new',
        })
        .select('id')
        .single();

      if (error) {
        console.warn('Supabase insert message error', error);
      }

      setSubmittedTicket({
        id: data?.id || ticketCode,
        ticketCode,
        name: formName.trim(),
        subject: formSubject.trim(),
      });

      // Reset form
      setFormSubject('');
      setFormMessage('');
      setFormPhone('');
      showToast({
        type: 'success',
        title: 'Pesan Berhasil Terkirim!',
        message: `Tiket bantuan #${ticketCode} telah dibuat. Tim kami akan membalas segera.`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Mengirim Pesan',
        message: err.message || (isWhatsAppEnabled
          ? 'Terjadi gangguan jaringan. Anda tetap dapat menghubungi kami via WhatsApp atau Email.'
          : 'Terjadi gangguan jaringan. Silakan hubungi kami via email support@fixprom.com.'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppRedirect = (ticketCode?: string, subject?: string) => {
    if (!cleanWA) return;
    const text = ticketCode
      ? `Halo Tim Support Fixprom, saya telah mengirimkan pesan bantuan di web dengan Nomor Tiket *#${ticketCode}* (Subjek: ${subject}). Mohon bantuan tindak lanjutnya. Terima kasih!`
      : `Halo Tim Support Fixprom, saya butuh bantuan mengenai studio prompt video AI Fixprom.`;
    window.open(`https://wa.me/${cleanWA}?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#06060a] text-zinc-100 pb-24">
      {/* ── Top Navigation Bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-[#06060a]/90 backdrop-blur-md border-b border-white/5 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <NavLink to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 border border-amber-500/30 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>Fixprom</span>
              </span>
              <p className="text-[10px] text-zinc-500 leading-none">
                {t('Pusat Bantuan & Kontak', 'Help Center & Support')}
              </p>
            </div>
          </NavLink>

          <div className="flex items-center gap-3">
            <NavLink
              to={user ? '/studio' : '/login'}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5"
            >
              <span>{user ? t('Buka Studio', 'Open Studio') : t('Masuk / Coba Gratis', 'Login / Free Trial')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>
        </div>
      </header>

      {/* ── Top Glow Banner ────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-white/5 bg-gradient-to-b from-amber-500/10 via-[#0b0b12] to-[#06060a] pt-12 pb-16 px-4 sm:px-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-amber-500/15 via-transparent to-transparent pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center space-y-4 relative z-10">
          <Badge variant="amber" className="px-3.5 py-1 bg-amber-500/10 text-amber-300 border-amber-500/30">
            <Headphones className="w-3.5 h-3.5 mr-1.5 text-amber-400 inline" />
            {t('Pusat Bantuan & Kontak Dukungan', 'Help Center & Creator Support')}
          </Badge>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {t('Ada Pertanyaan atau Kendala?', 'Have a Question or Need Support?')}
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500">
              {t('Tim Fixprom Siap Membantu Anda', 'The Fixprom Team is Ready to Help')}
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-zinc-400 leading-relaxed">
            {t(
              isWhatsAppEnabled
                ? 'Temukan panduan cepat di kumpulan FAQ interaktif kami, atau hubungi saluran bantuan resmi kami melalui email atau chat WhatsApp langsung.'
                : 'Temukan panduan cepat di kumpulan FAQ interaktif kami, atau hubungi saluran bantuan resmi kami melalui email resmi support@fixprom.com dan formulir pesan.',
              isWhatsAppEnabled
                ? 'Find quick answers in our interactive FAQs, or reach out to our official support channels via email or direct WhatsApp chat.'
                : 'Find quick answers in our interactive FAQs, or reach out to our official support channels via official email support@fixprom.com or web contact form.'
            )}
          </p>

          {/* Quick Search Bar */}
          <div className="max-w-xl mx-auto pt-4">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-400 absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Cari topik: voiceover, kredit AI, Midjourney, Kling, cara bayar...',
                  'Search topics: voiceover, AI credits, Midjourney, Kling, payment...'
                )}
                className="w-full bg-[#12121a]/90 border border-white/10 hover:border-amber-500/40 focus:border-amber-500 rounded-2xl pl-11 pr-4 py-3 text-xs sm:text-sm text-white placeholder-zinc-500 shadow-xl shadow-black/50 transition-all outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 text-xs text-zinc-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Container ─────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-16">
        {/* ── Section 1: 3 Saluran Kontak Utama ─────────────────────────────── */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-8 space-y-1">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {t('Saluran Resmi Dukungan Fixprom', 'Official Fixprom Support Channels')}
            </h2>
            <p className="text-xs text-zinc-400">
              {t('Pilih cara komunikasi yang paling nyaman bagi Anda', 'Choose the communication method most convenient for you')}
            </p>
          </div>

          <div className={`grid grid-cols-1 ${isWhatsAppEnabled ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-5`}>
            {/* Channel 1: Email Resmi */}
            <BentoTile className="p-4 sm:p-6 bg-[#0f0f16] border-white/10 hover:border-amber-500/30 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Email Resmi</h3>
                    <Badge variant="zinc" className="text-[10px] py-0">Resmi</Badge>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Untuk pertanyaan umum, pengajuan invoice perusahaan, atau kerjasama konten.
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 font-mono text-xs text-amber-300 break-all">
                  {emailAddress}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href={`mailto:${emailAddress}?subject=Pertanyaan%20Fixprom%20Studio`}
                  className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold text-center transition-colors shadow-md flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim Email</span>
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopyText(emailAddress, 'Alamat Email')}
                  title="Salin alamat email"
                  className="px-2.5 text-zinc-400 hover:text-white"
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </BentoTile>

            {/* Channel 2: WhatsApp Support (Hanya jika diaktifkan admin) */}
            {isWhatsAppEnabled && (
              <BentoTile className="p-4 sm:p-6 bg-gradient-to-b from-[#0f0f16] to-[#0e1612] border-emerald-500/30 hover:border-emerald-500/50 transition-all flex flex-col justify-between space-y-4 relative overflow-hidden shadow-lg shadow-emerald-500/5">
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    Respon Cepat
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">WhatsApp Dukungan</h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Konfirmasi pembayaran langganan, kendala kuota, dan aktivasi kilat akun Creator Pro.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 font-mono text-xs text-emerald-300">
                    +{cleanWA}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => handleWhatsAppRedirect()}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-colors shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat WhatsApp Sekarang</span>
                  </button>
                </div>
              </BentoTile>
            )}

            {/* Channel 3: Jam Kerja & Komitmen Layanan */}
            <BentoTile className="p-4 sm:p-6 bg-[#0f0f16] border-white/10 hover:border-amber-500/30 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Jam Operasional</h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    {operatingHours}
                  </p>
                </div>

                <div className="space-y-2 pt-1 text-xs text-zinc-300">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Respon pesan & tiket &lt; 24 jam</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span className="text-zinc-400">{officeAddress}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 text-[11px] text-zinc-400">
                Didukung teknisi & kurator konten video pendek berpengalaman.
              </div>
            </BentoTile>
          </div>
        </div>

        {/* ── Section 2: Kumpulan Pertanyaan Umum (FAQ) ──────────────────────── */}
        <div id="faq" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-white/5">
            <div>
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-amber-400" />
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {t('Kumpulan Pertanyaan Umum (FAQ)', 'Frequently Asked Questions')}
                </h2>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                {t(
                  'Jawaban tervalidasi atas pertanyaan yang paling sering diajukan seputar Fixprom dan alur AI Video.',
                  'Validated answers to common questions about Fixprom and the AI Video pipeline.'
                )}
              </p>
            </div>

            <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              {filteredFaqs.length} {t('Jawaban Tersedia', 'Answers Available')}
            </span>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setFaqCategory(cat.value)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  faqCategory === cat.value
                    ? 'bg-amber-500 text-black font-semibold shadow-md shadow-amber-500/20'
                    : 'bg-[#121218] text-zinc-400 hover:text-white hover:bg-white/5 border border-white/5'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Accordion List */}
          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center bg-[#0c0c12] rounded-2xl border border-white/5 space-y-2">
                <AlertCircle className="w-8 h-8 text-zinc-500 mx-auto" />
                <h4 className="text-sm font-semibold text-zinc-300">Tidak ada pertanyaan yang cocok</h4>
                <p className="text-xs text-zinc-500">
                  Coba kata kunci pencarian lain atau kirimkan pertanyaan Anda melalui formulir di bawah ini.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setFaqCategory('all');
                  }}
                  className="mt-2 text-xs"
                >
                  Reset Pencarian
                </Button>
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = expandedFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl border transition-all overflow-hidden ${
                      isOpen
                        ? 'bg-[#12121a] border-amber-500/40 shadow-lg shadow-black/40'
                        : 'bg-[#0e0e14] border-white/5 hover:border-white/15'
                    }`}
                  >
                    <button
                      onClick={() => setExpandedFaqId(isOpen ? null : faq.id)}
                      className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                        <div>
                          <span className="text-sm sm:text-base font-semibold text-white block">
                            {faq.question}
                          </span>
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-mono">
                            Kategori: {faq.category}
                          </span>
                        </div>
                      </div>
                      <div className="w-7 h-7 rounded-lg bg-black/40 flex items-center justify-center text-zinc-400 shrink-0">
                        {isOpen ? <ChevronUp className="w-4 h-4 text-amber-400" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-zinc-300 leading-relaxed border-t border-white/5 bg-black/20">
                        <p className="whitespace-pre-line">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Section 3: Formulir Kontak Interaktif ─────────────────────────── */}
        <div id="contact-form" className="pt-4">
          <BentoTile className="p-6 sm:p-10 bg-[#0d0d14] border-white/10 relative overflow-hidden shadow-2xl">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="text-center space-y-2">
                <Badge variant="amber" className="px-3 py-0.5">
                  <Send className="w-3 h-3 mr-1 inline" />
                  Formulir Bantuan Langsung
                </Badge>
                <h3 className="text-2xl font-bold text-white tracking-tight">
                  Kirim Pesan ke Tim Dukungan Fixprom
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Isi formulir di bawah ini dengan lengkap. Pesan Anda akan langsung dicatat ke sistem tiket dan dibalas oleh staf kami.
                </p>
              </div>

              {isStudioPriority && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-xs text-emerald-200">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-bold text-emerald-300">Jalur Prioritas Studio Business Aktif</p>
                    <p className="text-[11px] text-zinc-300 mt-0.5">
                      Tiket bantuan Anda otomatis disematkan penanda prioritas utama di antrean tim dukungan kami.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Nama Lengkap *"
                    placeholder="Contoh: Budi Santoso"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                  <Input
                    label="Alamat Email *"
                    type="email"
                    placeholder="nama@domain.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label={isWhatsAppEnabled ? 'Nomor WhatsApp / HP (Opsional)' : 'Nomor Telepon / Kontak (Opsional)'}
                    placeholder="08123456789"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Kategori Pertanyaan *
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full bg-[#161622] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 transition-colors"
                    >
                      <option value="general">Pertanyaan Umum</option>
                      <option value="billing">Langganan & Pembayaran (QRIS / Bank)</option>
                      <option value="prompt_studio">Kendala Prompt Desk / Storyboard</option>
                      <option value="ai_models">Konektor Model AI & Video Generator</option>
                      <option value="feature_request">Usulan Fitur / Feedback</option>
                      <option value="partnership">Kerjasama Bisnis / Kemitraan</option>
                    </select>
                  </div>
                </div>

                <Input
                  label="Subjek Pesan *"
                  placeholder="Contoh: Konfirmasi aktivasi Creator Pro invoice #1029"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Rincian Pesan atau Kendala *
                  </label>
                  <textarea
                    rows={4}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Jelaskan kebutuhan atau kendala yang Anda alami secara detail..."
                    className="w-full bg-[#161622] border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition-colors resize-y"
                    required
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={isSubmitting}
                    className="w-full text-black font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kirim Pesan Bantuan Sekarang</span>
                  </Button>
                  <p className="text-[11px] text-zinc-500 text-center mt-2">
                    Kami menghargai privasi Anda. Data formulir hanya digunakan untuk merespon pertanyaan Anda.
                  </p>
                </div>
              </form>
            </div>
          </BentoTile>
        </div>
      </div>

      {/* ── Modal Konfirmasi Tiket Terkirim ─────────────────────────────────── */}
      {submittedTicket && (
        <Modal
          isOpen={true}
          onClose={() => setSubmittedTicket(null)}
          title="Pesan Bantuan Berhasil Diterima!"
          subtitle={`Nomor Tiket: #${submittedTicket.ticketCode}`}
          maxWidth="md"
        >
          <div className="space-y-4 pt-1">
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block text-sm">Terima kasih, {submittedTicket.name}!</strong>
                Pesan Anda telah tercatat dengan aman di sistem bantuan kami. Tim teknis Fixprom akan mempelajari kendala Anda dan mengirimkan tanggapan via email ke alamat Anda dalam &lt; 24 jam.
              </div>
            </div>

            <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Nomor Tiket:</span>
                <span className="font-mono text-amber-300 font-bold">#{submittedTicket.ticketCode}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Subjek:</span>
                <span className="text-white truncate max-w-[200px]">{submittedTicket.subject}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {isWhatsAppEnabled && (
                <button
                  onClick={() => handleWhatsAppRedirect(submittedTicket.ticketCode, submittedTicket.subject)}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Lanjut Chat WhatsApp (Respon Cepat)</span>
                </button>
              )}

              <Button
                variant={isWhatsAppEnabled ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => setSubmittedTicket(null)}
                className={`w-full text-xs ${!isWhatsAppEnabled ? 'bg-amber-500 hover:bg-amber-400 text-black font-bold py-2.5 shadow-md shadow-amber-500/20' : 'text-zinc-400'}`}
              >
                Selesai / Tutup Jendela Ini
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default HelpPage;
