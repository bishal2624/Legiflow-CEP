'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ExtractKeyTermsAndDatesOutput } from '@/ai/flows/extract-key-terms-and-dates';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  CalendarDays,
  CircleDollarSign,
  FileText,
  Users,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { postJson } from '@/lib/client-api';

interface KeyInfoViewProps {
  documentText: string;
}

const InfoCard = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <Card className="glass-card">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

export function KeyInfoView({ documentText }: KeyInfoViewProps) {
  const [keyInfo, setKeyInfo] =
    useState<ExtractKeyTermsAndDatesOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const extractInfo = useCallback(async () => {
    if (!documentText) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await postJson<ExtractKeyTermsAndDatesOutput>(
        '/api/ai/key-info',
        { legalDocument: documentText }
      );
      setKeyInfo(result);
    } catch (err) {
      console.error('Key Info Extraction Error:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Could not extract key information. Please try again.';
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Key Info Extraction Failed',
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [documentText, toast]);

  useEffect(() => {
    setKeyInfo(null);
    setError(null);
    void extractInfo();
  }, [extractInfo]);

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="glass-card">
            <CardHeader>
              <Skeleton className="h-6 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Key Information Extraction Failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button variant="outline" onClick={() => void extractInfo()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Extraction
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!keyInfo) {
    return (
      <div className="text-center py-8 space-y-3">
        <p className="text-muted-foreground">No key information available.</p>
        <Button variant="outline" onClick={() => void extractInfo()}>
          Extract Key Info
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <InfoCard
        title="Timeline"
        icon={<CalendarDays className="h-4 w-4 text-muted-foreground" />}
      >
        {keyInfo.timeline.length > 0 ? (
          <ul className="space-y-4">
            {keyInfo.timeline.map((item, index) => (
              <li key={index} className="flex items-start gap-4">
                <div className="flex-shrink-0 w-28 font-semibold text-accent">
                  {item.date}
                </div>
                <div className="relative flex-1 pb-4">
                  <span className="absolute top-1 left-[-25px] h-full w-px bg-border"></span>
                  <span className="absolute top-1 left-[-29px] h-3 w-3 rounded-full bg-accent"></span>
                  <p className="text-sm">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No timeline events found.
          </p>
        )}
      </InfoCard>

      <div className="grid gap-6 md:grid-cols-3">
        <InfoCard
          title="Key Terms"
          icon={<FileText className="h-4 w-4 text-muted-foreground" />}
        >
          {keyInfo.keyTerms.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {keyInfo.keyTerms.map((term, index) => (
                <p
                  key={index}
                  className="text-sm px-2 py-1 bg-secondary/50 rounded-md"
                >
                  {term}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No key terms found.</p>
          )}
        </InfoCard>

        <InfoCard
          title="Parties Involved"
          icon={<Users className="h-4 w-4 text-muted-foreground" />}
        >
          {keyInfo.parties.length > 0 ? (
            <ul className="list-disc list-inside space-y-1">
              {keyInfo.parties.map((party, index) => (
                <li key={index} className="text-sm">
                  {party}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No parties found.</p>
          )}
        </InfoCard>

        <InfoCard
          title="Financial Amounts"
          icon={<CircleDollarSign className="h-4 w-4 text-muted-foreground" />}
        >
          {keyInfo.financialAmounts.length > 0 ? (
            <ul className="list-disc list-inside space-y-1">
              {keyInfo.financialAmounts.map((amount, index) => (
                <li key={index} className="text-sm font-mono">
                  {amount}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No financial amounts found.
            </p>
          )}
        </InfoCard>
      </div>
    </div>
  );
}
