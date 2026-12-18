import { useState } from 'react';
import { ArrowRight, Clapperboard } from 'lucide-react';
import { useLanguageStore } from '@/stores/language-store';
import type { ContentCategory } from '@/types';

export function CreatorDemo({category, image}: {category: ContentCategory; image: string}) {
  const { t } = useLanguageStore();
  const [step, setStep] = useState(2);
  const drama = category.id === 'microdrama';
  const labels = [t('Ide', 'Idea'), t('Karakter', 'Cast'), 'Storyboard', t('Prompt Video','Video prompt')];
  const title = drama ? t('Suamiku Ternyata CEO yang Menyamar', 'My Husband Is a CEO in Disguise') :
    t('Satu Botol, Tiga Suasana', 'One Bottle, Three Moods');
  const captions = drama ? [
    t('Ayu menyusul suaminya untuk mengantar map yang tertinggal. Kenapa semua orang di kantor memanggil Dimas “Pak Direktur”?', 'Ayu brings her husband a forgotten folder. Why does everyone at the office call Dimas the CEO?'),
    t('Ayu, istri Dimas, mengenakan blus terakota dan anting emas. Dimas berangkat dengan kemeja putih. Di ruang rapat ia mengenakan jas gelap.', 'Ayu wears a terracotta blouse and gold earrings. Dimas leaves in a white shirt and puts on a dark suit for the board meeting.'),
    t('Dari meja sarapan ke ruang direksi. Saat Ayu meminta penjelasan, Dimas berbisik, “Kamu belum buka map itu, kan?”', 'From the breakfast table to the boardroom. Dimas whispers, “You haven’t opened that folder, have you?”'),
    t('Kamera mendekat perlahan. Ayu menahan tangis, memeluk map hitam. Dimas berjas gelap berbisik, “Kamu belum buka map itu, kan?” Cahaya senja Jakarta. Potong ke hitam.', 'Slow push-in. Ayu holds back tears, clutching the black folder. Dimas in a dark suit whispers, “You haven’t opened that folder, have you?” Jakarta sunset. Cut to black.'),
  ] : [
    t('Perlihatkan satu parfum dari pagi yang segar hingga malam yang hangat.', 'Follow a fragrance from a fresh morning to a warm evening.'),
    t('Tokoh utamanya botol kaca hijau dengan tutup emas. Jaga bentuk dan warnanya di tiap adegan.', 'The hero is a green glass bottle with a gold cap. Keep its shape and color consistent.'),
    t('Mulai dari riak air, lanjut ke dedaunan, lalu tutup dengan cahaya senja.', 'Start with rippling water, move to leaves, then finish in sunset light.'),
    t('Kamera bergerak mendekati botol hijau di meja. Cahaya senja keemasan menembus kaca. Tahan gambar saat tutup emas berkilau.', 'Push in on the green bottle on a table. Golden sunlight shines through the glass. Hold on the glint of the gold cap.'),
  ];
  const origins = drama ? ['left top','center center','center','right bottom'] : ['center top','left top','center','center bottom'];
  return <article data-example={category.id} className="rounded-2xl bg-white border border-paper-line p-3 sm:p-5 shadow-[0_18px_42px_-26px_#49301b66]">
    <div className="flex items-center justify-between gap-2 text-xs mb-2">
      <span className="inline-flex items-center gap-2 text-[#994409] font-bold"><Clapperboard size={16}/>{drama ? t('Microdrama & Miniseri','Microdrama & Mini Series') : category.name}</span>
      <span className="font-mono text-ink-secondary">{t('CONTOH','DEMO')} · 0{step+1}/0{labels.length}</span>
    </div>
    <h2 className="font-display font-bold text-xl sm:text-2xl tracking-tight mb-3">{title}</h2>
    <div className="aspect-video overflow-hidden rounded-lg bg-paper">
      <img className="h-full w-full object-cover" src={image} alt={title + ' — ' + labels[step]}
        style={{transformOrigin: origins[step], transform: step === 2 ? 'none' : 'scale(3.07)'}}/>
    </div>
    <div className="grid grid-cols-[.7fr_1.2fr_1.5fr_1.25fr] my-3 gap-1">
      {labels.map((label,i) => <button key={label} type="button" aria-pressed={step===i} onClick={()=>setStep(i)}
        className="cursor-pointer rounded-lg text-xs sm:text-sm font-semibold min-h-11 hover:bg-paper aria-pressed:bg-ink aria-pressed:text-white">{label}</button>)}
    </div>
    <div className="border-t border-paper-line pt-3 flex items-start gap-3">
      <p aria-live="polite" className="text-sm leading-relaxed text-ink-secondary flex-1 min-h-16">{captions[step]}</p>
      <button type="button" aria-label={t('Lanjut ke ', 'Go to ') + labels[(step+1)%labels.length]} onClick={()=>setStep((step+1)%labels.length)} className="cursor-pointer rounded-full w-11 h-11 grid place-items-center bg-paper hover:bg-paper-line"><ArrowRight size={18}/></button>
    </div>
  </article>;
}
