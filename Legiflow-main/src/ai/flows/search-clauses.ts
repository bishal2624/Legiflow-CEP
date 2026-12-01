'use server';
/**
 * @fileOverview Searches for clauses in a legal document based on a query.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const SearchClausesInputSchema = z.object({
  documentText: z
    .string()
    .describe('The full text of the legal document to search within.'),
  query: z.string().describe('The search query to find relevant clauses.'),
});
export type SearchClausesInput = z.infer<typeof SearchClausesInputSchema>;

const SearchClausesOutputSchema = z.object({
  clauses: z
    .array(z.string())
    .describe('A list of clauses that match the search query.'),
});
export type SearchClausesOutput = z.infer<typeof SearchClausesOutputSchema>;

export async function searchClauses(
  input: SearchClausesInput
): Promise<SearchClausesOutput> {
  requireGeminiApiKey();
  const rawDoc = input.documentText?.trim();
  const query = input.query?.trim();
  if (!rawDoc || !query) {
    throw new Error('Both document text and a search query are required.');
  }
  const { text } = prepareDocumentText(rawDoc);
  return searchClausesFlow({ documentText: text, query });
}

const prompt = ai.definePrompt({
  name: 'searchClausesPrompt',
  input: { schema: SearchClausesInputSchema },
  output: { schema: SearchClausesOutputSchema },
  prompt: `You are an AI legal assistant. Find and extract exact clauses or sections from the legal document below that are relevant to the user's search query (including semantic matches, e.g., searching "exit" should match "Termination" clauses).

Document:
{{{documentText}}}

Search Query:
{{{query}}}

Return the relevant clauses as an array of strings in "clauses". If no relevant clauses exist, return an empty array.`,
});

const searchClausesFlow = ai.defineFlow(
  {
    name: 'searchClausesFlow',
    inputSchema: SearchClausesInputSchema,
    outputSchema: SearchClausesOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback('searchClauses', async (model) => {
      const res = await prompt(input, { model });
      return res.output;
    });

    return {
      clauses: (output?.clauses ?? [])
        .map((c) => c.trim())
        .filter((c) => c.length > 0),
    };
  }
);
