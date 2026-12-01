import { NextResponse } from 'next/server';
import { z } from 'zod';
import { answerContractQuestion } from '@/ai/flows/answer-contract-questions';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  contractText: z
    .string()
    .trim()
    .min(10, 'Contract text is required.'),
  question: z
    .string()
    .trim()
    .min(2, 'Please enter a question about the contract.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await answerContractQuestion({
      contractText: parsed.data.contractText,
      question: parsed.data.question,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'ai/qa');
  }
}
