import { drawCard } from '@/lib/flowstoryboard/surprise.mjs';
import { useRef, useState } from 'react';
import { Check, Shuffle, PenLine } from 'lucide-react';
import { travelDurations, travelEvents } from '@/lib/flowstoryboard/time-travel-events.mjs';

// Small landscape illustrations share a horizon and a limited screen-print palette.
function Panorama({ art }: { art: string }) {
  const colors: Record<string, string[]> = {
    meteor: ['#153348', '#ef9354'],
    ship: ['#071a3b', '#4899ab'],
    volcano: ['#6c2937', '#f9ad54'],
    ruins: ['#755342', '#facb82'],
    coast: ['#165c66', '#e3d899'],
    stone: ['#405079', '#f09670'],
    city: ['#20576c', '#78ebe5'],
    rocket: ['#40307a', '#ff9b82'],
    mars: ['#803937', '#e88a5c'],
  };
  const [sky, light] = colors[art];
  const sea = ['ship', 'city', 'coast', 'volcano', 'stone'].includes(art);
  return (
    <svg aria-hidden="true" viewBox="0 0 300 110" className="w-full" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={'sky-' + art} x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
      </defs>
      <rect width="300" height="110" fill={'url(#sky-' + art + ')'} />
      <circle
        cx={art === 'meteor' ? 65 : 231}
        cy="50"
        r={art === 'mars' ? 23 : 18}
        fill={art === 'mars' ? '#92d9ff' : '#ffedba'}
        opacity={art === 'ship' ? 0.08 : 0.86}
      />
      {Array.from({ length: 28 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 79) % 300}
          cy={(i * i * 19) % 62}
          r={i % 3 === 0 ? 1 : 0.5}
          fill="#fff6c6"
          opacity=".72"
        />
      ))}
      <path
        fill="#27243a"
        opacity=".4"
        d="M0 67L36 47 71 68 102 58 154 76 219 56 242 65 277 43 300 62V96H0Z"
      />
      <path fill={sea ? '#255366' : '#693d3e'} d="M0 79Q62 74 120 79T300 77V110H0Z" />
      {sea &&
        Array.from({ length: 30 }, (_, i) => (
          <path
            key={i}
            stroke={i % 3 ? '#77adaf' : '#ffc677'}
            opacity=".7"
            d={`M${(i * 43) % 300} ${80 + ((i * 11) % 29)}h${6 + (i % 8) * 3}`}
          />
        ))}
      <g fill="#162431">
        {art === 'ship' && (
          <g transform="rotate(-19 145 69)">
            <path d="M33 64H260L245 85H57Z" />
            <path fill="#b9b5a0" d="M60 49H227V65H60Z" />
            {[80, 117, 154, 191].map((x) => (
              <g key={x} transform={`translate(${x} 0) skewX(8)`}>
                <rect y="24" width="15" height="25" fill="#c78342" />
                <rect y="21" width="15" height="7" />
              </g>
            ))}
            <path d="M49 64V18M240 64V17M49 23Q145 46 240 22" stroke="#102033" fill="none" />
            <path
              d="M68 55H218M68 61H218M56 71H235"
              stroke="#ffdb88"
              strokeWidth="2.5"
              strokeDasharray="4 4"
            />
          </g>
        )}
        {art === 'meteor' && (
          <>
            <path d="M123 53L248 0H300L127 61Z" fill="#ff9841" />
            <path d="M124 53L276 0 130 61Z" fill="#ffedac" />
            <circle cx="126" cy="57" r="15" fill="#ffcb75" opacity=".42" />
            <circle cx="126" cy="57" r="8" fill="#fff8d1" />
            <path d="M10 91Q63 90 75 76Q92 66 110 77Q121 76 125 52Q129 37 142 42L144 47 134 47Q131 81 116 88L115 104H107L104 90H84L80 103H73L73 87Z" />
            <path d="M190 86Q239 60 229 39Q233 61 250 73Q264 83 300 74V110H184Z" />
          </>
        )}
        {['volcano', 'ruins'].includes(art) && (
          <>
            <path d="M38 80L130 41H155L227 80Z" />
            <path d="M104 64L133 42 129 23 146 34 163 14 152 45 187 68 145 49Z" fill="#ff9a34" />
            <path
              d="M130 37C93 29 92 4 114 8Q118 -7 150 0C181 -8 207 2 192 20Q189 33 155 32L146 43Z"
              fill="#392937"
            />
            {art === 'ruins' && (
              <g>
                <path d="M0 30L93 49V57L0 41ZM190 58L300 19V33L190 65Z" />
                {[8, 38, 66, 209, 239, 273].map((x) => (
                  <rect key={x} x={x} y={x < 100 ? 39 + x / 5 : 56 - (x - 210) / 3} width="13" height="70" />
                ))}
              </g>
            )}
          </>
        )}
        {art === 'coast' && (
          <>
            <path d="M0 9L72 18 103 48 67 55 69 84 0 101Z" />
            <path stroke="#c98f57" strokeWidth="4" d="M0 32L74 37M0 46L70 49M0 58L59 64" />
            <path fill="#407164" d="M0 14L30 3 66 10 93 33 22 18 0 27Z" />
            <path d="M300 42Q210 53 216 100L300 110Z" />
          </>
        )}
        {art === 'stone' && (
          <>
            <path d="M40 99L76 79 107 76Q111 36 143 39L167 52Q176 40 190 56L192 66 181 73 211 88 236 100Z" />
            <path d="M111 70L142 44 158 56 137 53Z M149 75L175 55 188 62 173 61Z" fill="#897769" />
            <path stroke="#fff" strokeWidth="4" d="M0 81Q24 56 63 87T167 93T299 75" fill="none" />
          </>
        )}
        {art === 'city' && (
          <>
            {Array.from({ length: 12 }, (_, i) => (
              <g key={i} transform={`translate(${32 + i * 20} ${20 + ((i * 27) % 43)})`}>
                <path d="M0 64V9L13 0V64Z" />
                <path d="M4 13V60M9 14V60" stroke="#70ece1" strokeDasharray="2 3" />
              </g>
            ))}
            <path d="M8 75H290L259 88H43Z" />
            <path fill="none" stroke="#eee" strokeWidth="2" d="M5 74Q152 18 298 72" />
          </>
        )}
        {art === 'rocket' && (
          <>
            <path fill="#fff9d8" d="M139 48L105 110H198L156 48Z" />
            <path fill="#fb9b3a" d="M147 48L134 110H169L154 48Z" />
            <path d="M141 45Q139 19 150 5Q161 21 159 45L168 55 151 49 132 55Z" />
            <path d="M58 100V37H69V100M68 50H96" stroke="#182538" strokeWidth="5" />
          </>
        )}
        {art === 'mars' && (
          <>
            <path
              d="M32 91A80 65 0 0 1 192 91Z"
              fill="#6aafc8"
              opacity=".47"
              stroke="#c9fcff"
              strokeWidth="3"
            />
            <path d="M60 88V65H83V80H100V51H122V79H148V70H165V89Z" />
            <path fill="none" stroke="#ffda9d" strokeWidth="3" strokeDasharray="4 4" d="M70 83H159" />
          </>
        )}
        <path d={sea ? 'M0 87Q44 83 81 92T178 96T300 85V110H0Z' : 'M0 77Q60 104 131 94T300 80V110H0Z'} />
        {sea && (
          <path fill="none" stroke="#579499" d="M0 87Q44 83 81 92T178 96T300 85M14 97H67M204 103H241" />
        )}
      </g>
    </svg>
  );
}

export function TimeTravelPicker({
  selected,
  text,
  duration,
  onPick,
  onDuration,
  disabled,
}: {
  selected: string;
  text: string;
  duration: string;
  disabled: boolean;
  onPick: (id: string, text: string) => void;
  onDuration: (value: string) => void;
}) {
  const draws = useRef<Record<string, string[]>>({});
  const [surprise, setSurprise] = useState('');
  const [lastEra, setLastEra] = useState('Masa Lalu');
  const current = travelEvents.find((event) => event.id === selected);
  const [activeTab, setTab] = useState(text && !current ? 'Tulis Sendiri' : 'Masa Lalu');
  const tab = current ? (current.future ? 'Masa Depan' : 'Masa Lalu') : selected ? 'Masa Lalu' : activeTab;
  const custom = tab === 'Tulis Sendiri';
  const era = custom ? lastEra : tab;
  const visible = travelEvents.filter((e) => e.future === (era === 'Masa Depan'));
  const chip = (active: boolean) =>
    'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold transition-colors ' +
    (active ? 'bg-ink text-paper border-ink' : 'bg-white border-paper-line hover:border-ink');
  return (
    <fieldset className="min-w-0 space-y-4" disabled={disabled}>
      <legend className="font-semibold mb-2">Momen apa yang ingin kamu saksikan?</legend>
      <div className="flex gap-2 flex-wrap">
        {['Masa Lalu', 'Masa Depan', 'Kejutkan Saya', 'Tulis Sendiri'].map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={name === 'Kejutkan Saya' ? undefined : tab === name}
            className={chip(tab === name)}
            onClick={() => {
              if (name === tab) return;
              if (name === 'Kejutkan Saya') {
                const next = drawCard(visible, selected, draws.current[era]);
                if (!next) return;
                draws.current[era] = next.seen;
                setTab(era);
                setSurprise(next.card.id);
                onPick(next.card.id, '');
              } else {
                setLastEra(custom ? lastEra : tab);
                setSurprise('');
                setTab(name);
                onPick('', '');
              }
            }}
          >
            {name === 'Kejutkan Saya' ? (
              <Shuffle size={15} />
            ) : name === 'Tulis Sendiri' ? (
              <PenLine size={15} />
            ) : null}
            {name}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className="empty:hidden text-sm font-semibold text-ink">
        {current && surprise === selected && [current.place, current.era, current.peak].join(' · ')}
      </div>
      {custom ? (
        <label className="block text-sm font-semibold">
          Tempat, waktu, dan momen yang ingin kamu lihat
          <textarea
            className="mt-2 w-full rounded-xl border border-paper-line p-3 font-normal"
            rows={3}
            maxLength={350}
            placeholder="Contoh: Wilayah Jakarta tiga juta tahun lalu, ketika air laut surut"
            value={text}
            onChange={(e) => onPick('', e.target.value)}
          />
          <span className="block text-xs font-normal text-ink-secondary">
            Saat dibuat, kata kunci dicari di Wikipedia. Hindari data pribadi. Detail yang belum diketahui
            akan ditandai sebagai ilustrasi.
          </span>
        </label>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {visible.map((e) => (
            <button
              type="button"
              key={e.id}
              aria-pressed={selected === e.id}
              onClick={() => {
                setSurprise('');
                draws.current[era] = [...new Set([...(draws.current[era] || []), e.id])];
                onPick(e.id, '');
              }}
              className={
                'relative rounded-xl text-left overflow-hidden bg-white border flex flex-col transition-shadow hover:shadow-md ' +
                (selected === e.id ? 'border-ink ring-2 ring-ink' : 'border-paper-line')
              }
            >
              <Panorama art={e.art} />
              {selected === e.id && (
                <span className="absolute right-2 top-2 rounded-full p-1 bg-white">
                  <Check size={16} />
                </span>
              )}
              <span className="p-2.5 flex flex-col gap-1">
                <span className="text-xs text-ink-secondary">
                  {e.place} · {e.era}
                </span>
                <strong className="text-sm leading-snug">{e.peak}</strong>
              </span>
            </button>
          ))}
        </div>
      )}
      <div>
        <p className="text-sm font-semibold mb-2">Durasi video</p>
        <div className="flex flex-wrap gap-1.5 [&>button]:px-2">
          {travelDurations.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={duration === d}
              className={chip(duration === d)}
              onClick={() => onDuration(d)}
            >
              {d.slice(0, -1)} detik
            </button>
          ))}
        </div>
      </div>
    </fieldset>
  );
}
