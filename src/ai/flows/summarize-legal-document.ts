'use server';
/**
 * @fileOverview Summarizes legal documents or individual clauses into plain language.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const SummarizeLegalDocumentInputSchema = z.object({
  legalDocument: z
    .string()
    .describe('The legal document to summarize, in plain text.'),
});
export type SummarizeLegalDocumentInput = z.infer<
  typeof SummarizeLegalDocumentInputSchema
>;

const SummarizeLegalDocumentOutputSchema = z.object({
  summary: z
    .string()
    .describe('A plain language summary of the legal document.'),
});
export type SummarizeLegalDocumentOutput = z.infer<
  typeof SummarizeLegalDocumentOutputSchema
>;

export async function summarizeLegalDocument(
  input: SummarizeLegalDocumentInput
): Promise<SummarizeLegalDocumentOutput> {
  requireGeminiApiKey();
  const rawText = input.legalDocument?.trim();
  if (!rawText) {
    throw new Error('Cannot summarize empty legal text.');
  }
  const { text } = prepareDocumentText(rawText);
  return summarizeLegalDocumentFlow({ legalDocument: text });
}

const prompt = ai.definePrompt({
  name: 'summarizeLegalDocumentPrompt',
  input: { schema: SummarizeLegalDocumentInputSchema },
  output: { schema: SummarizeLegalDocumentOutputSchema },
  prompt: `You are an expert legal professional skilled at summarizing complex legal text into plain, easy-to-understand language. Rewrite the following legal text into everyday simple English, focusing on clarity, accuracy, obligations, and practical impact.

Legal Text:
{{{legalDocument}}}`,
});

const summarizeLegalDocumentFlow = ai.defineFlow(
  {
    name: 'summarizeLegalDocumentFlow',
    inputSchema: SummarizeLegalDocumentInputSchema,
    outputSchema: SummarizeLegalDocumentOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      'summarizeLegalDocument',
      async (model) => {
        const res = await prompt(input, { model });
        return res.output;
      }
    );

    const summary = output?.summary?.trim();
    if (!summary) {
      throw new Error('The AI model returned an empty summary.');
    }
    return { summary };
  }
);
