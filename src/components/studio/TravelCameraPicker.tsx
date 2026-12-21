import type { CameraPerspectiveMode } from '@/types';

export const travelCameras = [
  ['auto', 'Campuran Vlog + POV', '3 panel wajah host, 6 panel dari matanya'],
  ['vlog_host', 'Vlog Host Handheld', 'Wajah host dan kejadian dalam satu bingkai'],
  ['first_person_pov', 'POV Mata Host', 'Lihat seluruh peristiwa dari mata host'],
] as const;

function Frame({ selfie, x }: { selfie: boolean; x: number }) {
  return (
    <svg x={x} width="160" height="84" viewBox="0 0 160 84">
      <path fill="#e9bb8d" d="M0 0h160v84H0z" />
      <circle cx="39" cy="33" r="17" fill="#ffedb1" />
      <path fill="#7d6363" d="M0 42L17 37 50 49 86 36 120 42 160 32V60H0Z" />
      <path fill="#26313d" d="M16 57L64 27 78 26 131 57Z" />
      <path fill="#fa8047" d="M40 43L64 25 76 25 100 40 72 30 60 37 65 29Z" />
      <path fill="#473943" d="M67 26Q58 16 41 17C24 16 21 6 30 0H108C133 21 79 11 75 26Z" />
      <path fill="#284c59" d="M0 53H160V84H0Z" />
      <path stroke="#8bbdbc" d="M0 62h57m4 6h39m-83 6h54m14-14h33" />
      {selfie ? (
        <g>
          <path fill="#17242f" d="M81 84Q91 60 113 58L136 58 160 72V84Z" />
          <path fill="#c7835d" d="M104 27L102 38 97 46 103 48Q103 62 115 60L116 65 130 56 137 26Z" />
          <path fill="#241f2b" d="M100 30Q100 8 129 14Q152 17 133 55L123 43 120 46 115 30Z" />
          <path stroke="#38242a" strokeWidth="2" d="M104 36l7-2m-6 5h4m-4 14h5" />
        </g>
      ) : (
        <g>
          <path stroke="#302a31" strokeWidth="6" d="M-5 70L166 62" />
          <path fill="#bb7e5f" d="M6 84L19 66Q20 57 29 61L41 65 39 69 29 68 42 74 34 78 29 84Z" />
          <path fill="#17242f" d="M0 84L10 71 27 84Z" />
        </g>
      )}
      <path fill="none" stroke="#fff8" d="M7 18V7H19M141 7H153V18M7 66V77H19M141 77H153V66" />
      <circle cx="15" cy="15" r="3" fill="#fb6242" />
    </svg>
  );
}
export function TravelCameraPicker({
  value,
  change,
  disabled,
}: {
  value: CameraPerspectiveMode;
  change: (m: CameraPerspectiveMode) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold mb-2">Gaya pengambilan video</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {travelCameras.map(([id, title, desc]) => (
          <button
            type="button"
            key={id}
            aria-pressed={value === id}
            onClick={() => change(id)}
            className="rounded-xl overflow-hidden border border-paper-line bg-white text-left flex sm:block items-center aria-pressed:ring-2 aria-pressed:ring-ink hover:border-ink cursor-pointer"
          >
            <svg
              aria-hidden="true"
              viewBox={id === 'auto' ? '0 0 322 84' : '0 0 160 84'}
              preserveAspectRatio="xMidYMid slice"
              className="w-28 h-20 sm:w-full sm:h-auto sm:aspect-[2.5] bg-ink shrink-0"
            >
              <Frame selfie={id !== 'first_person_pov'} x={0} />
              {id === 'auto' && <Frame selfie={false} x={162} />}
            </svg>
            <span className="block p-3">
              <strong className="text-sm block">
                {value === id ? '✓ ' : ''}
                {title}
              </strong>
              <span className="block text-xs text-ink-secondary mt-1">{desc}</span>
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
