export declare const NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT: string;
export declare const NANO_BANANA_LICENSE: any;

export interface NanoBananaPromptOptions {
  tool: any;
  variantId?: string;
  userBrief?: string;
  aspectRatio?: string;
  referenceImages?: Array<{
    slotId: string;
    name?: string;
    dataUrl?: string;
  }>;
  promptOverride?: Partial<Record<'system' | 'template' | 'reference' | 'final', string>> | null;
}

export declare function buildNanoBananaPrompt(options?: NanoBananaPromptOptions): string;
export declare function buildNanoBananaExternalPrompt(
  options?: Omit<NanoBananaPromptOptions, 'referenceImages'> & { referenceImages?: never }
): string;
