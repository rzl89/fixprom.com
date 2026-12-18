import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Flame, Pause, Play, X } from 'lucide-react';
import { useLanguageStore } from '@/stores/language-store';
import { SLIDE_INTERVAL_MS, slideIndex } from '@/lib/landing-hero-autoplay';

export interface CatalogItem {
  id: string;
  name: string;
  description: string;
  image: string;
  fallback?: string;
  badge?: string;
  examples?: string[];
  onStart: () => void;
}

function Picture({item, className}: {item: CatalogItem; className: string}) {
  return <img className={className} src={item.image} alt="" loading="lazy" draggable={false}
    onError={e => {
      const image = e.currentTarget;
      if (item.fallback && image.getAttribute('src') !== item.fallback) image.src = item.fallback;
      else image.style.visibility = 'hidden';
    }}/>;
}

function getColumns() {
  return window.innerWidth >= 1024 ? 4 : window.innerWidth >= 640 ? 2 : 1;
}

export function CatalogCarousel({items, kind}: {items: CatalogItem[]; kind: 'kategori' | 'galeri-visual'}) {
  const {t} = useLanguageStore();
  const ideas = kind === 'kategori';
  const label = ideas ? 'Content Idea Studio' : 'AI Image Tools';
  const action = ideas ? t('Buat Ide','Create an idea') : t('Gunakan Tool','Use tool');
  const allLabel = ideas ? t('Lihat semua kategori','All categories') : t('Lihat semua alat','All tools');
  const [columns, setColumns] = useState(getColumns);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [paused, setPaused] = useState(reduced);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [position, setPosition] = useState(0);
  const [all, setAll] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const selected = items.find(item => item.id === selectedId);
  const opened = Boolean(selected || all);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const direction = useRef(0);
  const touch = useRef<{x:number;y:number} | null>(null);
  const suppressClick = useRef(false);
  const count = items.length;
  const movable = count > columns;
  const index = movable ? slideIndex(position,count) : 0;
  const slide = (by: number) => {
    direction.current = by;
    setPosition(p => p + by);
  };

  useEffect(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const resize = () => setColumns(getColumns());
    const motion = () => { setReduced(reducedMotion.matches); if (reducedMotion.matches) setPaused(true); };
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (section.current) observer.observe(section.current);
    window.addEventListener('resize',resize);
    reducedMotion.addEventListener('change',motion);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize',resize);
      reducedMotion.removeEventListener('change',motion);
    };
  }, []);

  useEffect(() => {
    if (!movable || paused || hovered || focused || opened || !inView) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]') && !touch.current) slide(1);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [movable, paused, hovered, focused, opened, inView, position]);

  useLayoutEffect(() => {
    const el = track.current;
    const by = direction.current;
    direction.current = 0;
    if (!el || !by || reduced || !movable) return;
    const width = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    const animation = el.animate([{transform:'translateX(' + by * width + 'px)'},{transform:'translateX(0)'}],
      {duration:480,easing:'cubic-bezier(.25,.75,.25,1)'});
    return () => animation.cancel();
  }, [position, movable, reduced]);

  useEffect(() => {
    if (!opened) return;
    const node = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {node.close(); document.body.style.overflow = previous;};
  }, [opened]);
  useEffect(() => {
    if (opened) {
      dialog.current?.scrollTo(0,0);
      dialog.current?.querySelector('button')?.focus({preventScroll:true});
    }
  }, [opened, selectedId]);

  const close = () => {setSelectedId(''); setAll(false);};
  const iconButton = 'grid place-items-center w-11 h-11 rounded-full border border-paper-line bg-white hover:border-ink cursor-pointer';
  const pad = (n: number) => String(n).padStart(2,'0');
  const gap = 16;
  const width = columns === 1 && movable ? '86%' : 'calc((100% - ' + (columns-1)*gap + 'px) / ' + columns + ')';
  const offset = count > columns + 1 ? 1 : 0;
  const cards = Array.from({length:Math.min(count,columns+3)},(_,i)=>items[slideIndex(index+i-offset,count)]);

  return <section ref={section} id={kind} aria-label={label} aria-roledescription={t('karusel','carousel')}
    className={'border-b border-paper-line py-10 sm:py-14 ' + (ideas?'bg-paper':'bg-[#efebe2]')}>
    <div className="max-w-7xl mx-auto px-4 sm:px-8">
      <div className="flex justify-between items-end mb-6 gap-5">
        <div>
          <div className="text-xs font-bold tracking-widest text-[#994409] uppercase">{label} · {count} {ideas?t('kategori','categories'):t('alat','tools')}</div>
          <h2 className="font-display font-bold tracking-tight text-3xl sm:text-4xl mt-2">
            {ideas?t('Temukan ide konten berikutnya','Find your next story'):t('Buat visual untuk setiap ide','Create visuals for every idea')}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-ink-secondary max-w-2xl">
            {ideas?t('Pilih kategori, lihat contoh topiknya, lalu mulai susun ceritamu.','Explore sample topics, then pick a category to start your story.')
              :t('Lihat contoh hasil dan pilih alat yang cocok untuk kontenmu.','Preview the results and pick a tool for your project.')}
          </p>
        </div>
        {movable && <button type="button" className="hidden sm:flex items-center gap-2 shrink-0 text-sm font-semibold cursor-pointer hover:underline min-h-11" onClick={()=>setAll(true)}>{allLabel}<ArrowRight size={16}/></button>}
      </div>
      <div className="overflow-clip touch-pan-y" onPointerEnter={e=>{if(e.pointerType==='mouse')setHovered(true);}} onPointerLeave={()=>setHovered(false)}
        onFocus={e=>setFocused(e.target.matches(':focus-visible'))} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}
        onTouchStart={e=>{const p=e.touches[0]; touch.current={x:p.clientX,y:p.clientY}; suppressClick.current=false;}}
        onTouchCancel={()=>{touch.current=null;}}
        onTouchEnd={e=>{
          if (!touch.current) return;
          const p=e.changedTouches[0], dx=p.clientX-touch.current.x, dy=p.clientY-touch.current.y;
          touch.current=null;
          if (movable && Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)) {
            suppressClick.current=true;
            slide(dx<0?1:-1);
          }
        }}
        onPointerDown={()=>{suppressClick.current=false;}}
        onClickCapture={e=>{if (suppressClick.current && e.detail) {e.stopPropagation(); suppressClick.current=false;}}}>
        <div ref={track} className="flex" style={{gap}}>
          {cards.map((item,i)=>{
            const offscreen = i<offset || i>=offset+columns;
            return <button key={item.id} type="button" tabIndex={offscreen?-1:0} aria-hidden={offscreen || undefined}
              data-catalog-id={item.id} onClick={()=>setSelectedId(item.id)}
              style={{flex:'0 0 '+width,marginLeft:offset && i===0?'calc(-1 * ('+width+' + '+gap+'px))':undefined}}
              className="group bg-white text-left rounded-2xl overflow-hidden flex flex-col border border-paper-line hover:border-cinema-accent cursor-pointer focus-visible:outline-offset-[-4px]">
              <div className={'relative w-full overflow-hidden bg-paper-subtle ' + (ideas?'aspect-video':'aspect-[4/3]')}>
                <Picture item={item} className="w-full h-full object-cover motion-safe:transition-transform duration-300 group-hover:scale-105"/>
                {item.badge && <span className="absolute top-3 left-3 inline-flex items-center gap-1 bg-ink text-white rounded-md px-2 py-1 text-xs font-semibold"><Flame size={13} className="text-orange-300"/>{item.badge}</span>}
              </div>
              <div className="flex flex-col flex-1 w-full p-4 gap-2">
                <h3 className="font-display text-lg leading-tight font-bold line-clamp-2 min-h-[2.5em]">{item.name}</h3>
                <p className="text-sm text-ink-secondary line-clamp-2 leading-5 min-h-10">{item.description}</p>
                <span className="mt-auto pt-3 text-sm font-semibold text-[#994409] flex justify-between items-center">{action}<ArrowRight size={16}/></span>
              </div>
            </button>;
          })}
        </div>
      </div>
      {movable && <div className="flex gap-3 sm:gap-5 items-center mt-5">
        <button type="button" className={iconButton} data-autoplay-toggle aria-label={paused?t('Putar','Play'):t('Jeda','Pause')} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
        <div className="flex-1 bg-[#d9d3c9] h-1 rounded-full"><div className="rounded-full h-full bg-cinema-accent motion-safe:transition-[width]" style={{width:((index+1)/count*100)+'%'}}/></div>
        <span className="font-mono text-xs tabular-nums">{pad(index+1)} / {pad(count)}</span>
        <button type="button" className={iconButton} aria-label={t('Sebelumnya','Previous')} onClick={()=>slide(-1)}><ChevronLeft size={19}/></button>
        <button type="button" className={iconButton} aria-label={t('Berikutnya','Next')} onClick={()=>slide(1)}><ChevronRight size={19}/></button>
      </div>}
      {movable && <button type="button" className="sm:hidden mt-3 w-full font-semibold text-sm py-3" onClick={()=>setAll(true)}>{allLabel} →</button>}
    </div>
    <dialog ref={dialog} aria-label={selected?.name || allLabel} onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close();}}
      className="m-auto w-[92vw] max-w-xl rounded-2xl max-h-[88dvh] bg-white text-ink backdrop:bg-black/55">
      <div className="p-5">
        <div className="flex justify-between items-center mb-3">
          {all && selected ? <button type="button" className="flex items-center gap-2 text-sm cursor-pointer" onClick={()=>setSelectedId('')}><ArrowLeft size={16}/>{allLabel}</button>:<span className="font-semibold text-xs uppercase tracking-wide text-[#994409]">{label}</span>}
          <button className={iconButton} type="button" aria-label={t('Tutup','Close')} onClick={close}><X size={19}/></button>
        </div>
        {selected ? <>
          <Picture item={selected} className="w-full max-h-[39dvh] rounded-xl object-contain bg-paper"/>
          <h3 className="font-display font-bold text-2xl mt-4">{selected.name}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{selected.description}</p>
          {!!selected.examples?.length && <div className="mt-4 text-sm"><strong>{t('Contoh topik','Sample topics')}</strong><ul className="list-disc pl-5 mt-1">{selected.examples.map(topic=><li key={topic}>{topic}</li>)}</ul></div>}
          <button type="button" className="mt-5 bg-ink text-white font-semibold rounded-xl w-full py-3 cursor-pointer" onClick={()=>{close(); selected.onStart();}}>{action} →</button>
        </> : all && items.map(item=><button type="button" key={item.id} className="flex gap-3 items-center w-full py-2 border-t border-paper-line text-left text-sm font-semibold cursor-pointer hover:text-cinema-accent" onClick={()=>setSelectedId(item.id)}>
          <Picture item={item} className="w-20 h-14 rounded object-cover"/>{item.name}<ArrowRight size={15} className="ml-auto shrink-0"/>
        </button>)}
      </div>
    </dialog>
  </section>;
}
