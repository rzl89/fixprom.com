import { useState } from 'react';
import type { VisualStyle } from '@/types';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { useLanguageStore } from '@/stores/language-store';

export function VisualGallery({choices, value, select, disabled}: {
  choices: VisualStyle[]; value: VisualStyle; select: (v:VisualStyle)=>void; disabled:boolean;
}) {
  const {t,language} = useLanguageStore();
  const [expanded,setExpanded] = useState(false);
  const [query,setQuery] = useState('');
  const [group,setGroup] = useState('');
  const current = getVisualStyleById(value);
  const shown = expanded ? VISUAL_STYLES.filter(item =>
    (!group || item.category === group) &&
    [item.name,item.description,item.promptKeywords].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  ) : choices.slice(0,6).map(getVisualStyleById);
  const describe = (item:typeof current) => language === 'en' ? item.promptKeywords : item.description;
  return <fieldset disabled={disabled} className="min-w-0 space-y-3">
    <legend className="font-bold text-ink">{t('Gaya visual','Visual style')}</legend>
    <div className="rounded-xl bg-paper-subtle p-3 flex flex-col sm:flex-row gap-4 items-center">
      <img className="w-full sm:w-52 h-44 object-contain bg-ink rounded-lg" src={current.sampleImageUrl} alt={current.name}/>
      <div className="space-y-2 min-w-0">
        <p className="text-xs text-ink-secondary">{t('Contoh tampilan','Style preview')}</p>
        <strong className="block">{current.name.split(' — ').pop()}</strong>
        <p className="text-sm leading-relaxed">{describe(current)}</p>
        {value !== choices[0] && <button type="button" className="underline text-xs font-semibold" onClick={()=>select(choices[0])}>
          {t('Kembali ke rekomendasi','Restore recommendation')}</button>}
      </div>
    </div>
    <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
      <span>{expanded ? shown.length + ' ' + t('gaya','styles') : t('Gaya visual rekomendasi', 'Recommended visual style')}</span>
      <button type="button" aria-expanded={expanded} className="underline" onClick={()=>setExpanded(!expanded)}>
        {expanded ? t('Ringkas','Collapse') : t('Lihat semua gaya visual','Browse all styles') + ' (' + VISUAL_STYLES.length + ')'}</button>
    </div>
    {expanded && <div className="flex flex-wrap gap-2">
      <input type="search" className="min-w-0 flex-1 bg-white border border-paper-line rounded-lg px-3 py-2 text-sm"
        aria-label={t('Cari gaya','Search styles')} placeholder={t('Cari gaya atau suasana','Search by style or mood')}
        value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className="bg-white rounded-lg border border-paper-line p-2 text-sm" aria-label={t('Kelompok gaya','Style group')}
        value={group} onChange={e=>setGroup(e.target.value)}>
        <option value="">{t('Semua','All')}</option>
        {[...new Set(VISUAL_STYLES.map(s=>s.category))].map(g=><option key={g}>{g}</option>)}
      </select>
    </div>}
    {!shown.length && <p role="status">{t('Gaya tidak ditemukan.','No styles found.')}</p>}
    <div className={'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 p-1 ' + (expanded ? 'max-h-[60vh] overflow-auto' : '')}>
      {shown.map(s=><button type="button" key={s.id} aria-pressed={s.id===value}
        onClick={()=>select(s.id as VisualStyle)}
        className={'min-w-0 rounded-xl border bg-white text-left overflow-hidden flex flex-col '+(s.id===value?'ring-2 ring-ink border-ink':'border-paper-line hover:border-ink')}>
        <span className="relative block w-full">
          <img alt="" loading="lazy" className="w-full aspect-[6/5] object-cover" src={s.sampleImageUrl}/>
          {s.id===choices[0] && <span className="absolute bottom-1 left-1 bg-ink text-paper text-[10px] rounded-md px-1.5 py-1 font-bold">{t('Rekomendasi','Recommended')}</span>}
        </span>
        <span className="p-2 space-y-1"><strong className="block text-xs">{s.name.split(' — ').pop()}</strong>
          <span className="line-clamp-2 text-[11px] text-ink-secondary">{describe(s)}</span></span>
      </button>)}
    </div>
  </fieldset>;
}
