type Source = { title: string; url: string; text: string };
export function researchTravel(topic: string): Promise<Source[]>;
export function researchBrief(topic: string, refs: Source[]): string;
