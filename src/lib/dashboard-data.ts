export type CaseStatus = 'Open' | 'Closed' | 'Pending';
export type CaseType =
  | 'Corporate'
  | 'Civil'
  | 'Intellectual Property'
  | 'Employment';
export type Milestone = 'Case Created' | 'Investigation' | 'Hearing' | 'Closed';

export interface LegalMilestone {
  name: Milestone;
  completed: boolean;
  date?: string; // ISO String
}

export interface CaseRecord {
  id: string;
  title: string;
  status: CaseStatus;
  type: CaseType;
  createdAt: string; // ISO
  progress: number; // 0-100
  milestones: LegalMilestone[];
}

// Deterministic seeded generator to avoid SSR/client hydration mismatches
const generateMockCases = (): CaseRecord[] => {
  const records: CaseRecord[] = [];
  const statuses: CaseStatus[] = ['Open', 'Closed', 'Pending'];
  const types: CaseType[] = [
    'Corporate',
    'Civil',
    'Intellectual Property',
    'Employment',
  ];

  // Fixed anchor date so server and client render identically
  const anchorTime = Date.UTC(2026, 10, 15); // Nov 15, 2026
  const dayMs = 86_400_000;

  for (let i = 1; i <= 24; i++) {
    const status = statuses[(i * 7 + 3) % statuses.length];
    const type = types[i % types.length];

    let progress = 0;
    if (status === 'Closed') progress = 100;
    else if (status === 'Pending') progress = 15 + ((i * 9) % 30);
    else progress = 45 + ((i * 11) % 45);

    // Spread deterministically across the last 6 months (0..170 days)
    const daysAgo = (i * 7) % 170;
    const createdAtMs = anchorTime - daysAgo * dayMs;
    const date = new Date(createdAtMs);

    const milestones: LegalMilestone[] = [
      { name: 'Case Created', completed: true, date: date.toISOString() },
      {
        name: 'Investigation',
        completed: progress >= 25,
        date:
          progress >= 25
            ? new Date(createdAtMs + dayMs * 5).toISOString()
            : undefined,
      },
      {
        name: 'Hearing',
        completed: progress >= 70,
        date:
          progress >= 70
            ? new Date(createdAtMs + dayMs * 25).toISOString()
            : undefined,
      },
      {
        name: 'Closed',
        completed: progress === 100,
        date:
          progress === 100
            ? new Date(createdAtMs + dayMs * 50).toISOString()
            : undefined,
      },
    ];

    records.push({
      id: `CAS-20${i.toString().padStart(3, '0')}`,
      title: `${type} Matter #${i}`,
      status,
      type,
      createdAt: date.toISOString(),
      progress,
      milestones,
    });
  }

  return records.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
};

export const mockDashboardCases = generateMockCases();

export function getStats(cases: CaseRecord[]) {
  return {
    total: cases.length,
    open: cases.filter((c) => c.status === 'Open').length,
    closed: cases.filter((c) => c.status === 'Closed').length,
    pending: cases.filter((c) => c.status === 'Pending').length,
  };
}

export function getCasesPerMonth(cases: CaseRecord[]) {
  const monthlyMap = new Map<string, number>();
  const monthsStr = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  // Last 6 months anchored to the latest case date (deterministic)
  const anchor =
    cases.length > 0 ? new Date(cases[0].createdAt) : new Date(Date.UTC(2026, 10, 15));
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1));
    monthlyMap.set(monthsStr[d.getUTCMonth()], 0);
  }

  cases.forEach((c) => {
    const date = new Date(c.createdAt);
    const key = monthsStr[date.getUTCMonth()];
    if (monthlyMap.has(key)) {
      monthlyMap.set(key, monthlyMap.get(key)! + 1);
    }
  });

  return Array.from(monthlyMap.entries()).map(([month, count]) => ({
    month,
    cases: count,
  }));
}

export function getStatusDistribution(cases: CaseRecord[]) {
  const stats = getStats(cases);
  return [
    { name: 'Open', value: stats.open, fill: 'hsl(var(--chart-1))' },
    { name: 'Closed', value: stats.closed, fill: 'hsl(var(--chart-2))' },
    { name: 'Pending', value: stats.pending, fill: 'hsl(var(--chart-3))' },
  ];
}
