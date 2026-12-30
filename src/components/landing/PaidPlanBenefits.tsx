import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import { useLanguageStore } from '@/stores/language-store';

export function PaidPlanBenefits() {
  const { t } = useLanguageStore();
  return (
    <div className="rounded-xl border border-[#B6D9C6] bg-[#EFF8F2] p-4 text-base leading-6 text-ink">
      <strong className="block text-[#165639] lg:text-lg lg:leading-6">
        {t('Akses MCP gratis selamanya', 'Free lifetime MCP access')}
      </strong>
      <p className="mt-1">
        {t('Hubungkan Fixprom ke Gemini, Claude, atau ChatGPT. Tetap 0 kredit Fixprom setelah paket berakhir.',
          'Connect Fixprom to Gemini, Claude, or ChatGPT. MCP still costs 0 Fixprom credits after your plan ends.')}
      </p>
      <div className="mt-3 border-t border-[#B6D9C6] pt-3">
        <strong className="text-[#165639]">{t('Asisten Prompt AI', 'AI Prompt Assistant')}</strong>
        <p className="mt-1">
          {t(`Selama paket aktif, susun prompt tanpa memakai kredit Fixprom. Pilih dari ${VISUAL_STYLES.length} gaya visual dan 7 format hasil.`,
            `While your plan is active, build prompts without spending Fixprom credits. Choose from ${VISUAL_STYLES.length} visual styles and 7 output formats.`)}
        </p>
      </div>
    </div>
  );
}

export function PlanUsageNote() {
  const { t } = useLanguageStore();
  return (
    <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-ink-secondary sm:text-center">
      {t('Tempel prompt ke Gemini, Claude, atau ChatGPT, atau hubungkan akun lewat MCP jika didukung. AI di akun Anda mengembangkan ide, menyusun storyboard, dan membuat gambar jika tersedia. Dukungan MCP, kuota, dan biaya mengikuti penyedia AI Anda. Tarif Web Studio dan Developer API tetap berlaku.',
        'Paste your prompt into Gemini, Claude, or ChatGPT, or connect via MCP where supported. Your AI account develops ideas, writes storyboards and creates images where available. MCP support, limits and fees depend on your AI provider. Web Studio and Developer API rates still apply.')}
    </p>
  );
}
