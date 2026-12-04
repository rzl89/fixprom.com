export interface VisualStyleRegistryEntry {
  code: string;
  id: string;
  mcpId: string;
  label: string;
  name: string;
  category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
  description: string;
  promptKeywords: string;
  negativePrompt: string;
  mcpNegativePrompt: string;
  sampleImageUrl: string;
}

export interface FlowStoryboardStyleEntry {
  code: string;
  id: string;
  shortId: string;
  name: string;
  numberedName: string;
  category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
  description: string;
  promptKeywords: string;
  negative_prompt: string;
  negativePrompt: string;
  sampleImageUrl: string;
}

export const VISUAL_STYLES_REGISTRY: VisualStyleRegistryEntry[];
export const FLOWSTORYBOARD_STYLES_REGISTRY: FlowStoryboardStyleEntry[];
export function findVisualStyleEntry(idOrCode?: string): VisualStyleRegistryEntry;
