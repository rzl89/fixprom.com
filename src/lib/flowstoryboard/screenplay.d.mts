import type { Scene, CharacterBible } from '../../types';
export function formatScript(input: {
  title:string; episode:number; total:number; seconds:number; characters:CharacterBible[]; scenes:Scene[];
}): string;
