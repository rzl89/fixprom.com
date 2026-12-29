export const animalHumanlikeTheme: Readonly<{id: string; name: string; nameEn: string; description: string; descriptionEn: string}>;
export function isAnimalHumanlike(categoryId?: string, subcategoryId?: string): boolean;
export function animalHumanlikeSelection(categoryId?: string, subcategoryId?: string, templateId?: string, topic?: string): string;
export const animalHumanlikeLock: string;
export const animalHumanlikeDirection: Readonly<{subject:string; beats:string[]; camera:string; voice:string; music:string; sound:string; trend:string; choices:string[]}>;
export const animalHumanlikePrompt: Readonly<{creativeFramework:string; hookStyle:string; visualGuidance:string; globalGuidance:string; customDirective:string}>;
