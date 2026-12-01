import { NextResponse } from 'next/server';
import { z } from 'zod';
import { searchClauses } from '@/ai/flows/search-clauses';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Schema = z.object({
  documentText: z
    .string()
    .trim()
    .min(10, 'Document text must be at least 10 characters long.'),
  query: z
    .string()
    .trim()
    .min(2, 'Please enter a search query.'),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  try {
    const result = await searchClauses({
      documentText: parsed.data.documentText,
      query: parsed.data.query,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error, 'ai/search-clauses');
  }
}
