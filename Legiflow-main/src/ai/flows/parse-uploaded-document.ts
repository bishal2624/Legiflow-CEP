'use server';

/**
 * @fileOverview Parses uploaded legal documents into individual clauses using AI.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const ParseUploadedDocumentInputSchema = z.object({
  documentText: z
    .string()
    .describe('The text content of the legal document to be parsed.'),
});
export type ParseUploadedDocumentInput = z.infer<
  typeof ParseUploadedDocumentInputSchema
>;

const ParseUploadedDocumentOutputSchema = z.object({
  clauses: z
    .array(z.string())
    .describe('An array of individual clauses extracted from the document.'),
});
export type ParseUploadedDocumentOutput = z.infer<
  typeof ParseUploadedDocumentOutputSchema
>;

export async function parseUploadedDocument(
  input: ParseUploadedDocumentInput
): Promise<ParseUploadedDocumentOutput> {
  requireGeminiApiKey();
  const rawText = input.documentText?.trim();
  if (!rawText || rawText.length < 10) {
    throw new Error(
      'Document text is too short or empty. Please provide at least 10 characters of legal text.'
    );
  }
  const { text } = prepareDocumentText(rawText);
  return parseUploadedDocumentFlow({ documentText: text });
}

const prompt = ai.definePrompt({
  name: 'parseUploadedDocumentPrompt',
  input: { schema: ParseUploadedDocumentInputSchema },
  output: { schema: ParseUploadedDocumentOutputSchema },
  prompt: `You are a legal expert skilled at parsing legal documents into individual clauses.

Please parse the following legal document into individual clauses. Each clause should be a separate string in the array.
A clause is a distinct section, paragraph, or provision within a legal document. Clauses are typically numbered or lettered, but they can also be unnumbered paragraphs that deal with a specific topic.

Analyze the structure of the document and split it into a list of complete clauses. Do not omit important provisions or combine unrelated sections.

Document:
{{{documentText}}}

Return the clauses as a JSON object with a "clauses" array of strings.`,
});

const parseUploadedDocumentFlow = ai.defineFlow(
  {
    name: 'parseUploadedDocumentFlow',
    inputSchema: ParseUploadedDocumentInputSchema,
    outputSchema: ParseUploadedDocumentOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      'parseUploadedDocument',
      async (model) => {
        const res = await prompt(input, { model });
        return res.output;
      }
    );

    const clauses = (output?.clauses ?? [])
      .map((clause) => clause.trim())
      .filter((clause) => clause.length > 0);

    if (clauses.length === 0) {
      throw new Error(
        'No legal clauses could be extracted from the provided document.'
      );
    }

    return { clauses };
  }
);
