// @ts-nocheck
import { describe, it, expect, beforeEach } from 'vitest';
import {
  LLM_CONFIG_SETTINGS_KEY,
  DEFAULT_LLM_CONFIG,
  normalizeLlmConfig,
  resolveImageEditFidelity,
  buildLlmSamplingParams,
  clearLlmConfigCache,
  fetchLlmConfig,
} from '../lib/flowstoryboard/llm-config.mjs';

describe('Centralized LLM & Vision Config (llm-config.mjs)', () => {
  beforeEach(() => {
    clearLlmConfigCache();
  });

  it('normalizes defaults and clamps temperatures safely', () => {
    expect(normalizeLlmConfig()).toEqual(DEFAULT_LLM_CONFIG);

    expect(
      normalizeLlmConfig({
        defaultModel: '  gpt-4o ',
        temperature: 2.5,
        visionTemperature: -0.3,
        visionReasoningEffort: 'LOW',
      })
    ).toEqual({
      defaultModel: 'gpt-4o',
      geminiImageModel: 'gemini-3.1-flash-lite-image',
      temperature: 2,
      visionTemperature: 0,
      visionReasoningEffort: 'low',
      enablePromptCaching: true,
    });

    expect(
      normalizeLlmConfig({
        visionTemperature: 0.254,
        visionReasoningEffort: 'invalid',
      })
    ).toEqual({
      defaultModel: 'gpt-6.1-terra',
      geminiImageModel: 'gemini-3.1-flash-lite-image',
      temperature: 0.9,
      visionTemperature: 0.25,
      visionReasoningEffort: 'none',
      enablePromptCaching: true,
    });
  });

  it('maps visionTemperature <= 0.35 to input_fidelity: high and > 0.35 to low', () => {
    expect(resolveImageEditFidelity(0.1)).toBe('high');
    expect(resolveImageEditFidelity(0.15)).toBe('high');
    expect(resolveImageEditFidelity(0.35)).toBe('high');
    expect(resolveImageEditFidelity(0.4)).toBe('low');
    expect(resolveImageEditFidelity(0.8)).toBe('low');
  });

  it('builds OpenAI compliant sampling params for gpt-6.1-terra with and without vision images', () => {
    // Vision attached + reasoning 'none' => reasoning_effort: 'none' + temperature: visionTemperature
    expect(
      buildLlmSamplingParams({
        model: 'gpt-6.1-terra',
        hasVisionImages: true,
        llmConfig: { visionTemperature: 0.1, visionReasoningEffort: 'none' },
        apiSurface: 'chat',
      })
    ).toEqual({
      reasoning_effort: 'none',
      temperature: 0.1,
    });

    // Responses API shape
    expect(
      buildLlmSamplingParams({
        model: 'gpt-6.1-terra',
        hasVisionImages: true,
        llmConfig: { visionTemperature: 0.2, visionReasoningEffort: 'none' },
        apiSurface: 'responses',
      })
    ).toEqual({
      reasoning: { effort: 'none' },
      temperature: 0.2,
    });

    // Vision attached + reasoning 'low' => omits temperature per OpenAI GPT-6 rule
    const lowReasoning = buildLlmSamplingParams({
      model: 'gpt-6.1-terra',
      hasVisionImages: true,
      llmConfig: { visionTemperature: 0.15, visionReasoningEffort: 'low' },
      apiSurface: 'chat',
    });
    expect(lowReasoning).toEqual({ reasoning_effort: 'low' });
    expect('temperature' in lowReasoning).toBe(false);

    // Pure reasoning models ignore temperature even when vision images exist
    const lunaParams = buildLlmSamplingParams({
      model: 'gpt-6-luna',
      hasVisionImages: true,
      llmConfig: { visionTemperature: 0.1, visionReasoningEffort: 'none' },
      apiSurface: 'chat',
    });
    expect(lunaParams).toEqual({ reasoning_effort: 'medium' });
    expect('temperature' in lunaParams).toBe(false);

    // Text-only gpt-6.1-terra uses reasoning_effort: 'none' + temperature from Admin Panel
    expect(
      buildLlmSamplingParams({
        model: 'gpt-6.1-terra',
        temperature: 0.9,
        hasVisionImages: false,
        llmConfig: { defaultModel: 'gpt-6.1-terra', temperature: 0.9 },
        apiSurface: 'chat',
      })
    ).toEqual({
      reasoning_effort: 'none',
      temperature: 0.9,
    });

    expect(
      buildLlmSamplingParams({
        model: 'gpt-6.1-terra',
        temperature: 0.75,
        hasVisionImages: false,
        llmConfig: { defaultModel: 'gpt-6.1-terra', temperature: 0.8 },
        apiSurface: 'responses',
      })
    ).toEqual({
      reasoning: { effort: 'none' },
      temperature: 0.75,
    });

    // Non-reasoning fallback model (if manually chosen) uses visionTemperature when vision images exist
    expect(
      buildLlmSamplingParams({
        model: 'gpt-4o',
        temperature: 0.8,
        hasVisionImages: true,
        llmConfig: { visionTemperature: 0.12 },
        apiSurface: 'chat',
      })
    ).toEqual({ temperature: 0.12 });
  });

  it('fetches and normalizes llm_config from Supabase system_settings and falls back safely', async () => {
    const fakeSupabase = {
      from: (table) => ({
        select: () => ({
          eq: (col, key) => ({
            maybeSingle: async () => {
              expect(table).toBe('system_settings');
              expect(col).toBe('key');
              expect(key).toBe(LLM_CONFIG_SETTINGS_KEY);
              return {
                data: {
                  value: {
                    defaultModel: 'gpt-6.1-terra',
                    temperature: 0.85,
                    visionTemperature: 0.1,
                    visionReasoningEffort: 'none',
                  },
                },
                error: null,
              };
            },
          }),
        }),
      }),
    };

    const cfg = await fetchLlmConfig(fakeSupabase);
    expect(cfg).toEqual({
      defaultModel: 'gpt-6.1-terra',
      geminiImageModel: 'gemini-3.1-flash-lite-image',
      temperature: 0.85,
      visionTemperature: 0.1,
      visionReasoningEffort: 'none',
      enablePromptCaching: true,
    });

    clearLlmConfigCache();
    expect(await fetchLlmConfig(null)).toEqual(DEFAULT_LLM_CONFIG);
  });
});
