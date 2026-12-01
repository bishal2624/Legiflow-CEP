'use server';

/**
 * @fileOverview Extracts text from scanned PDFs and document images via Gemini multimodal OCR.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  AiUnprocessableError,
  executeWithAiFallback,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const OcrDocumentInputSchema = z.object({
  dataUrl: z
    .string()
    .describe('Base64 data URI of the scanned PDF or image document.'),
  mimeType: z
    .string()
    .describe(
      'MIME type of the file (e.g., application/pdf, image/png, image/jpeg).'
    ),
  fileName: z.string().optional().describe('Original file name for context.'),
});
export type OcrDocumentInput = z.infer<typeof OcrDocumentInputSchema>;

const OcrDocumentOutputSchema = z.object({
  extractedText: z
    .string()
    .describe('Verbatim plain text transcribed from the document.'),
});
export type OcrDocumentOutput = z.infer<typeof OcrDocumentOutputSchema>;

export async function ocrDocument(
  input: OcrDocumentInput
): Promise<OcrDocumentOutput> {
  requireGeminiApiKey();

  if (!input.dataUrl?.startsWith('data:')) {
    throw new AiUnprocessableError('Invalid document data URI for OCR.');
  }

  return ocrDocumentFlow(input);
}

const ocrDocumentFlow = ai.defineFlow(
  {
    name: 'ocrDocumentFlow',
    inputSchema: OcrDocumentInputSchema,
    outputSchema: OcrDocumentOutputSchema,
  },
  async ({ dataUrl, mimeType, fileName }) => {
    const output = await executeWithAiFallback(
      'ocrDocument',
      async (model) => {
        const response = await ai.generate({
          model,
          prompt: [
            {
              media: {
                url: dataUrl,
                contentType: mimeType,
              },
            },
            {
              text: `You are a precise legal OCR transcription engine. Transcribe ALL readable text from this ${
                fileName ? `file (${fileName})` : 'document'
              } verbatim, preserving clause numbers, headings, dates, amounts, and paragraph breaks. Do not summarize or invent missing text. If no readable text exists in the document, return an empty string.`,
            },
          ],
          output: {
            schema: OcrDocumentOutputSchema,
          },
        });
        return response.output;
      },
      { perAttemptTimeoutMs: 25_000 }
    );

    const extractedText = output?.extractedText?.trim() ?? '';
    if (!extractedText) {
      throw new AiUnprocessableError(
        'OCR could not detect readable text in this file. Please ensure the scan or image is clear and legible.'
      );
    }

    return { extractedText };
  }
);
