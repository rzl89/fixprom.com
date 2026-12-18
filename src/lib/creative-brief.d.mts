export const episodeOptions: number[];
export const choices: Record<string, string[]>;
export const profiles: Record<string, string[]>;
export function fieldsFor(id: string): string[];
export function suggestFields(id: string, text: string): Record<string, string>;
export function compileBrief(
  id: string,
  input?: { values?: Record<string, string>; locks?: string[]; vary?: boolean },
  topic?: string,
): {
  values: Record<string, string>;
  locks: string[];
  summary: string;
  audience: string;
  text: string;
};
