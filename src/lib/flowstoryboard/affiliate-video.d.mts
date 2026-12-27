export function affiliateDirection(category: string, format?: string): string;
export function affiliateExclusions(category: string, format: string | undefined, negative: string): string;
export function applyAffiliateFormat(prompt: { negative_prompt?: string }, category: string, format?: string): void;
export function mirrorInstructions(text: string): string;
