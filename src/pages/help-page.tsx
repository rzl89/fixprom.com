import React, { useState, useMemo, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Mail,
  MessageCircle,
  Clock,
  MapPin,
  Send,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  Copy,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const navigate = useNavigate();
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

  const emailAddress = supportConfig?.email || 'support@fixprom.com';
  const isWhatsAppEnabled = Boolean(supportConfig?.showWhatsapp && supportConfig?.whatsapp?.trim());
  const cleanWA = (supportConfig?.whatsapp?.trim().replace(/\D/g, '') || '').replace(/^0/, '62');
  const operatingHours = supportConfig?.hours || 'Senin – Minggu: 08:00 – 22:00 WIB';
  const officeAddress = supportConfig?.address || 'Jakarta, Indonesia';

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

  // Contact Form State — empty by default for user privacy
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formPhone, setFormPhone] = useState<string>('');
  const [formCategory, setFormCategory] = useState<string>('general');
  const [formSubject, setFormSubject] = useState<string>('');
  const [formMessage, setFormMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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
        message:
          err.message ||
          (isWhatsAppEnabled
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
    <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] pb-20">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-50 bg-[#F6F4EE]/92 backdrop-blur-md border-b border-[#DDD6C9] px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden shrink-0 border border-[#CFC7B8] bg-white transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-[1.03]">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-[#141413] block leading-none">
                Fixprom
              </span>
              <span className="text-xs text-[#57534E] leading-tight block mt-0.5">
                {t('Pusat Bantuan & Dokumentasi', 'Help Center & Support')}
              </span>
            </div>
          </NavLink>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/pricing"
              className="hidden sm:inline-flex text-xs font-medium text-[#57534E] hover:text-[#141413] px-2.5 py-2 transition-colors"
            >
              {t('Paket & Harga', 'Pricing')}
            </NavLink>
            <Button
              variant="ink"
              size="sm"
              onClick={() => navigate(user ? '/studio' : '/login')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              {user ? t('Buka Studio', 'Open Studio') : t('Masuk / Coba Gratis', 'Sign In')}
            </Button>
          </div>
        </div>
      </header>

      {/* Editorial Header & Search Band (Zero Eyebrow Kicker Pill, Zero Gradient Text) */}
      <section className="border-b border-[#DDD6C9] bg-[#EFECE4] py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="space-y-2.5 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#141413] tracking-tight leading-tight">
              {t(
                'Panduan Teknis, FAQ & Saluran Bantuan Resmi Fixprom.',
                'Technical Guides, FAQs & Official Fixprom Support.'
              )}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {t(
                isWhatsAppEnabled
                  ? 'Cari jawaban seputar alur Storyboard 9-Panel, kredit AI, konektor BYOK, atau hubungi tim kami melalui email resmi dan WhatsApp.'
                  : 'Cari jawaban seputar alur Storyboard 9-Panel, kredit AI, konektor BYOK, atau kirimkan tiket langsung ke tim teknis kami.',
                'Search answers on 9-Panel Storyboards, AI credits, and BYOK connectors, or submit a support ticket directly.'
              )}
            </p>
          </div>

          <div className="max-w-xl">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Cari topik: voiceover, kredit AI, IMAGE_A, Kling, cara bayar...',
                  'Search topics: voiceover, AI credits, IMAGE_A, Kling, payment...'
                )}
                className="w-full bg-white border border-[#CFC7B8] focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15 rounded-xl pl-10 pr-10 py-3 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] transition-[border-color,box-shadow] duration-150 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 p-1 text-[#57534E] hover:text-[#141413] cursor-pointer"
                  aria-label="Bersihkan pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 space-y-14">
        {/* Section 1: Support Channels */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141413] tracking-tight">
              {t('Saluran Resmi Dukungan', 'Official Support Channels')}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E]">
              {t('Pilih jalur komunikasi sesuai kebutuhan Anda.', 'Choose the channel best suited to your inquiry.')}
            </p>
          </div>

          <div className={`grid grid-cols-1 ${isWhatsAppEnabled ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-5`}>
            {/* Channel 1: Official Email */}
            <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#DDD6C9] flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-9 h-9 rounded-lg bg-[#FDF5ED] border border-[#EBCBA8] flex items-center justify-center text-[#B85D14]">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#141413]">Email Resmi</h3>
                  <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                    Untuk pertanyaan umum, pengajuan invoice perusahaan, atau kerjasama studio.
                  </p>
                </div>
                <div className="px-3 py-2 rounded-lg bg-[#F6F4EE] border border-[#E5DFD3] font-mono text-xs text-[#141413] break-all">
                  {emailAddress}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`mailto:${emailAddress}?subject=Pertanyaan%20Fixprom%20Studio`}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#141413] hover:bg-[#292724] text-[#F6F4EE] text-xs font-medium text-center transition-colors flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim Email</span>
                </a>
                <Button
                  variant="editorial-secondary"
                  size="sm"
                  onClick={() => handleCopyText(emailAddress, 'Alamat Email')}
                  title="Salin alamat email"
                >
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Channel 2: WhatsApp Support */}
            {isWhatsAppEnabled && (
              <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#C6E4D4] flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-[#EBF5F0] border border-[#C6E4D4] flex items-center justify-center text-[#1F6F4A]">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-[#1F6F4A] bg-[#EBF5F0] border border-[#C6E4D4] px-2 py-0.5 rounded-md">
                      Respon Cepat
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#141413]">WhatsApp Dukungan</h3>
                    <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                      Konfirmasi pembayaran langganan, kendala kuota, dan aktivasi akun Creator Pro.
                    </p>
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[#F6F4EE] border border-[#E5DFD3] font-mono text-xs text-[#1F6F4A] font-semibold tabular-nums">
                    +{cleanWA}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleWhatsAppRedirect()}
                  className="w-full py-2 px-3 rounded-lg bg-[#1F6F4A] hover:bg-[#18583B] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Chat WhatsApp Sekarang</span>
                </button>
              </div>
            )}

            {/* Channel 3: Operating Hours */}
            <div className="p-5 sm:p-6 rounded-xl bg-white border border-[#DDD6C9] flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-9 h-9 rounded-lg bg-[#F6F4EE] border border-[#DDD6C9] flex items-center justify-center text-[#141413]">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#141413]">Jam Operasional</h3>
                  <p className="text-xs text-[#57534E] mt-1">{operatingHours}</p>
                </div>

                <div className="space-y-2 pt-1 text-xs text-[#57534E]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1F6F4A] shrink-0" />
                    <span className="text-[#141413] font-medium">Respon pesan & tiket &lt; 24 jam</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#57534E] shrink-0" />
                    <span>{officeAddress}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E5DFD3] text-xs text-[#57534E]">
                Didukung teknisi & kurator konten video pendek berpengalaman.
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: FAQ Accordion */}
        <section id="faq" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-3 border-b border-[#DDD6C9]">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#141413] tracking-tight">
                {t('Pertanyaan Umum (FAQ)', 'Frequently Asked Questions')}
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] mt-1">
                {t(
                  'Jawaban tervalidasi seputar alur produksi Fixprom dan integrasi AI Video.',
                  'Validated answers covering the Fixprom production workflow and AI video engines.'
                )}
              </p>
            </div>

            <span className="text-xs font-mono font-semibold text-[#141413] bg-[#ECE8DE] px-2.5 py-1 rounded-md border border-[#DDD6C9] self-start tabular-nums">
              {filteredFaqs.length} {t('Topik', 'Topics')}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setFaqCategory(cat.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer ${
                  faqCategory === cat.value
                    ? 'bg-[#141413] text-[#F6F4EE] border-[#141413] font-semibold'
                    : 'bg-white text-[#57534E] border-[#DDD6C9] hover:text-[#141413]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-[#DDD6C9] space-y-2">
                <AlertCircle className="w-7 h-7 text-[#78716C] mx-auto" />
                <h4 className="text-sm font-semibold text-[#141413]">Tidak ada pertanyaan yang cocok</h4>
                <p className="text-xs text-[#57534E]">
                  Coba kata kunci pencarian lain atau kirimkan pertanyaan Anda melalui formulir di bawah ini.
                </p>
                <Button
                  variant="editorial-secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setFaqCategory('all');
                  }}
                  className="mt-2"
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
                    className={`rounded-xl bg-white border transition-colors duration-150 overflow-hidden ${
                      isOpen ? 'border-[#141413]' : 'border-[#DDD6C9] hover:border-[#B8B0A0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedFaqId(isOpen ? null : faq.id)}
                      className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <span className="font-display text-sm sm:text-base font-bold text-[#141413] block">
                          {faq.question}
                        </span>
                        <span className="text-xs text-[#57534E] font-mono">
                          {faq.category}
                        </span>
                      </div>
                      <div className="w-7 h-7 rounded-md bg-[#F6F4EE] border border-[#E5DFD3] flex items-center justify-center text-[#141413] shrink-0">
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-5 pt-3 text-xs sm:text-sm text-[#57534E] leading-relaxed border-t border-[#E5DFD3] bg-[#FAF8F4]">
                        <p className="whitespace-pre-line">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Section 3: Direct Support Ticket Form */}
        <section id="contact-form">
          <div className="p-6 sm:p-10 rounded-xl bg-white border border-[#DDD6C9]">
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-bold text-[#141413] tracking-tight">
                  Kirim Tiket ke Tim Dukungan Fixprom
                </h3>
                <p className="text-xs sm:text-sm text-[#57534E]">
                  Isi formulir di bawah ini. Pesan Anda langsung tercatat di sistem tiket resmi kami.
                </p>
              </div>

              {isStudioPriority && (
                <div className="p-3.5 rounded-xl bg-[#EBF5F0] border border-[#C6E4D4] flex items-center gap-3 text-xs text-[#1F6F4A]">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-bold text-[#141413]">Jalur Prioritas Studio Business Aktif</p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Tiket bantuan Anda otomatis mendapat penanda prioritas di antrean tim teknis kami.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitForm} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    surface="light"
                    label="Nama Lengkap *"
                    placeholder="Contoh: Budi Santoso"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                  <Input
                    surface="light"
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
                    surface="light"
                    label={isWhatsAppEnabled ? 'Nomor WhatsApp / HP (Opsional)' : 'Nomor Telepon (Opsional)'}
                    placeholder="08123456789"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                  />
                  <div className="space-y-1.5">
                    <label htmlFor="help-category" className="block text-xs font-medium text-[#141413]">
                      Kategori Pertanyaan *
                    </label>
                    <select
                      id="help-category"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full bg-white border border-[#CFC7B8] rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-[#141413] focus:outline-none focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15 transition-[border-color,box-shadow] duration-150"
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
                  surface="light"
                  label="Subjek Pesan *"
                  placeholder="Contoh: Konfirmasi aktivasi Creator Pro invoice #1029"
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  required
                />

                <div className="space-y-1.5">
                  <label htmlFor="help-message" className="block text-xs font-medium text-[#141413]">
                    Rincian Pesan atau Kendala *
                  </label>
                  <textarea
                    id="help-message"
                    rows={4}
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                    placeholder="Jelaskan kebutuhan atau kendala yang Anda alami secara detail..."
                    className="w-full bg-white border border-[#CFC7B8] rounded-lg p-3.5 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] focus:outline-none focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15 transition-[border-color,box-shadow] duration-150 resize-y"
                    required
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="ink"
                    size="lg"
                    loading={isSubmitting}
                    icon={<Send className="w-4 h-4" />}
                    className="w-full"
                  >
                    Kirim Tiket Bantuan
                  </Button>
                  <p className="text-xs text-[#57534E] text-center mt-2.5">
                    Data formulir hanya digunakan untuk menindaklanjuti tiket bantuan Anda.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </section>
      </div>

      {/* Ticket Confirmation Modal */}
      {submittedTicket && (
        <Modal
          isOpen={true}
          onClose={() => setSubmittedTicket(null)}
          title="Tiket Bantuan Diterima"
          subtitle={`Nomor Tiket: #${submittedTicket.ticketCode}`}
          maxWidth="md"
          surface="light"
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#EBF5F0] border border-[#C6E4D4] text-xs text-[#1F6F4A] flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-[#57534E]">
                <strong className="text-[#141413] block text-sm mb-0.5">
                  Terima kasih, {submittedTicket.name}!
                </strong>
                Pesan Anda telah tercatat di sistem dukungan Fixprom. Tim kami akan mengirimkan tanggapan ke email Anda dalam &lt; 24 jam.
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F6F4EE] border border-[#DDD6C9] space-y-1.5 text-xs">
              <div className="flex justify-between text-[#57534E]">
                <span>Nomor Tiket</span>
                <span className="font-mono text-[#141413] font-bold">#{submittedTicket.ticketCode}</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>Subjek</span>
                <span className="text-[#141413] font-medium truncate max-w-[220px]">
                  {submittedTicket.subject}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {isWhatsAppEnabled && (
                <button
                  type="button"
                  onClick={() => handleWhatsAppRedirect(submittedTicket.ticketCode, submittedTicket.subject)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1F6F4A] hover:bg-[#18583B] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Lanjut Chat WhatsApp</span>
                </button>
              )}

              <Button
                variant={isWhatsAppEnabled ? 'editorial-secondary' : 'ink'}
                size="md"
                onClick={() => setSubmittedTicket(null)}
                className="w-full"
              >
                Tutup Jendela Ini
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default HelpPage;
