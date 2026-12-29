import type { Project, Scene, CharacterBible, StoryboardImagePromptJSON, StoryboardVideoPromptJSON } from '../../types';
export function scriptText(project:Project,production?:boolean):string;
export function dramaLock(characters:CharacterBible[],fallback?:string):string;
export function dramaImage(image:StoryboardImagePromptJSON,scenes:Scene[],characters:CharacterBible[]):StoryboardImagePromptJSON;
export function dramaVideo(base:StoryboardVideoPromptJSON,scenes:Scene[],characters?:CharacterBible[]):StoryboardVideoPromptJSON;
export function validateDrama(video:StoryboardVideoPromptJSON,scenes?:Scene[],characters?:CharacterBible[]):{
  words:number; budget:{seconds:number;minWords:number;maxWords:number;ceiling:number};
  wordStatus:'below'|'within'|'above'|'overLimit';
  panels:number; shots:number; turns:number; speakers:number; timelineValid:boolean; dialogueValid:boolean; timing:boolean; issues:string[];
  cues:Array<{panel:number;shot:number;speaker:string;start:number|null;end:number|null}>;
};
