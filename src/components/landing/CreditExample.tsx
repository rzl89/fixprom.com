import { useState } from 'react';
import { calculateActionCredits } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';

export function CreditExample() {
  const { t } = useLanguageStore();
  const [count, setCount] = useState(1);
  const idea = calculateActionCredits('generate_ideas').totalCost;
  const board = calculateActionCredits('generate_storyboard').totalCost;
  const bundle = calculateActionCredits('generate_storyboard_bundle').totalCost;
  return (
    <details className="border-y border-paper-line py-4">
      <summary className="cursor-pointer text-sm font-semibold">{t('Berapa kredit yang kamu perlukan?', 'How many credits do you need?')}</summary>
      <div className="mt-4 flex flex-wrap items-center gap-5 text-sm">
        <label>{t('Jumlah proyek', 'Projects')}
          <select className="bg-white p-2 rounded-lg border border-paper-line ml-3" value={count} onChange={e=>setCount(Number(e.target.value))}>
            {[1,3,5,10].map(n=><option key={n}>{n}</option>)}
          </select>
        </label>
        <output className="flex flex-wrap gap-4">
          <span>{t('Ide + storyboard teks', 'Ideas + text storyboard')} · <strong>{(idea+board)*count} {t('kredit','credits')}</strong></span>
          <span>{t('Ide + paket storyboard bergambar', 'Ideas + illustrated storyboard bundle')} · <strong>{(idea+bundle)*count} {t('kredit','credits')}</strong></span>
        </output>
      </div>
      <p className="mt-3 text-sm text-ink-secondary">{t('Estimasi untuk satu kali pembuatan ide dan satu storyboard per proyek. Teks panjang, analisis foto terpisah, dan pembuatan ulang bisa menambah biaya.', 'Estimate for one idea request and one storyboard per project. Longer text, separate photo analysis and retries may cost extra.')}</p>
    </details>
  );
}
