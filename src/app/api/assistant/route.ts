import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assistantChat } from '@/ai/flows/assistant-chat';
import { hasGeminiApiKey } from '@/lib/ai-utils';
import { handleApiError, parseJsonBody } from '@/lib/api-helpers';
import { mockCases, mockDocuments } from '@/lib/assistant-data';

export const runtime = 'nodejs';
export const maxDuration = 45;

const Schema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional(),
});

function buildWorkspaceContext(): string {
  const casesText = mockCases
    .map(
      (c) =>
        `- ${c.title} (${c.id}): Status=${c.status}, LastActivity=${c.lastActivity}${
          c.nextHearing ? `, NextHearing=${c.nextHearing}` : ''
        }`
    )
    .join('\n');

  const docsText = mockDocuments
    .map((d) => `- ${d.name} (${d.id}), Uploaded=${d.dateUploaded}`)
    .join('\n');

  return `Cases:\n${casesText}\n\nDocuments:\n${docsText}`;
}

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, Schema);
  if (parsed.error) return parsed.error;

  if (!hasGeminiApiKey()) {
    return NextResponse.json({
      reply: null,
      fallback: true,
    });
  }

  try {
    const result = await assistantChat({
      message: parsed.data.message,
      history: parsed.data.history,
      workspaceContext: buildWorkspaceContext(),
    });
    return NextResponse.json({ reply: result.reply, fallback: false });
  } catch (error) {
    return handleApiError(error, 'assistant');
  }
}
