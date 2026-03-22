import React, { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import useTrackerLog from '../hooks/useTrackerLog';
import { AppSummary } from '../types';

export default function ReportScreen() {
  const { byApp, totalCount } = useTrackerLog();

  const sortedApps = useMemo(() => {
    return [...byApp].sort((a, b) => b.trackerCount - a.trackerCount);
  }, [byApp]);

  const generateReportText = (): string => {
    if (sortedApps.length === 0) {
      return 'No tracker data available yet.';
    }

    const generated = new Date().toLocaleString();
    const worst = sortedApps[0];
    const lines: string[] = [
      '=== TrackStop Privacy Report ===',
      `Generated: ${generated}`,
      '',
      'SUMMARY',
      `Total tracker calls blocked: ${totalCount}`,
      `Apps analysed: ${sortedApps.length}`,
      `Worst offender: ${worst.appName} (${worst.trackerCount} trackers)`,
      '',
      'PER-APP BREAKDOWN',
    ];

    sortedApps.forEach((app) => {
      const ownerSet = new Set(app.hits.map((hit) => hit.owner));
      const analyticsCount = app.hits.filter(
        (hit) => hit.category.toLowerCase() === 'analytics',
      ).length;
      const adsCount = app.hits.filter(
        (hit) => hit.category.toLowerCase() === 'ads',
      ).length;
      const telemetryCount = app.hits.filter(
        (hit) => hit.category.toLowerCase() === 'telemetry',
      ).length;

      lines.push(`${app.appName} — Privacy Score: ${app.privacyScore}/100`);
      lines.push(`  Contacted: ${Array.from(ownerSet).join(', ') || 'Unknown'}`);
      lines.push(
        `  Categories: Analytics (${analyticsCount}), Ads (${adsCount}), Telemetry (${telemetryCount})`,
      );
      lines.push('');
    });

    lines.push('SOURCES');
    lines.push('Tracker database: EasyPrivacy + Exodus Privacy + URLhaus');
    lines.push('Built with TrackStop — FOSS Hack 2026');

    return lines.join('\n');
  };

  const ShareReport = async () => {
    const report = generateReportText();
    await Share.share({
      message: report,
      title: 'TrackStop Privacy Report',
    });
  };

  const renderAppSection = ({ item }: { item: AppSummary }) => {
    const ownerSet = Array.from(new Set(item.hits.map((hit) => hit.owner)));
    const analyticsCount = item.hits.filter(
      (hit) => hit.category.toLowerCase() === 'analytics',
    ).length;
    const adsCount = item.hits.filter(
      (hit) => hit.category.toLowerCase() === 'ads',
    ).length;

    return (
      <View style={styles.card}>
        <Text style={styles.appHeader}>{item.appName}</Text>
        <Text style={styles.summarySentence}>
          {`${item.appName} contacted ${ownerSet.length} tracking companies while you used it.`}
        </Text>
        <Text style={styles.metaLabel}>Companies</Text>
        <Text style={styles.metaText}>{ownerSet.join(', ') || 'Unknown'}</Text>
        <Text style={styles.metaLabel}>Category breakdown</Text>
        <Text style={styles.metaText}>{`Analytics: ${analyticsCount} calls, Ads: ${adsCount} calls`}</Text>
      </View>
    );
  };

  if (sortedApps.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          No data yet. Start monitoring to see your privacy report.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={sortedApps}
        keyExtractor={(item) => item.appName}
        renderItem={renderAppSection}
        contentContainerStyle={styles.listContent}
      />

      <Pressable style={styles.exportButton} onPress={ShareReport}>
        <Text style={styles.exportButtonText}>Export Full Report</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  listContent: {
    paddingBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 14,
    marginBottom: 10,
  },
  appHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  summarySentence: {
    fontSize: 14,
    color: '#1A1A1A',
    marginBottom: 10,
  },
  metaLabel: {
    fontSize: 12,
    color: '#5F5E5A',
    fontWeight: '600',
    marginBottom: 4,
  },
  metaText: {
    fontSize: 13,
    color: '#1A1A1A',
    marginBottom: 8,
  },
  exportButton: {
    borderRadius: 10,
    backgroundColor: '#1A56A0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyText: {
    color: '#5F5E5A',
    textAlign: 'center',
    fontSize: 14,
  },
});
