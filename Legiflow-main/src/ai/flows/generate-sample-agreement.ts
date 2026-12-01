'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { executeWithAiFallback, requireGeminiApiKey } from '@/lib/ai-utils';

const GenerateSampleAgreementInputSchema = z.object({
  title: z.string().describe('The title of the legal agreement to generate.'),
});

export type GenerateSampleAgreementInput = z.infer<
  typeof GenerateSampleAgreementInputSchema
>;

const GenerateSampleAgreementOutputSchema = z.object({
  agreementText: z
    .string()
    .describe('The full text of the generated sample legal agreement.'),
});

export type GenerateSampleAgreementOutput = z.infer<
  typeof GenerateSampleAgreementOutputSchema
>;

export async function generateSampleAgreement(
  input: GenerateSampleAgreementInput
): Promise<GenerateSampleAgreementOutput> {
  requireGeminiApiKey();
  const title = input.title?.trim();
  if (!title) {
    throw new Error('Agreement title is required.');
  }
  return generateSampleAgreementFlow({ title });
}

const prompt = ai.definePrompt({
  name: 'generateSampleAgreementPrompt',
  input: { schema: GenerateSampleAgreementInputSchema },
  output: { schema: GenerateSampleAgreementOutputSchema },
  prompt: `You are an expert Indian corporate and contract lawyer. Generate a complete, well-structured, realistic sample legal agreement for the title below, tailored for use under Indian law (referencing applicable Indian statutes such as the Indian Contract Act, 1872, Arbitration and Conciliation Act, 1996, etc. where appropriate).

Include:
- Title and Preamble with realistic placeholder party names/addresses (e.g. [Party A Name], [Date], [City, India])
- Effective Date and Recitals
- Numbered substantive clauses (e.g. Scope/Purpose, Term & Renewal, Consideration/Payment Terms, Obligations & Responsibilities, Confidentiality, Liability & Indemnity, Termination & Notice Period, Dispute Resolution & Governing Law, Miscellaneous)
- Signature blocks

Title: {{{title}}}

Return the complete plain-text legal agreement in "agreementText".`,
});

const generateSampleAgreementFlow = ai.defineFlow(
  {
    name: 'generateSampleAgreementFlow',
    inputSchema: GenerateSampleAgreementInputSchema,
    outputSchema: GenerateSampleAgreementOutputSchema,
  },
  async (input) => {
    const output = await executeWithAiFallback(
      `generateSampleAgreement(${input.title})`,
      async (model) => {
        const res = await prompt(input, { model });
        return res.output;
      }
    );

    const agreementText = output?.agreementText?.trim();
    if (!agreementText) {
      throw new Error('AI returned an empty sample agreement.');
    }
    return { agreementText };
  }
);
