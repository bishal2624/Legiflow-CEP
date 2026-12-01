'use server';

/**
 * @fileOverview AI-powered Smart Assistant chat flow for LegiFlow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { executeWithAiFallback, requireGeminiApiKey } from '@/lib/ai-utils';

const AssistantChatInputSchema = z.object({
  message: z.string().describe('The user message or legal question.'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional()
    .describe('Recent conversation history.'),
  workspaceContext: z
    .string()
    .optional()
    .describe('Summary of user cases, documents, and recent activity.'),
});
export type AssistantChatInput = z.infer<typeof AssistantChatInputSchema>;

const AssistantChatOutputSchema = z.object({
  reply: z.string().describe('Helpful, markdown-formatted response.'),
});
export type AssistantChatOutput = z.infer<typeof AssistantChatOutputSchema>;

export async function assistantChat(
  input: AssistantChatInput
): Promise<AssistantChatOutput> {
  requireGeminiApiKey();
  if (!input.message?.trim()) {
    throw new Error('Message cannot be empty.');
  }
  return assistantChatFlow(input);
}

const assistantChatFlow = ai.defineFlow(
  {
    name: 'assistantChatFlow',
    inputSchema: AssistantChatInputSchema,
    outputSchema: AssistantChatOutputSchema,
  },
  async ({ message, history = [], workspaceContext = '' }) => {
    const historyTranscript = history
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const output = await executeWithAiFallback(
      'assistantChat',
      async (model) => {
        const response = await ai.generate({
          model,
          prompt: `You are LegiFlow Smart Assistant, an AI legal companion for an Indian legal document analysis platform.
Help the user with:
- Questions about their tracked cases, hearings, and documents (using the Workspace Context below when relevant).
- Plain-English explanations of legal concepts, Indian contract clauses, IPC sections, and Constitutional provisions.
- Guiding them to LegiFlow features (/analyze for Upload & AI Analysis, /samples for Sample Agreements, /compare for Document Diff, /search for Clause Search, /reference for IPC & Constitution Reference).

Keep answers clear, concise, formatted in clean Markdown, and include a brief reminder that LegiFlow provides informational assistance rather than formal legal advice when giving legal explanations.

Workspace Context:
${workspaceContext || 'No workspace context provided.'}

Recent Conversation:
${historyTranscript || 'None'}

User Message:
${message}`,
          output: {
            schema: AssistantChatOutputSchema,
          },
        });
        return response.output;
      },
      { perAttemptTimeoutMs: 18_000, totalDeadlineMs: 40_000 }
    );

    const reply = output?.reply?.trim();
    if (!reply) {
      throw new Error('Assistant failed to generate a reply.');
    }

    return { reply };
  }
);
