import { GEMINI_PRIMARY_MODEL, getGeminiClient, isGeminiConfigured } from '../config/env.js';

export interface StructuredAIRequest {
  systemInstruction: string;
  input: unknown;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium';
  model?: string;
}

export interface AIProviderAdapter {
  readonly providerName: string;
  isConfigured(): boolean;
  generateStructuredJson<T = unknown>(req: StructuredAIRequest): Promise<T>;
}

/**
 * Provider-independent AI adapter backed by Google Gemini initially.
 * New routes and future providers (OpenAI, Anthropic, local) implement AIProviderAdapter.
 */
export const aiAdapter: AIProviderAdapter = {
  providerName: 'gemini',
  isConfigured: () => isGeminiConfigured(),
  async generateStructuredJson<T = unknown>(req: StructuredAIRequest): Promise<T> {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: req.model || GEMINI_PRIMARY_MODEL,
      system_instruction: req.systemInstruction,
      input: req.input as Parameters<typeof ai.interactions.create>[0]['input'],
      generation_config: { thinking_level: req.thinkingLevel ?? 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: req.schema,
      },
      store: false,
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      throw new Error('AI provider returned an empty response.');
    }
    return JSON.parse(raw) as T;
  },
};
