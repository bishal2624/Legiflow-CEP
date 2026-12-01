'use client';

import { useState, useEffect, useCallback } from 'react';
import type { HighlightContractRisksOutput } from '@/ai/flows/highlight-contract-risks';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldHalf,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { postJson } from '@/lib/client-api';
import { addNotification } from '@/lib/user-storage';

interface RiskViewProps {
  documentText: string;
}

const riskLevelConfig = {
  High: {
    icon: ShieldAlert,
    badgeVariant: 'destructive' as const,
    badgeClass: '',
  },
  Medium: {
    icon: ShieldHalf,
    badgeVariant: 'default' as const,
    badgeClass:
      'bg-amber-500 hover:bg-amber-500/90 text-black border-transparent',
  },
  Safe: {
    icon: ShieldCheck,
    badgeVariant: 'secondary' as const,
    badgeClass:
      'bg-green-500 hover:bg-green-500/90 text-white border-transparent',
  },
};

export function RiskView({ documentText }: RiskViewProps) {
  const [riskData, setRiskData] =
    useState<HighlightContractRisksOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const runRiskAnalysis = useCallback(async () => {
    if (!documentText) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await postJson<HighlightContractRisksOutput>(
        '/api/ai/risks',
        { legalDocument: documentText }
      );
      if (result?.riskAssessment) {
        setRiskData(result);
        const highCount = result.riskAssessment.filter(
          (r) => r.riskLevel === 'High'
        ).length;
        if (highCount > 0) {
          addNotification({
            title: `${highCount} High-Risk Clause${highCount > 1 ? 's' : ''} Detected`,
            message:
              'Review the flagged High-Risk clauses in your analyzed document carefully.',
            severity: 'high',
          });
        }
      } else {
        throw new Error('Invalid response from risk analysis.');
      }
    } catch (err) {
      console.error('Risk Analysis Error:', err);
      const message =
        err instanceof Error
          ? err.message
          : 'Could not analyze document risks. Please try again.';
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Risk Analysis Failed',
        description: message,
      });
    } finally {
      setIsLoading(false);
    }
  }, [documentText, toast]);

  useEffect(() => {
    setRiskData(null);
    setError(null);
    void runRiskAnalysis();
  }, [runRiskAnalysis]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk &amp; Obligation Analysis</CardTitle>
          <CardDescription>
            Analyzing clauses for potential legal risks and obligations...
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="p-4 border border-border/50 rounded-lg space-y-2"
            >
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Risk &amp; Obligation Analysis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Risk Analysis Failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
          <Button variant="outline" onClick={() => void runRiskAnalysis()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry Risk Analysis
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!riskData) {
    return (
      <Card>
        <CardContent className="py-8 text-center space-y-4">
          <p className="text-muted-foreground">No risk analysis loaded yet.</p>
          <Button variant="outline" onClick={() => void runRiskAnalysis()}>
            Analyze Risks
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Risk &amp; Obligation Analysis</CardTitle>
        <CardDescription>
          Potential risks and obligations identified in your document.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="w-full">
          {riskData.riskAssessment.map((item, index) => {
            const config = riskLevelConfig[item.riskLevel] || riskLevelConfig.Safe;
            const Icon = config.icon;
            return (
              <AccordionItem
                value={`risk-${index}`}
                key={index}
                className="border-border/50"
              >
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex justify-between items-start w-full pr-4 gap-4">
                    <p className="flex-1 text-left text-sm font-normal text-muted-foreground">
                      {item.clause}
                    </p>
                    <Badge
                      variant={config.badgeVariant}
                      className={`${config.badgeClass} flex-shrink-0`}
                    >
                      <Icon className="h-4 w-4 mr-1" />
                      {item.riskLevel}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 p-4 bg-muted/20 rounded-b-md">
                  <div>
                    <h4 className="font-semibold mb-1">Explanation:</h4>
                    <p className="text-sm text-muted-foreground">
                      {item.explanation}
                    </p>
                  </div>
                  {item.obligation && item.obligation.trim() && (
                    <div>
                      <h4 className="font-semibold mb-1">Obligation:</h4>
                      <p className="text-sm text-muted-foreground">
                        {item.obligation}
                      </p>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
