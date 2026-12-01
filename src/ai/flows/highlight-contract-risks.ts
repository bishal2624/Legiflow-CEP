'use server';

/**
 * @fileOverview Highlights potential risks and obligations within a legal document.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const HighlightContractRisksInputSchema = z.object({
  legalDocument: z.string().describe('The legal document to analyze.'),
});
export type HighlightContractRisksInput = z.infer<
  typeof HighlightContractRisksInputSchema
>;

const HighlightContractRisksOutputSchema = z.object({
  riskAssessment: z
    .array(
      z.object({
        clause: z.string().describe('The specific clause being assessed.'),
        riskLevel: z
          .enum(['High', 'Medium', 'Safe'])
          .describe('The risk level of the clause.'),
        obligation: z
          .string()
          .optional()
          .describe('Description of the obligation, if any.'),
        explanation: z
          .string()
          .describe(
            'Explanation of the risk level and obligation, referencing relevant laws or regulations where applicable.'
          ),
      })
    )
    .describe('An array of risk assessments for each clause in the document.'),
});
export type HighlightContractRisksOutput = z.infer<
  typeof HighlightContractRisksOutputSchema
>;

export async function highlightContractRisks(
  input: HighlightContractRisksInput
): Promise<HighlightContractRisksOutput> {
  requireGeminiApiKey();
  const rawText = input.legalDocument?.trim();
  if (!rawText) {
    throw new Error('Document text is required for risk analysis.');
  }
  const { text } = prepareDocumentText(rawText);
  return highlightContractRisksFlow({ legalDocument: text });
}

const prompt = ai.definePrompt({
  name: 'highlightContractRisksPrompt',
  input: { schema: HighlightContractRisksInputSchema },
  output: { schema: HighlightContractRisksOutputSchema },
  prompt: `You are an expert legal analyst with deep knowledge of contract law (including Indian Contract Act, 1872 and general commercial regulations). Analyze the following legal document and identify potential risks and obligations. For each key clause, assess its fairness and legal compliance, assign a riskLevel ("High", "Medium", or "Safe"), describe any obligation, and provide a clear explanation referencing applicable laws or legal principles.

Legal Document:
{{{legalDocument}}}

Return a JSON object containing "riskAssessment" as an array of objects with fields: clause, riskLevel, obligation, explanation.`,
});

const highlightContractRisksFlow = ai.defineFlow(
  {
    name: 'highlightContractRisksFlow',
    inputSchema: HighlightContractRisksInputSchema,
    outputSchema: HighlightContractRisksOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      'highlightContractRisks',
      async (model) => {
        const res = await prompt(input, { model });
        return res.output;
      }
    );

    if (!output?.riskAssessment || output.riskAssessment.length === 0) {
      throw new Error('No risk assessment items were returned by the AI model.');
    }
    return output;
  }
);
