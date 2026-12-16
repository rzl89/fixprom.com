// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('OpenAI Timeout Guard, Fluid Compute, Parallel Sharding & Key Sanitation', () => {
  it('enables Vercel Fluid Compute with 300s maxDuration for AI generation endpoints in vercel.json', () => {
    const vercelCfg = JSON.parse(readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8'));
    expect(vercelCfg.fluid).toBe(true);
    expect(vercelCfg.functions?.['api/generate.js']?.maxDuration).toBe(300);
    expect(vercelCfg.functions?.['api/v1-tools.js']?.maxDuration).toBe(300);
  });

  it('enforces 270s Fluid Compute budget, verbosity low, parallel idea sharding, and safe diagnostic logs in api/generate.js', () => {
    const generateSrc = readFileSync(resolve(process.cwd(), 'api/generate.js'), 'utf8');
    expect(generateSrc).toContain('OPENAI_BUDGET_MS = 270_000');
    expect(generateSrc).toContain("verbosity: 'low'");
    expect(generateSrc).toContain('Promise.allSettled');
    expect(generateSrc).toContain('OPENAI_TIMEOUT');
    expect(generateSrc).toContain('[openai] action=');
    expect(generateSrc).toContain('keySource');
    // Preserve invariant checks required by existing credit/language tests
    expect(generateSrc).toContain('const requiredIdeaCredits = count + extraIdeaCredits;');
    expect(generateSrc).toContain("effectiveIdeaDialogLanguage === 'mixed'");
  });

  it('strips openAiApiKey from persistent localStorage in sanitizeSettingsForLocalStorage and loadSettings', () => {
    const adminStoreSrc = readFileSync(resolve(process.cwd(), 'src/stores/admin-store.ts'), 'utf8');
    const sanitizeBlockMatch = adminStoreSrc.match(
      /function sanitizeSettingsForLocalStorage[\s\S]*?return\s*\{[\s\S]*?\};/
    );
    expect(sanitizeBlockMatch).not.toBeNull();
    expect(sanitizeBlockMatch![0]).toContain("openAiApiKey: ''");
    expect(adminStoreSrc).toContain("openAiApiKey: ''");
  });
});
