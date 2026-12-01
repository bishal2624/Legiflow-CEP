import { NextResponse } from 'next/server';
import { z } from 'zod';
import { summarizeLegalDocument } from '@/ai/flows/summarize-legal-document';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  legalDocument: z
    .string()
    .trim()
    .min(1, 'Legal text is required for summarization.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await summarizeLegalDocument({
      legalDocument: parsed.data.legalDocument,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'ai/summarize');
  }
}
