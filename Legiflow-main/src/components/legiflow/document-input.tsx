'use client';

import { useState, useEffect, useRef } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  LoaderCircle,
  Upload,
  FileText,
  X,
  AlertCircle,
  ScanText,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { postFormData } from '@/lib/client-api';
import { consumePendingDocument } from '@/lib/user-storage';
import { useToast } from '@/hooks/use-toast';

interface ProcessDocumentResponse {
  text: string;
  fileName?: string;
  fileSize?: number;
  extractionMethod: 'plain-text' | 'pdf-text' | 'docx-text' | 'gemini-ocr';
  pageCount?: number;
  truncated: boolean;
  originalLength: number;
  warning?: string;
}

interface DocumentInputProps {
  onParse: (text: string, title?: string) => void;
  isLoading: boolean;
  initialError?: string | null;
}

const ACCEPTED_EXTENSIONS = '.pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp';

const METHOD_LABELS: Record<ProcessDocumentResponse['extractionMethod'], string> = {
  'plain-text': 'Plain Text',
  'pdf-text': 'PDF Text Extraction',
  'docx-text': 'DOCX Extraction',
  'gemini-ocr': 'Gemini AI OCR',
};

export function DocumentInput({
  onParse,
  isLoading,
  initialError,
}: DocumentInputProps) {
  const [text, setText] = useState('');
  const [docTitle, setDocTitle] = useState<string | undefined>(undefined);
  const [extractionMeta, setExtractionMeta] =
    useState<ProcessDocumentResponse | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchParams = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    const pending = consumePendingDocument();
    if (pending?.text) {
      setText(pending.text);
      setDocTitle(pending.title || undefined);
      setErrorMsg(null);
      return;
    }

    const queryText = searchParams.get('text');
    if (queryText) {
      // searchParams.get() is already URL-decoded; do not call decodeURIComponent again
      setText(queryText);
    }
  }, [searchParams]);

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const result = await postFormData<ProcessDocumentResponse>(
        '/api/documents/process',
        formData
      );

      setText(result.text);
      setDocTitle(result.fileName || file.name);
      setExtractionMeta(result);

      toast({
        title: 'Document Loaded',
        description: `Extracted ${result.text.length.toLocaleString()} characters via ${
          METHOD_LABELS[result.extractionMethod]
        }.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to process the uploaded file.';
      setErrorMsg(message);
      toast({
        variant: 'destructive',
        title: 'File Processing Failed',
        description: message,
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isLoading || isExtracting) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleClear = () => {
    setText('');
    setDocTitle(undefined);
    setExtractionMeta(null);
    setErrorMsg(null);
  };

  const handleSubmit = () => {
    setErrorMsg(null);
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setErrorMsg(
        'Please paste or upload at least 10 characters of legal document text.'
      );
      return;
    }
    onParse(trimmed, docTitle);
  };

  const busy = isLoading || isExtracting;
  const displayError = errorMsg || initialError;

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragging
            ? 'border-primary bg-primary/5'
            : 'border-border/40 hover:border-border/80'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleFileChange}
          className="hidden"
          disabled={busy}
        />

        <div className="flex flex-col items-center gap-2 mb-4">
          <div className="p-3 rounded-full bg-primary/10 text-primary">
            {isExtracting ? (
              <LoaderCircle className="h-6 w-6 animate-spin" />
            ) : (
              <Upload className="h-6 w-6" />
            )}
          </div>
          <h3 className="font-bold text-base">
            {isExtracting
              ? 'Extracting document text...'
              : 'Drag & drop a document, upload a file, or paste text'}
          </h3>
          <p className="text-muted-foreground text-xs sm:text-sm max-w-xl">
            Supports <strong>PDF</strong>, <strong>DOCX</strong>,{' '}
            <strong>TXT</strong>, <strong>MD</strong> (up to 10 MB). Scanned
            PDFs and images (<strong>PNG/JPG/WEBP</strong>) use Gemini AI OCR
            when configured.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileText className="h-4 w-4 mr-2" />
              Choose File
            </Button>
            {text.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={handleClear}
              >
                <X className="h-4 w-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </div>

        {extractionMeta && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3 text-xs">
            {extractionMeta.fileName && (
              <Badge variant="secondary">{extractionMeta.fileName}</Badge>
            )}
            <Badge variant="outline" className="gap-1">
              <ScanText className="h-3 w-3" />
              {METHOD_LABELS[extractionMeta.extractionMethod]}
            </Badge>
            {extractionMeta.pageCount && (
              <Badge variant="outline">
                {extractionMeta.pageCount}{' '}
                {extractionMeta.pageCount === 1 ? 'page' : 'pages'}
              </Badge>
            )}
            <Badge variant="outline">
              {text.length.toLocaleString()} chars
            </Badge>
          </div>
        )}

        <Textarea
          placeholder="Paste the text of your legal document here, or upload a PDF / DOCX / TXT / scanned image above..."
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (errorMsg) setErrorMsg(null);
          }}
          className="min-h-64 text-sm sm:text-base bg-transparent focus:border-primary font-sans my-2"
          disabled={busy}
        />
      </div>

      {extractionMeta?.warning && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Processing Notice</AlertTitle>
          <AlertDescription className="text-xs sm:text-sm">
            {extractionMeta.warning}
          </AlertDescription>
        </Alert>
      )}

      {displayError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to Process Document</AlertTitle>
          <AlertDescription className="text-xs sm:text-sm">
            {displayError}
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          onClick={handleSubmit}
          className="w-full sm:w-auto"
          disabled={busy || text.trim().length === 0}
        >
          {isLoading ? (
            <>
              <LoaderCircle className="animate-spin mr-2 h-4 w-4" />
              Parsing Clauses...
            </>
          ) : (
            'Analyze Document'
          )}
        </Button>
        {text.trim().length > 0 && (
          <span className="text-xs text-muted-foreground">
            {text.trim().length.toLocaleString()} characters ready for analysis
          </span>
        )}
      </div>
    </div>
  );
}
