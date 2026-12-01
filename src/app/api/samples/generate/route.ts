import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateSampleAgreement } from '@/ai/flows/generate-sample-agreement';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Agreement title is required.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await generateSampleAgreement({
      title: parsed.data.title,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'samples/generate');
  }
}
