'use client';

import { useState } from 'react';
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { postJson } from '@/lib/client-api';

interface ClauseItemProps {
  clause: string;
  index: number;
}

export function ClauseItem({ clause, index }: ClauseItemProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [isSimplifying, setIsSimplifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSimplify = async (force = false) => {
    if ((summary && !force) || isSimplifying) return;

    setIsSimplifying(true);
    setError(null);
    try {
      const result = await postJson<{ summary: string }>('/api/ai/summarize', {
        legalDocument: clause,
      });
      if (result?.summary) {
        setSummary(result.summary);
      } else {
        throw new Error('No summary was returned.');
      }
    } catch (err) {
      console.error(err);
      const message =
        err instanceof Error
          ? err.message
          : `Could not simplify clause ${index + 1}.`;
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Simplification Failed',
        description: message,
      });
    } finally {
      setIsSimplifying(false);
    }
  };

  return (
    <AccordionItem value={`item-${index}`} className="border-border/50">
      <AccordionTrigger
        onClick={() => void handleSimplify(false)}
        className="text-left hover:no-underline"
      >
        <div className="flex gap-4 items-start w-full">
          <span className="text-accent font-bold">{index + 1}.</span>
          <p className="flex-1 text-muted-foreground">
            {clause.length > 150 ? `${clause.substring(0, 150)}...` : clause}
          </p>
        </div>
      </AccordionTrigger>
      <AccordionContent className="px-2">
        <Tabs defaultValue="simplified" className="w-full">
          <TabsList>
            <TabsTrigger value="simplified">Simplified Version</TabsTrigger>
            <TabsTrigger value="legal">Original Legal Text</TabsTrigger>
          </TabsList>
          <TabsContent
            value="simplified"
            className="mt-4 p-4 bg-primary/5 rounded-md border border-primary/20"
          >
            {isSimplifying ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : error ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-destructive">
                <p>{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleSimplify(true)}
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-2" />
                  Retry
                </Button>
              </div>
            ) : summary ? (
              <p className="text-foreground whitespace-pre-wrap">{summary}</p>
            ) : (
              <div className="text-center py-4 text-muted-foreground">
                <p>Click the clause header to generate a simplified summary.</p>
              </div>
            )}
          </TabsContent>
          <TabsContent
            value="legal"
            className="mt-4 p-4 bg-muted/50 rounded-md border"
          >
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {clause}
            </p>
          </TabsContent>
        </Tabs>
      </AccordionContent>
    </AccordionItem>
  );
}
