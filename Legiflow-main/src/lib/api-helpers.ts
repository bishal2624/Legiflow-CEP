import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAiErrorDetails, redactSensitiveInfo } from '@/lib/ai-utils';
import { DocumentValidationError } from '@/lib/document-processor';

export async function parseJsonBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<
  { data: z.infer<T>; error?: never } | { data?: never; error: NextResponse }
> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      error: NextResponse.json(
        { error: 'Invalid JSON request body.' },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      error: NextResponse.json(
        {
          error: firstIssue?.message || 'Invalid request payload.',
          details: parsed.error.flatten(),
        },
        { status: 400 }
      ),
    };
  }

  return { data: parsed.data };
}

export function handleApiError(error: unknown, context: string): NextResponse {
  const rawMessage = error instanceof Error ? error.message : String(error);
  console.error(
    `[API Error - ${context}]:`,
    redactSensitiveInfo(rawMessage)
  );

  if (error instanceof DocumentValidationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  const { status, message } = getAiErrorDetails(error);
  return NextResponse.json({ error: message }, { status });
}
