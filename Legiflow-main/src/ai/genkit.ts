import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';

export function normalizeGeminiModel(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return 'googleai/gemini-3.8-flash';
  return trimmed.startsWith('googleai/') ? trimmed : `googleai/${trimmed}`;
}

export const DEFAULT_GEMINI_MODEL = normalizeGeminiModel(
  process.env.GEMINI_MODEL
);

const DEFAULT_FALLBACK_LIST = [
  'googleai/gemini-3.5-flash-lite',
  'googleai/gemini-3.1-flash-lite',
  'googleai/gemini-flash-lite-latest',
  'googleai/gemini-3.7-flash',
  'googleai/gemini-3.5-flash',
];

export function getAiModelChain(): string[] {
  const envFallbacks = process.env.GEMINI_FALLBACK_MODELS
    ? process.env.GEMINI_FALLBACK_MODELS.split(',')
        .map((m) => m.trim())
        .filter(Boolean)
        .map(normalizeGeminiModel)
    : DEFAULT_FALLBACK_LIST;

  return Array.from(new Set([DEFAULT_GEMINI_MODEL, ...envFallbacks]));
}

export const ai = genkit({
  plugins: [googleAI()],
  model: DEFAULT_GEMINI_MODEL,
});
