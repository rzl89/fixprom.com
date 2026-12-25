import type { Call } from '../usage-report';

export function identifier(value: unknown): string | null;
export function reportedUsage(body: unknown): Pick<Call,
  'actual_model' | 'image_model' | 'input_tokens' | 'cached_tokens' | 'output_tokens' | 'total_tokens' | 'images'
>;
export function createMeter(db: { from(name: string): unknown }, userId: string | null | undefined, feature: string, category?: string): {
  actionId: string;
  category: string | null;
  blocked: boolean;
  dispatchedCount: number;
  assertRecorded(): void;
  fetchFor(source: string, phase: string, fallbackKey?: string): typeof fetch;
};
