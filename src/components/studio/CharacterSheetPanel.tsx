import { Button } from '@/components/ui';
import type { CharacterSheetExport } from '@/lib/flowstoryboard/character-sheet-export.mjs';

interface Props {
  sheets: CharacterSheetExport;
  english?: boolean;
  copiedKey?: string | null;
  onCopy: (key: string, text: string, label: string) => void;
}

export function CharacterSheetPanel({sheets, english=false, copiedKey, onCopy}:Props) {
  const t=(id:string,en:string)=>english?en:id;
  return (
    <details className="rounded-xl border border-paper-line bg-white p-3 sm:p-4">
      <summary className="cursor-pointer text-sm font-bold text-ink flex flex-wrap items-center justify-between gap-2">
        <span>Character Sheet {sheets.items.length ? '('+sheets.items.length+')' : ''}</span>
        <span className="text-[11px] font-semibold text-ink-secondary">{t('Prompt · 0 kredit tambahan','Prompts · no extra credits')}</span>
      </summary>
      <div className="pt-3 space-y-3">
        {sheets.items.length === 0 ? (
          <p className="text-xs text-ink-secondary">{t('Tidak ada karakter atau subjek berulang dengan identitas visual yang perlu dikunci pada storyboard ini.','There is no recurring character or subject with an established visual identity to lock in this storyboard.')}</p>
        ): <>
          <p className="text-xs text-ink-secondary">{t('Salin setiap prompt ke generator gambar pilihan Anda. Lembar ini hanya referensi konsistensi, bukan panel video. Fixprom tidak merender gambar saat membuka atau menyalin prompt.','Copy each prompt into your preferred image generator. This sheet is a consistency reference, not a video panel. Fixprom does not render images when opening or copying prompts.')}</p>
          {sheets.series && <p className="text-xs font-semibold text-ink">{t('Pakai kembali Character Sheet yang sudah disetujui untuk pemeran yang sama di seluruh episode.','Reuse approved character sheets for the same cast across episodes.')}</p>}
          <div><Button variant="secondary" size="sm" onClick={()=>onCopy('character_sheet_all',sheets.copyAllText,'Character Sheet')}>
              {copiedKey==='character_sheet_all'?t('Tersalin!','Copied!'):t('Salin semua prompt','Copy all prompts')}
          </Button></div>
          {sheets.items.map(item=>(
            <details key={item.index} className="rounded-lg border border-paper-line p-3">
              <summary className="cursor-pointer text-xs font-semibold text-ink">{item.index}. {item.characterName} · {item.role}</summary>
              <div className="pt-2 space-y-2">
                {item.hasPhotoLock && <p className="text-[11px] text-ink-secondary">{t('Lampirkan hanya foto referensi milik tokoh ini.','Attach only this character’s matching reference photo.')}</p>}
                <Button variant="secondary" size="sm" onClick={()=>onCopy('character_sheet_'+item.index,item.promptText,'Character Sheet '+item.characterName)}>
                  {copiedKey==='character_sheet_'+item.index?t('Tersalin!','Copied!'):t('Salin prompt','Copy prompt')}
                </Button>
                <pre className="rounded-lg bg-[#161513] text-[#f3efe6] p-3 text-xs whitespace-pre-wrap break-words max-h-64 overflow-auto">{item.promptText}</pre>
              </div>
            </details>
          ))}
        </>}
      </div>
    </details>
  );
}
