import { useCallback, useEffect, useMemo, useState } from 'react';
import VpnBridge from '../VpnBridge';
import { AppSummary, TrackerHit } from '../types';

const calculatePrivacyScore = (appHits: TrackerHit[]): number => {
  const uniqueCompanies = new Set(appHits.map((hit) => hit.owner));
  const adsDomains = new Set(
    appHits
      .filter((hit) => hit.category.toLowerCase() === 'ads')
      .map((hit) => hit.domain),
  );
  const analyticsDomains = new Set(
    appHits
      .filter((hit) => hit.category.toLowerCase() === 'analytics')
      .map((hit) => hit.domain),
  );
  const hasTelemetry = appHits.some(
    (hit) => hit.category.toLowerCase() === 'telemetry',
  );

  let score = 100;
  score -= uniqueCompanies.size * 15;
  score -= adsDomains.size * 5;
  score -= analyticsDomains.size * 3;
  if (hasTelemetry) {
    score -= 10;
  }

  return Math.max(0, score);
};

export default function useTrackerLog() {
  const [hits, setHits] = useState<TrackerHit[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadInitialLog = async () => {
      try {
        const initialHits = await VpnBridge.getLog();
        if (isMounted) {
          setHits(initialHits);
        }
      } catch {
      }
    };

    loadInitialLog().catch(() => undefined);

    const unsubscribe = VpnBridge.onTrackerDetected((hit: TrackerHit) => {
      setHits((prev) => [hit, ...prev]);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const byApp = useMemo<AppSummary[]>(() => {
    const grouped = new Map<string, TrackerHit[]>();

    hits.forEach((hit) => {
      const existing = grouped.get(hit.appName) ?? [];
      existing.push(hit);
      grouped.set(hit.appName, existing);
    });

    const summaries: AppSummary[] = Array.from(grouped.entries()).map(
      ([appName, appHits]) => {
        const categoryCounts = new Map<string, number>();

        appHits.forEach((hit) => {
          const current = categoryCounts.get(hit.category) ?? 0;
          categoryCounts.set(hit.category, current + 1);
        });

        let topCategory = 'unknown';
        let topCount = -1;
        categoryCounts.forEach((count, category) => {
          if (count > topCount) {
            topCount = count;
            topCategory = category;
          }
        });

        return {
          appName,
          packageName: appName,
          hits: appHits,
          isBlocked: false,
          trackerCount: appHits.length,
          topCategory,
          privacyScore: calculatePrivacyScore(appHits),
        };
      },
    );

    return summaries.sort((a, b) => b.trackerCount - a.trackerCount);
  }, [hits]);

  const clear = useCallback(async () => {
    await VpnBridge.clearLog();
    setHits([]);
  }, []);

  return {
    hits,
    byApp,
    clear,
    totalCount: hits.length,
  };
}
