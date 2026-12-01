import { NextResponse } from 'next/server';
import { z } from 'zod';
import { parseUploadedDocument } from '@/ai/flows/parse-uploaded-document';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  documentText: z
    .string()
    .trim()
    .min(10, 'Document text must be at least 10 characters long.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await parseUploadedDocument({
      documentText: parsed.data.documentText,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'ai/parse');
  }
}
