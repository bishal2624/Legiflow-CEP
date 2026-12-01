'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ShieldAlert, ShieldHalf, ShieldCheck, Search, ArrowRight } from 'lucide-react';

const highRiskAgreements = [
  {
    title: 'Employment Contract',
    description: 'Non-compete clause, unfair termination/bond',
    level: 'High',
  },
  {
    title: 'Rental / Lease Agreement',
    description: 'Heavy penalty for late rent or landlord-biased clauses',
    level: 'Medium',
  },
  {
    title: 'Loan Agreement',
    description: 'Hidden fees or exorbitant interest disguised as charges',
    level: 'High',
  },
  {
    title: 'Partnership Deed',
    description: 'Ownership imbalance; exit restrictions',
    level: 'High',
  },
  {
    title: 'NDA / Confidentiality',
    description: 'Overbroad silence clauses preventing whistleblowing',
    level: 'High',
  },
  {
    title: 'Franchise Agreement',
    description: 'High compliance & royalty commitments',
    level: 'High',
  },
  {
    title: 'Shareholder / Subscription',
    description: 'Voting imbalance; anti-dilution drawbacks',
    level: 'High',
  },
  {
    title: 'Joint Venture Agreement',
    description: 'Unclear profit sharing; exit disputes',
    level: 'High',
  },
  {
    title: 'Service / Vendor / SLA',
    description: 'One-sided penalty/liability clauses',
    level: 'Medium',
  },
  {
    title: 'Litigation Funding Agreement',
    description: 'Third-party funding and enforcement risks',
    level: 'High',
  },
  {
    title: 'Anti-competitive Agreement',
    description: 'Cartel, price fixing or market allocation',
    level: 'High',
  },
  {
    title: 'Prenuptial / Restrictive Marriage',
    description: 'Often unenforceable / invalid clauses in India',
    level: 'High',
  },
  {
    title: 'Wagering / Restrictive Contracts',
    description: 'Contracts against public policy (void)',
    level: 'High',
  },
  {
    title: 'Cross-Border Agreement',
    description: 'Regulatory & enforcement complexity',
    level: 'High',
  },
  {
    title: 'Construction Contract',
    description: 'Delay, cost-overrun & liability risks',
    level: 'High',
  },
  {
    title: 'Government Tender Contract',
    description: 'Compliance, termination & blacklisting risk',
    level: 'High',
  },
  {
    title: 'Insurance Agreement',
    description: 'Ambiguous terms may deny claims',
    level: 'Medium',
  },
  {
    title: 'Investment Agreement',
    description: 'Fraud, mismanagement risk',
    level: 'High',
  },
] as const;

const riskStyles: Record<
  string,
  {
    badgeVariant: 'destructive' | 'default' | 'secondary';
    icon: React.ElementType;
    className?: string;
  }
> = {
  High: {
    badgeVariant: 'destructive',
    icon: ShieldAlert,
  },
  Medium: {
    badgeVariant: 'default',
    icon: ShieldHalf,
    className: 'bg-amber-500 text-black hover:bg-amber-600',
  },
  Safe: {
    badgeVariant: 'secondary',
    icon: ShieldCheck,
    className: 'bg-green-500 text-white hover:bg-green-600',
  },
};

const RiskCard = ({
  title,
  description,
  level,
}: {
  title: string;
  description: string;
  level: 'High' | 'Medium' | 'Safe';
}) => {
  const style = riskStyles[level];
  const Icon = style.icon;

  return (
    <Card className="glass-card flex flex-col justify-between">
      <CardHeader>
        <div className="flex justify-between items-start gap-2">
          <CardTitle className="text-lg">{title}</CardTitle>
          <Badge variant={style.badgeVariant} className={style.className}>
            <Icon className="h-4 w-4 mr-2" />
            {level} Risk
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-muted-foreground text-sm">{description}</p>
        <Link href="/analyze" className="inline-block">
          <Button variant="ghost" size="sm" className="px-0 text-primary">
            Check your agreement <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
};

export default function RiskPage() {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | 'High' | 'Medium'>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return highRiskAgreements.filter((item) => {
      if (levelFilter !== 'All' && item.level !== levelFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [query, levelFilter]);

  return (
    <main>
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-2xl font-bold">
                🚨 High-Risk Agreements
              </CardTitle>
              <CardDescription>
                Common agreement types that frequently contain risky clauses.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Filter agreements..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-9 bg-transparent"
                />
              </div>
              {(['All', 'High', 'Medium'] as const).map((lvl) => (
                <Button
                  key={lvl}
                  variant={levelFilter === lvl ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setLevelFilter(lvl)}
                >
                  {lvl}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.length === 0 ? (
            <p className="col-span-full text-center text-muted-foreground py-8">
              No matching high-risk agreement categories found.
            </p>
          ) : (
            filtered.map((item) => (
              <RiskCard
                key={item.title}
                title={item.title}
                description={item.description}
                level={item.level}
              />
            ))
          )}
        </CardContent>
      </Card>
    </main>
  );
}
