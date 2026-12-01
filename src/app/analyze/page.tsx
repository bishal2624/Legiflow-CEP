'use client';

import { Suspense, useState } from 'react';
import { DocumentInput } from '@/components/legiflow/document-input';
import { AnalysisTabs } from '@/components/legiflow/analysis-tabs';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, Upload } from 'lucide-react';
import { postJson } from '@/lib/client-api';

interface ParseResponse {
  clauses: string[];
}

export default function AnalyzePage() {
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [documentTitle, setDocumentTitle] = useState<string | undefined>(undefined);
  const [clauses, setClauses] = useState<string[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleParseDocument = async (text: string, title?: string) => {
    setIsLoading(true);
    setParseError(null);
    try {
      const result = await postJson<ParseResponse>('/api/ai/parse', {
        documentText: text,
      });

      if (result.clauses && result.clauses.length > 0) {
        setDocumentText(text);
        setDocumentTitle(title);
        setClauses(result.clauses);
      } else {
        const msg = 'Could not extract any legal clauses from the document.';
        setParseError(msg);
        toast({
          variant: 'destructive',
          title: 'Parsing Failed',
          description: msg,
        });
      }
    } catch (error) {
      console.error('Parsing Error:', error);
      const msg =
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while parsing the document.';
      setParseError(msg);
      toast({
        variant: 'destructive',
        title: 'Parsing Failed',
        description: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setDocumentText(null);
    setDocumentTitle(undefined);
    setClauses(null);
    setParseError(null);
  };

  return (
    <main>
      {documentText && clauses ? (
        <AnalysisTabs
          documentText={documentText}
          documentTitle={documentTitle}
          clauses={clauses}
          onReset={handleReset}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Upload /> Upload Document
            </CardTitle>
            <CardDescription>
              Upload a PDF, DOCX, TXT, MD, or scanned document image — or paste
              your legal text below to run AI clause breakdown, risk analysis,
              key terms extraction, and Q&amp;A.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-12">
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                </div>
              }
            >
              <DocumentInput
                onParse={handleParseDocument}
                isLoading={isLoading}
                initialError={parseError}
              />
            </Suspense>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
