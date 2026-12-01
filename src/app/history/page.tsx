'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/use-auth';
import {
  LoaderCircle,
  Clock,
  FileText,
  Search,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { diffWords } from 'diff';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { DiffViewer } from '@/components/legiflow/diff-viewer';
import {
  deleteHistoryItem,
  fetchCombinedHistory,
  HistoryItem,
  setPendingDocumentText,
} from '@/lib/user-storage';

export default function HistoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      if (!user) {
        if (active) {
          setHistory([]);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      try {
        const combinedData = await fetchCombinedHistory(user.uid);
        if (active) setHistory(combinedData);
      } catch (error) {
        console.error('Error fetching history:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHistory();
    return () => {
      active = false;
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    await deleteHistoryItem(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (selectedItem?.id === id) setSelectedItem(null);
    toast({
      title: 'Deleted',
      description: 'History entry removed.',
    });
  };

  const handleReopenInAnalyzer = (item: HistoryItem) => {
    if (!item.documentText) return;
    setPendingDocumentText(item.documentText, item.title);
    setSelectedItem(null);
    router.push('/analyze');
  };

  const handleCopyDetails = () => {
    if (!selectedItem) return;
    const text =
      selectedItem.type === 'comparison'
        ? `Document A:\n${selectedItem.textA || ''}\n\nDocument B:\n${
            selectedItem.textB || ''
          }`
        : selectedItem.clauses && selectedItem.clauses.length > 0
          ? `Extracted Clauses:\n${selectedItem.clauses.join('\n\n')}`
          : selectedItem.documentText || '';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          toast({
            title: 'Copied to clipboard',
            description: 'The details have been copied to your clipboard.',
          });
        })
        .catch(() => {
          toast({
            title: 'Copy failed',
            description: 'Could not copy to clipboard.',
            variant: 'destructive',
          });
        });
    } else {
      toast({
        title: 'Copy failed',
        description: 'Clipboard API not supported in this browser.',
        variant: 'destructive',
      });
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Please log in to view your history.
      </div>
    );
  }

  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold flex items-center gap-2">
              <Clock className="w-8 h-8 text-primary" /> History
            </h2>
            <p className="text-muted-foreground mt-1">
              View your past document comparisons and analyses.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <LoaderCircle className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : history.length === 0 ? (
          <Card className="p-12 text-center border-dashed">
            <div className="flex flex-col items-center justify-center">
              <FileText className="w-12 h-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No history found</h3>
              <p className="text-muted-foreground mt-2 mb-6">
                You haven&apos;t saved any comparisons or analyses yet.
              </p>
              <div className="flex gap-4">
                <Link href="/compare">
                  <Button variant="outline">Start a Comparison</Button>
                </Link>
                <Link href="/analyze">
                  <Button>Analyze a Document</Button>
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4">
            {history.map((item) => (
              <Card
                key={item.id}
                className="p-4 hover:shadow-md transition-shadow cursor-pointer flex justify-between items-center group"
                onClick={() => setSelectedItem(item)}
              >
                <div className="flex-1 overflow-hidden pr-4">
                  <div className="flex flex-wrap items-center gap-3 mb-2">
                    <h4 className="font-semibold text-lg capitalize">
                      {item.title || item.type}
                    </h4>
                    <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-md">
                      {item.timestamp?.toDate?.()?.toLocaleString() ||
                        (item.timestamp
                          ? new Date(item.timestamp).toLocaleString()
                          : 'Just now')}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground truncate">
                    {item.type === 'comparison' &&
                      item.textA &&
                      `Document A: ${item.textA.substring(0, 100)}...`}
                    {item.type === 'analysis' &&
                      item.documentText &&
                      `Document: ${item.documentText.substring(0, 100)}...`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete history item"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDelete(item.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                  <div className="text-muted-foreground group-hover:text-primary transition-colors">
                    <Search className="w-5 h-5" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </motion.div>

      <Dialog
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
      >
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <DialogTitle className="capitalize text-xl">
                {selectedItem?.title || `${selectedItem?.type} Details`}
              </DialogTitle>
              <DialogDescription>
                Saved on{' '}
                {selectedItem?.timestamp?.toDate?.()?.toLocaleString() ||
                  (selectedItem?.timestamp
                    ? new Date(selectedItem.timestamp).toLocaleString()
                    : 'recently')}
              </DialogDescription>
            </div>
            <div className="flex flex-wrap gap-2 sm:mr-6">
              {selectedItem?.type === 'analysis' && selectedItem.documentText && (
                <Button
                  size="sm"
                  onClick={() => handleReopenInAnalyzer(selectedItem)}
                >
                  Open in Analyzer <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleCopyDetails}>
                Copy Details
              </Button>
            </div>
          </DialogHeader>

          <div className="mt-4">
            {selectedItem?.type === 'comparison' &&
              selectedItem.textA !== undefined &&
              selectedItem.textB !== undefined && (
                <DiffViewer
                  differences={diffWords(selectedItem.textA, selectedItem.textB)}
                />
              )}

            {selectedItem?.type === 'analysis' && selectedItem.clauses && (
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b pb-2">
                  Extracted Clauses
                </h3>
                {selectedItem.clauses.map((clause, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-secondary/30 rounded-md text-sm whitespace-pre-wrap"
                  >
                    {clause}
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
