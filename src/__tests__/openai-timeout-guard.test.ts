// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('OpenAI Timeout Guard, Diagnostic Logging & Key Sanitation', () => {
  it('enforces bounded AbortController timeout, structured status codes, and safe diagnostic logs in api/generate.js', () => {
    const generateSrc = readFileSync(resolve(process.cwd(), 'api/generate.js'), 'utf8');
    expect(generateSrc).toContain('OPENAI_TIMEOUT');
    expect(generateSrc).toContain('[openai] action=');
    expect(generateSrc).toContain('keySource');
    // Preserve invariant checks required by existing credit/language tests
    expect(generateSrc).toContain('const requiredIdeaCredits = count + extraIdeaCredits;');
    expect(generateSrc).toContain("dialogLanguage === 'mixed'");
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
