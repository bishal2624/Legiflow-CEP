import { NextResponse } from 'next/server';
import {
  DocumentValidationError,
  processPlainTextInput,
  processUploadedFile,
} from '@/lib/document-processor';
import { handleApiError } from '@/lib/api-helpers';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');

      if (!file || !(file instanceof File)) {
        throw new DocumentValidationError(
          'Please attach a document file in the "file" field.',
          400
        );
      }

      const result = await processUploadedFile(file);
      return NextResponse.json(result);
    }

    if (contentType.includes('application/json')) {
      const body = await req.json().catch(() => null);
      if (!body || typeof body.text !== 'string') {
        throw new DocumentValidationError(
          'Request body must include a "text" string.',
          400
        );
      }

      const result = processPlainTextInput(body.text);
      return NextResponse.json(result);
    }

    throw new DocumentValidationError(
      'Unsupported Content-Type. Send multipart/form-data with a file or application/json with { text }.',
      415
    );
  } catch (error) {
    return handleApiError(error, 'documents/process');
  }
}
