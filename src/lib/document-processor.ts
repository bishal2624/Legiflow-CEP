import { extractText } from 'unpdf';
import mammoth from 'mammoth';
import { ocrDocument } from '@/ai/flows/ocr-document';
import { hasGeminiApiKey, prepareDocumentText } from '@/lib/ai-utils';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const SUPPORTED_EXTENSIONS = new Set([
  'txt',
  'md',
  'pdf',
  'docx',
  'png',
  'jpg',
  'jpeg',
  'webp',
]);

const IMAGE_MIME_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export type ExtractionMethod =
  | 'plain-text'
  | 'pdf-text'
  | 'docx-text'
  | 'gemini-ocr';

export interface ProcessedDocumentResult {
  text: string;
  fileName?: string;
  fileSize?: number;
  extractionMethod: ExtractionMethod;
  pageCount?: number;
  truncated: boolean;
  originalLength: number;
  warning?: string;
}

export class DocumentValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'DocumentValidationError';
    this.status = status;
  }
}

function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function finalizeProcessedText(
  rawText: string,
  meta: Omit<ProcessedDocumentResult, 'text' | 'truncated' | 'originalLength'>
): ProcessedDocumentResult {
  const { text, truncated, originalLength } = prepareDocumentText(rawText);
  if (!text || text.replace(/\s+/g, '').length < 10) {
    throw new DocumentValidationError(
      'The document appears to be empty or contains too little readable text (minimum 10 characters required).',
      422
    );
  }

  return {
    ...meta,
    text,
    truncated,
    originalLength,
    warning: truncated
      ? `Document was very large (${originalLength.toLocaleString()} characters) and was truncated to fit AI context limits.`
      : meta.warning,
  };
}

export function processPlainTextInput(rawText: string): ProcessedDocumentResult {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new DocumentValidationError('Document text cannot be empty.', 400);
  }
  return finalizeProcessedText(rawText, {
    extractionMethod: 'plain-text',
  });
}

export async function processUploadedFile(
  file: File
): Promise<ProcessedDocumentResult> {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new DocumentValidationError('No valid file was uploaded.', 400);
  }

  if (file.size === 0) {
    throw new DocumentValidationError('The uploaded file is empty (0 bytes).', 400);
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new DocumentValidationError(
      `File exceeds the 10 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB uploaded).`,
      413
    );
  }

  const ext = getFileExtension(file.name);
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    throw new DocumentValidationError(
      `Unsupported file format ".${ext || 'unknown'}". Supported formats: PDF, DOCX, TXT, MD, PNG, JPG, WEBP.`,
      400
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (ext === 'txt' || ext === 'md') {
    const decoded = buffer.toString('utf-8');
    return finalizeProcessedText(decoded, {
      fileName: file.name,
      fileSize: file.size,
      extractionMethod: 'plain-text',
    });
  }

  if (ext === 'docx') {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return finalizeProcessedText(result.value ?? '', {
        fileName: file.name,
        fileSize: file.size,
        extractionMethod: 'docx-text',
      });
    } catch (err) {
      throw new DocumentValidationError(
        `Failed to parse DOCX file "${file.name}". Ensure it is a valid, unencrypted .docx document.`,
        422
      );
    }
  }

  if (ext === 'pdf') {
    let extractedPdfText = '';
    let totalPages: number | undefined;

    try {
      const pdfResult = await extractText(new Uint8Array(arrayBuffer), {
        mergePages: true,
      });
      extractedPdfText = pdfResult.text ?? '';
      totalPages = pdfResult.totalPages;
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('password') || msg.includes('encrypted')) {
        throw new DocumentValidationError(
          `The PDF "${file.name}" is password-protected or encrypted. Please upload an unlocked PDF.`,
          422
        );
      }
      throw new DocumentValidationError(
        `Could not read PDF "${file.name}". The file may be corrupted or malformed.`,
        422
      );
    }

    const nonWhitespaceCount = extractedPdfText.replace(/\s+/g, '').length;
    if (nonWhitespaceCount >= 30) {
      return finalizeProcessedText(extractedPdfText, {
        fileName: file.name,
        fileSize: file.size,
        extractionMethod: 'pdf-text',
        pageCount: totalPages,
      });
    }

    // Scanned or image-only PDF fallback via Gemini multimodal OCR
    if (!hasGeminiApiKey()) {
      throw new DocumentValidationError(
        `The PDF "${file.name}" appears to be scanned or image-based (no embedded text found). Scanned PDF OCR requires GEMINI_API_KEY to be configured on the server.`,
        422
      );
    }

    const dataUrl = `data:application/pdf;base64,${buffer.toString('base64')}`;
    const ocrResult = await ocrDocument({
      dataUrl,
      mimeType: 'application/pdf',
      fileName: file.name,
    });

    return finalizeProcessedText(ocrResult.extractedText, {
      fileName: file.name,
      fileSize: file.size,
      extractionMethod: 'gemini-ocr',
      pageCount: totalPages,
      warning:
        'Scanned PDF detected — text was extracted using Gemini AI OCR. Please review extracted text before analyzing.',
    });
  }

  // Image files (PNG, JPG, JPEG, WEBP) -> Gemini multimodal OCR
  const mimeType = IMAGE_MIME_TYPES[ext] || file.type || 'image/png';
  if (!hasGeminiApiKey()) {
    throw new DocumentValidationError(
      `Image OCR for "${file.name}" requires GEMINI_API_KEY to be configured on the server.`,
      503
    );
  }

  const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
  const ocrResult = await ocrDocument({
    dataUrl,
    mimeType,
    fileName: file.name,
  });

  return finalizeProcessedText(ocrResult.extractedText, {
    fileName: file.name,
    fileSize: file.size,
    extractionMethod: 'gemini-ocr',
    warning:
      'Text was extracted from the image using Gemini AI OCR. Please verify names, dates, and numbers.',
  });
}
