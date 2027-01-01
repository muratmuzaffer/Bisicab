'use client';

import { useCallback, useEffect, useState } from 'react';
import type { DriverEarningsRow } from '@/lib/earnings';
import { namesMatch } from '@/lib/utils';

export function useAllTimeEarnings(driverName?: string) {
  const [ranking, setRanking] = useState<DriverEarningsRow[]>([]);
  const [asOf, setAsOf] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/earnings', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) {
        setRanking((json.ranking as DriverEarningsRow[]) ?? []);
        setAsOf(typeof json.asOf === 'string' ? json.asOf : null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const myRow = (() => {
    if (!driverName?.trim()) return null;
    const index = ranking.findIndex((row) => namesMatch(row.driverName, driverName));
    if (index < 0) return null;
    return { rank: index + 1, row: ranking[index]! };
  })();

  return { ranking, asOf, loading, myRow, reload };
}
