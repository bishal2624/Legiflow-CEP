import { NextResponse } from 'next/server';
import { z } from 'zod';
import { extractKeyTermsAndDates } from '@/ai/flows/extract-key-terms-and-dates';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  legalDocument: z
    .string()
    .trim()
    .min(10, 'Document text is required to extract key information.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await extractKeyTermsAndDates({
      legalDocument: parsed.data.legalDocument,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'ai/key-info');
  }
}
