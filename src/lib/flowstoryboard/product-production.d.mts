export const productModes: Record<string, string>;
export function productFields(categoryId: string): Array<{
  id: string;
  label: string;
  options: Array<{ id: string; label: string }>;
}>;
export function productPlan(
  categoryId: string,
  answers: Record<string, string>,
): {
  instructions: string;
  mode: string;
  settings: Record<string, string>;
  duration: number;
  panelCount: number;
  segments: Array<{
    start: number;
    end: number;
    max_spoken_words: number;
    shots: Array<{ panel: number; beat: string }>;
  }>;
};
export function productDraft(
  plan: ReturnType<typeof productPlan>,
  productName: string,
  benefits: string,
): {
  productName: string;
  mode: string;
  duration: number;
  settings: Record<string, string>;
  timeline: Array<{
    start: number;
    end: number;
    prompt: string;
    max_spoken_words: number;
    actions: Array<{ from: number; to: number; panel: number; action: string; framing: string }>;
  }>;
};
