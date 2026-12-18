import { useState } from 'react';
import { ArrowLeft, ArrowRight, Clapperboard } from 'lucide-react';
import { useLanguageStore } from '@/stores/language-store';

export function CreatorDemo() {
  const { t } = useLanguageStore();
  const [step, setStep] = useState(2);
  const labels = [t('Ide', 'Idea'), t('Karakter', 'Character'), 'Storyboard', 'Prompt'];
  const descriptions = [
    t('Raka ingin memutar piringan hitam untuk teman-temannya. Lagu mana yang akan membuat mereka menari?', 'Raka wants to play a record for his friends. Which song will get them dancing?'),
    t('Raka memakai kaus hitam bergambar dan headphone perak. Pertahankan keduanya di setiap adegan.', 'Raka wears a black graphic tee and silver headphones. Keep both consistent across scenes.'),
    t('Raka memilih rekaman, menyapa teman, lalu menyalakan pemutar musik. Pilih tahap lain untuk melihat prosesnya.', 'Raka picks a record, greets friends and starts the music. Select another step to explore the process.'),
    t('Sorot tangan Raka saat menurunkan jarum ke piringan hitam. Kamera bergerak ke wajahnya. Cahaya lampu hangat, suara awal lagu terdengar.', 'Close up on Raka lowering the needle onto the vinyl. Tilt up to his face. Warm lamplight. The first notes of the song play.'),
  ];
  return <div className="rounded-2xl bg-white border border-paper-line p-3 sm:p-5 shadow-[0_18px_42px_-26px_#49301b66]">
    <div className="flex items-center justify-between gap-2 mb-4">
      <span className="inline-flex items-center gap-2 text-sm font-bold"><Clapperboard size={18} className="text-cinema-accent"/>{t('Malam di ruang musik','Record night')}</span>
      <span className="font-mono text-xs text-ink-secondary">{t('CONTOH','DEMO')} · 0{step+1}/04</span>
    </div>
    <div className="aspect-video overflow-hidden rounded-lg bg-paper">
      <img className="h-full w-full object-cover" src="/previews/ai-image-tools/tools/gen-z-photo-collage-generator.jpg"
        alt={t('Raka memakai headphone dan memutar musik bersama teman-temannya','Raka wearing headphones and playing records with friends')}
        style={{ transformOrigin: ['left top','center center','center','right bottom'][step], transform: step === 2 ? 'none' : 'scale(3.06)' }}/>
    </div>
    <div className="grid grid-cols-[1fr_1.3fr_1.6fr_1fr] my-3 gap-1">
      {labels.map((label,i) => <button key={label} type="button" aria-pressed={step===i} onClick={()=>setStep(i)}
        className="cursor-pointer rounded-lg text-xs sm:text-sm font-semibold min-h-11 hover:bg-paper aria-pressed:bg-ink aria-pressed:text-white">{label}</button>)}
    </div>
    <div className="border-t border-paper-line pt-3 flex items-start gap-3">
      <p aria-live="polite" className="text-sm leading-relaxed text-ink-secondary flex-1 min-h-16">{descriptions[step]}</p>
      <button type="button" aria-label={labels[(step+1)%4]} onClick={()=>setStep((step+1)%4)} className="cursor-pointer rounded-full w-11 h-11 grid place-items-center bg-paper hover:bg-paper-line">{step===3?<ArrowLeft size={18}/>:<ArrowRight size={18}/>}</button>
    </div>
  </div>;
}
