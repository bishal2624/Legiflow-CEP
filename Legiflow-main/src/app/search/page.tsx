'use client';

import { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LoaderCircle, Search, Upload, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { postFormData, postJson } from '@/lib/client-api';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await postFormData<{ text: string }>(
        '/api/documents/process',
        formData
      );
      setDocumentText(res.text);
      toast({
        title: 'Document Loaded',
        description: `Extracted text from ${file.name}.`,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not extract file text.';
      setErrorMsg(message);
      toast({
        variant: 'destructive',
        title: 'File Load Failed',
        description: message,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim() || !documentText.trim()) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please provide both a document and a search query.',
      });
      return;
    }

    setIsSearching(true);
    setErrorMsg(null);
    try {
      const response = await postJson<{ clauses: string[] }>(
        '/api/ai/search-clauses',
        { documentText, query }
      );
      setResults(response.clauses ?? []);
      setHasSearched(true);
    } catch (error) {
      console.error('Search error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Could not perform the search. Please try again.';
      setErrorMsg(message);
      toast({
        variant: 'destructive',
        title: 'Search Failed',
        description: message,
      });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">
              🔍 Clause Search
            </CardTitle>
            <CardDescription>
              Find specific clauses within any legal document using semantic AI
              search.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {errorMsg && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errorMsg}</AlertDescription>
              </Alert>
            )}
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Document Text</h3>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSearching || isUploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {isUploading ? (
                        <LoaderCircle className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Upload File
                    </Button>
                  </div>
                </div>
                <Textarea
                  placeholder="Paste the full text of the legal document here or upload a file..."
                  value={documentText}
                  onChange={(e) => setDocumentText(e.target.value)}
                  className="min-h-80 text-sm bg-background/80"
                  disabled={isSearching || isUploading}
                />
              </div>
              <div>
                <h3 className="font-semibold mb-2">Search Query &amp; Results</h3>
                <div className="flex items-center gap-2 mb-4">
                  <Input
                    type="text"
                    placeholder="e.g. 'Termination for cause'"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
                    disabled={isSearching}
                  />
                  <Button
                    onClick={() => void handleSearch()}
                    disabled={isSearching || isUploading}
                  >
                    {isSearching ? (
                      <LoaderCircle className="animate-spin h-4 w-4" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span className="ml-2 hidden sm:inline">Search</span>
                  </Button>
                </div>
                <div className="space-y-4 h-80 overflow-y-auto pr-2 border rounded-lg p-4 bg-muted/40">
                  {isSearching ? (
                    <div className="flex items-center justify-center h-full">
                      <LoaderCircle className="w-8 h-8 animate-spin text-ring" />
                    </div>
                  ) : results.length > 0 ? (
                    results.map((clause, index) => (
                      <Card key={index} className="p-4 bg-background">
                        <p className="text-sm whitespace-pre-wrap">{clause}</p>
                      </Card>
                    ))
                  ) : hasSearched ? (
                    <div className="text-center text-muted-foreground pt-10">
                      <p>No clauses matching &quot;{query}&quot; were found.</p>
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground pt-10">
                      <p>Results will be displayed here.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
