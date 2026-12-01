'use server';
/**
 * @fileOverview Extracts key terms, dates, parties, and financial amounts from a legal document.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const ExtractKeyTermsAndDatesInputSchema = z.object({
  legalDocument: z
    .string()
    .describe('The legal document from which to extract key terms and dates.'),
});
export type ExtractKeyTermsAndDatesInput = z.infer<
  typeof ExtractKeyTermsAndDatesInputSchema
>;

const ExtractKeyTermsAndDatesOutputSchema = z.object({
  timeline: z
    .array(
      z.object({
        date: z.string().describe('The date or timeframe of the event.'),
        description: z.string().describe('The description of the event.'),
      })
    )
    .describe('A timeline of key dates and events.'),
  keyTerms: z
    .array(z.string())
    .describe('A list of key terms extracted from the document.'),
  parties: z
    .array(z.string())
    .describe('A list of parties involved in the document.'),
  financialAmounts: z
    .array(z.string())
    .describe('A list of financial amounts mentioned in the document.'),
});
export type ExtractKeyTermsAndDatesOutput = z.infer<
  typeof ExtractKeyTermsAndDatesOutputSchema
>;

export async function extractKeyTermsAndDates(
  input: ExtractKeyTermsAndDatesInput
): Promise<ExtractKeyTermsAndDatesOutput> {
  requireGeminiApiKey();
  const rawText = input.legalDocument?.trim();
  if (!rawText) {
    throw new Error('Document text is required to extract key information.');
  }
  const { text } = prepareDocumentText(rawText);
  return extractKeyTermsAndDatesFlow({ legalDocument: text });
}

const prompt = ai.definePrompt({
  name: 'extractKeyTermsAndDatesPrompt',
  input: { schema: ExtractKeyTermsAndDatesInputSchema },
  output: { schema: ExtractKeyTermsAndDatesOutputSchema },
  prompt: `You are an expert legal assistant. Your job is to extract structured key information from legal documents.

From the legal document below, extract:
- timeline: Key dates, deadlines, notice periods, renewal terms, and effective dates (each with "date" and "description").
- keyTerms: Important legal concepts, defined terms, obligations, and governing law/jurisdiction terms.
- parties: All named or placeholder parties involved in the agreement.
- financialAmounts: All monetary figures, fees, rent, deposits, penalties, salaries, or percentages mentioned.

If any category has no items in the document, return an empty array for that category.

Legal Document:
{{{legalDocument}}}`,
});

const extractKeyTermsAndDatesFlow = ai.defineFlow(
  {
    name: 'extractKeyTermsAndDatesFlow',
    inputSchema: ExtractKeyTermsAndDatesInputSchema,
    outputSchema: ExtractKeyTermsAndDatesOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      'extractKeyTermsAndDates',
      async (model) => {
        const res = await prompt(input, { model });
        return res.output;
      }
    );

    if (!output) {
      throw new Error('AI failed to extract key terms and dates.');
    }
    return {
      timeline: output.timeline ?? [],
      keyTerms: output.keyTerms ?? [],
      parties: output.parties ?? [],
      financialAmounts: output.financialAmounts ?? [],
    };
  }
);
