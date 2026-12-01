'use server';
/**
 * @fileOverview Answers specific user questions about a legal contract.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import {
  executeWithAiFallback,
  prepareDocumentText,
  requireGeminiApiKey,
} from '@/lib/ai-utils';

const AnswerContractQuestionInputSchema = z.object({
  contractText: z
    .string()
    .describe('The complete text of the legal contract to analyze.'),
  question: z.string().describe('The specific question about the contract.'),
});
export type AnswerContractQuestionInput = z.infer<
  typeof AnswerContractQuestionInputSchema
>;

const AnswerContractQuestionOutputSchema = z.object({
  answer: z
    .string()
    .describe(
      'A clear and concise answer to the question, in plain language.'
    ),
  confidence: z
    .number()
    .describe(
      'A confidence score (0-1) indicating the certainty of the answer.'
    ),
  sources: z
    .array(z.string())
    .describe(
      'Specific clauses or sections of the contract that support the answer.'
    ),
});
export type AnswerContractQuestionOutput = z.infer<
  typeof AnswerContractQuestionOutputSchema
>;

export async function answerContractQuestion(
  input: AnswerContractQuestionInput
): Promise<AnswerContractQuestionOutput> {
  requireGeminiApiKey();
  const rawContract = input.contractText?.trim();
  const question = input.question?.trim();
  if (!rawContract || !question) {
    throw new Error('Both contract text and a question are required.');
  }
  const { text } = prepareDocumentText(rawContract);
  return answerContractQuestionFlow({ contractText: text, question });
}

const answerContractQuestionPrompt = ai.definePrompt({
  name: 'answerContractQuestionPrompt',
  input: { schema: AnswerContractQuestionInputSchema },
  output: { schema: AnswerContractQuestionOutputSchema },
  prompt: `You are an AI legal assistant with expertise in contract law and relevant government regulations.

Given the following legal contract and a question, provide a clear and concise answer in plain language. Incorporate relevant legal principles where helpful, provide a confidence score strictly between 0 and 1 (e.g. 0.85), and cite exact clauses or excerpts from the contract in "sources". If the contract does not address the question, state that clearly and set confidence accordingly.

Contract:
{{{contractText}}}

Question:
{{{question}}}`,
});

const answerContractQuestionFlow = ai.defineFlow(
  {
    name: 'answerContractQuestionFlow',
    inputSchema: AnswerContractQuestionInputSchema,
    outputSchema: AnswerContractQuestionOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      'answerContractQuestion',
      async (model) => {
        const res = await answerContractQuestionPrompt(input, { model });
        return res.output;
      }
    );

    if (!output?.answer) {
      throw new Error('AI failed to generate an answer for this question.');
    }
    const rawConf =
      typeof output.confidence === 'number' ? output.confidence : 0.7;
    const normalizedConf = rawConf > 1 ? rawConf / 100 : rawConf;
    return {
      answer: output.answer.trim(),
      confidence: Math.max(0, Math.min(1, normalizedConf)),
      sources: output.sources ?? [],
    };
  }
);
