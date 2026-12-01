'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Search, FileText, ArrowRight, LoaderCircle } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import {
  fetchCombinedHistory,
  HistoryItem,
  setPendingDocumentText,
} from '@/lib/user-storage';

function matchesAgreementSearch(item: HistoryItem, searchQuery: string): boolean {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    item.title,
    item.documentText,
    item.textA,
    item.textB,
    ...(item.clauses ?? []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export default function AgreementsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user) {
        setItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      const data = await fetchCombinedHistory(user.uid);
      if (active) {
        setItems(data);
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const savedAnalyses = useMemo(
    () => items.filter((item) => item.type === 'analysis' && item.documentText),
    [items]
  );

  const savedComparisons = useMemo(
    () => items.filter((item) => item.type === 'comparison'),
    [items]
  );

  const filteredSaved = useMemo(
    () => savedAnalyses.filter((item) => matchesAgreementSearch(item, searchQuery)),
    [savedAnalyses, searchQuery]
  );

  const filteredComparisons = useMemo(
    () =>
      savedComparisons.filter((item) =>
        matchesAgreementSearch(item, searchQuery)
      ),
    [savedComparisons, searchQuery]
  );

  const handleOpenInAnalyzer = (item: HistoryItem) => {
    const text = item.documentText || item.textA || '';
    if (!text) return;
    setPendingDocumentText(text, item.title);
    router.push('/analyze');
  };

  const renderEmpty = (title: string, subtitle: string) => (
    <div className="p-6 text-center text-muted-foreground border-2 border-dashed border-border/20 rounded-lg">
      <p>{title}</p>
      <p className="text-sm mt-1">{subtitle}</p>
    </div>
  );

  return (
    <main>
      <Card>
        <CardHeader>
          <CardTitle>Agreements Management</CardTitle>
          <CardDescription>
            Upload, manage, and review all your legal documents — Your Legal
            Buddy.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <Link href="/analyze">
              <Button>
                <Upload className="mr-2 h-4 w-4" /> Upload New Agreement
              </Button>
            </Link>
            <Link href="/samples">
              <Button variant="outline">Browse Sample Agreements</Button>
            </Link>
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search agreements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-transparent"
            />
          </div>

          <Tabs defaultValue="saved">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="saved">
                Saved ({filteredSaved.length})
              </TabsTrigger>
              <TabsTrigger value="simplified">
                Simplified Clauses ({filteredSaved.length})
              </TabsTrigger>
              <TabsTrigger value="comparisons">
                Comparisons ({filteredComparisons.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="saved" className="mt-4">
              {loading ? (
                <div className="flex justify-center py-8">
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                </div>
              ) : filteredSaved.length === 0 ? (
                renderEmpty(
                  searchQuery
                    ? `No saved agreements matching "${searchQuery}".`
                    : "You don't have any saved agreements yet.",
                  'Upload an agreement and click "Save to History" after analyzing it.'
                )
              ) : (
                <div className="space-y-3">
                  {filteredSaved.map((item) => (
                    <Card
                      key={item.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <h4 className="font-semibold truncate">
                            {item.title || 'Legal Document Analysis'}
                          </h4>
                          {item.clauses && (
                            <Badge variant="secondary">
                              {item.clauses.length} clauses
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {item.documentText?.slice(0, 180)}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => handleOpenInAnalyzer(item)}
                      >
                        Re-analyze <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="simplified" className="mt-4">
              {loading ? (
                <div className="flex justify-center py-8">
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                </div>
              ) : filteredSaved.length === 0 ? (
                renderEmpty(
                  'No simplified agreements available.',
                  'Analyze a document and save it to view extracted clauses here.'
                )
              ) : (
                <div className="space-y-3">
                  {filteredSaved.map((item) => (
                    <Card key={item.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold">
                          {item.title || 'Analyzed Agreement'}
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenInAnalyzer(item)}
                        >
                          Open <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.clauses?.[0] || item.documentText?.slice(0, 160)}
                      </p>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="comparisons" className="mt-4">
              {loading ? (
                <div className="flex justify-center py-8">
                  <LoaderCircle className="h-6 w-6 animate-spin" />
                </div>
              ) : filteredComparisons.length === 0 ? (
                renderEmpty(
                  'No saved agreement comparisons found.',
                  'Compare two agreements on the Compare page and save them.'
                )
              ) : (
                <div className="space-y-3">
                  {filteredComparisons.map((item) => (
                    <Card
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <h4 className="font-semibold">Agreement Comparison</h4>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.textA?.slice(0, 140)}
                        </p>
                      </div>
                      <Link href="/history">
                        <Button variant="outline" size="sm">
                          View in History
                        </Button>
                      </Link>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
