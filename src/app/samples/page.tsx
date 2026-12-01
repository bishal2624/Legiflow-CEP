'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  FileText,
  LoaderCircle,
  Copy,
  Download,
  ArrowRight,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { postJson } from '@/lib/client-api';
import { setPendingDocumentText } from '@/lib/user-storage';

const SAMPLE_AGREEMENTS = [
  { title: 'Rental Agreement', category: 'Property' },
  { title: 'Employment Agreement', category: 'HR & Employment' },
  { title: 'Internship Agreement', category: 'HR & Employment' },
  { title: 'Non-Disclosure Agreement (NDA)', category: 'Confidentiality' },
  { title: 'Partnership Deed', category: 'Business' },
  { title: 'Business Contract', category: 'Business' },
  { title: 'Loan Agreement', category: 'Finance' },
  { title: 'Franchise Agreement', category: 'Business' },
  { title: 'Consultancy Agreement', category: 'Services' },
  { title: 'Service Level Agreement (SLA)', category: 'Services' },
  { title: 'Freelancer/Contractor Agreement', category: 'Services' },
  { title: 'Shareholders Agreement', category: 'Corporate' },
  { title: 'Joint Venture Agreement', category: 'Corporate' },
  { title: 'Memorandum of Understanding (MoU)', category: 'Corporate' },
  { title: 'Power of Attorney', category: 'Personal & Legal' },
  { title: 'Will & Testament', category: 'Personal & Legal' },
  { title: 'Sale Deed', category: 'Property' },
  { title: 'Gift Deed', category: 'Property' },
  { title: 'Leave and License Agreement', category: 'Property' },
  { title: 'Vendor Agreement', category: 'Business' },
  { title: 'Distributor Agreement', category: 'Business' },
  { title: 'Software/IT Services Agreement', category: 'Technology' },
  { title: 'Privacy Policy (Website/App)', category: 'Compliance' },
  { title: 'Terms & Conditions (Website/App)', category: 'Compliance' },
];

export default function SamplesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTitle, setSelectedTitle] = useState<string | null>(null);
  const [generatedCache, setGeneratedCache] = useState<Record<string, string>>(
    {}
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SAMPLE_AGREEMENTS;
    return SAMPLE_AGREEMENTS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const currentText = selectedTitle ? generatedCache[selectedTitle] || '' : '';

  const generateSample = async (title: string, forceRefresh = false) => {
    setSelectedTitle(title);
    setError(null);

    if (!forceRefresh && generatedCache[title]) {
      return;
    }

    setIsGenerating(true);
    try {
      const result = await postJson<{ agreementText: string }>(
        '/api/samples/generate',
        { title }
      );

      if (!result?.agreementText?.trim()) {
        throw new Error('The AI service returned an empty sample agreement.');
      }

      setGeneratedCache((prev) => ({
        ...prev,
        [title]: result.agreementText,
      }));
    } catch (err) {
      console.error('Sample generation error:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Could not generate the sample agreement. Please try again.';
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: message,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!currentText) return;
    try {
      await navigator.clipboard.writeText(currentText);
      toast({
        title: 'Copied to Clipboard',
        description: `${selectedTitle} copied successfully.`,
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Copy Failed',
        description: 'Could not access clipboard in this browser.',
      });
    }
  };

  const handleDownload = () => {
    if (!currentText || !selectedTitle) return;
    const blob = new Blob([currentText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAnalyzeSample = () => {
    if (!currentText || !selectedTitle) return;
    setPendingDocumentText(currentText, selectedTitle);
    setSelectedTitle(null);
    router.push('/analyze');
  };

  return (
    <main>
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Sample Agreements (India)</CardTitle>
              <CardDescription>
                Generate AI-drafted Indian legal agreement templates, review
                them, and send them directly to LegiFlow&apos;s analyzer.
              </CardDescription>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search sample agreements..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-transparent"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredSamples.length === 0 ? (
            <p className="col-span-full text-center text-muted-foreground py-8">
              No sample agreements match &quot;{searchQuery}&quot;.
            </p>
          ) : (
            filteredSamples.map((sample) => (
              <Card key={sample.title} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="w-5 h-5 text-ring shrink-0" />
                      <span>{sample.title}</span>
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs">
                    {sample.category}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex items-end">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => void generateSample(sample.title)}
                  >
                    Use this Sample
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selectedTitle)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTitle(null);
            setError(null);
          }
        }}
      >
        <DialogContent className="max-w-4xl h-[88vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{selectedTitle}</DialogTitle>
            <DialogDescription>
              This is an AI-generated sample document for reference and testing.
              It does not constitute legal advice.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 w-full rounded-md border p-4 min-h-0">
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center h-64 gap-3 text-muted-foreground">
                <LoaderCircle className="w-10 h-10 animate-spin text-ring" />
                <p className="text-sm">
                  Generating {selectedTitle} with Gemini AI...
                </p>
              </div>
            ) : error ? (
              <div className="py-8 space-y-4">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Sample Generation Failed</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
                {selectedTitle && (
                  <Button
                    variant="outline"
                    onClick={() => void generateSample(selectedTitle, true)}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry Generation
                  </Button>
                )}
              </div>
            ) : (
              <pre className="text-sm whitespace-pre-wrap font-sans leading-relaxed">
                {currentText}
              </pre>
            )}
          </ScrollArea>

          <DialogFooter className="flex-wrap gap-2 sm:justify-between pt-2">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCopy()}
                disabled={isGenerating || !currentText}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownload}
                disabled={isGenerating || !currentText}
              >
                <Download className="w-4 h-4 mr-2" />
                Download .txt
              </Button>
              {selectedTitle && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void generateSample(selectedTitle, true)}
                  disabled={isGenerating}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
              )}
            </div>
            <Button
              onClick={handleAnalyzeSample}
              disabled={isGenerating || !currentText}
            >
              Analyze in LegiFlow
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
