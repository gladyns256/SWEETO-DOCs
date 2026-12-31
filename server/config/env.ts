import { GoogleGenAI } from '@google/genai';

/**
 * Strip accidental surrounding quotes and whitespace from environment variables
 * (common when pasting secrets into hosting dashboards like Vercel).
 */
export function cleanEnvValue(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']+|["']+$/g, '').trim();
}

export const GEMINI_PRIMARY_MODEL = 'gemini-3.5-flash-lite';

export function isGeminiConfigured(): boolean {
  return cleanEnvValue(process.env.GEMINI_API_KEY).length > 0;
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = cleanEnvValue(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}
