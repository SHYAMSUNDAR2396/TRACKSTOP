import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import AppRow from '../components/AppRow';
import StatCard from '../components/StatCard';
import useBlockPreferences from '../hooks/useBlockPreferences';
import useTrackerLog from '../hooks/useTrackerLog';
import useVpnState from '../hooks/useVpnState';
import { TrackerHit } from '../types';
import type { RootStackParamList } from '../../App';

type Props = StackScreenProps<RootStackParamList, 'Dashboard'>;

export default function DashboardScreen({ navigation }: Props) {
  const { isRunning, isLoading, start, stop } = useVpnState();
  const { hits, byApp } = useTrackerLog();
  const { getBlockedDomains } = useBlockPreferences();
  const [now, setNow] = useState<number>(Date.now());
  const feedAnim = useRef(new Animated.Value(80)).current;

  const blockedCount = useMemo(() => {
    return getBlockedDomains(hits).length;
  }, [getBlockedDomains, hits]);

  const latestHits = useMemo(() => hits.slice(0, 5), [hits]);

  const worstOffender = useMemo(() => byApp[0], [byApp]);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (latestHits.length === 0) {
      return;
    }

    feedAnim.setValue(80);
    Animated.spring(feedAnim, {
      toValue: 0,
      useNativeDriver: true,
      friction: 8,
      tension: 70,
    }).start();
  }, [feedAnim, latestHits]);

  const handleToggle = async () => {
    if (isRunning) {
      await stop();
      return;
    }
    await start();
  };

  const elapsedLabel = (timestamp: number): string => {
    const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
    if (diffSeconds <= 1) {
      return 'just now';
    }
    if (diffSeconds < 60) {
      return `${diffSeconds}s ago`;
    }
    const minutes = Math.floor(diffSeconds / 60);
    return `${minutes}m ago`;
  };

  const feedBg = (category: string): string => {
    const normalized = category.toLowerCase();
    if (normalized === 'ads') {
      return '#A32D2D';
    }
    if (normalized === 'analytics') {
      return '#854F0B';
    }
    return '#5F5E5A';
  };

  return (
    <View style={styles.container}>
      <View style={styles.liveFeedContainer}>
        <Text style={styles.liveFeedTitle}>Live Feed</Text>
        {latestHits.length === 0 ? (
          <View style={styles.liveFeedEmptyCard}>
            <Text style={styles.liveFeedEmptyText}>No tracker activity yet</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {latestHits.map((hit, index) => {
              const itemStyle = index === 0 ? { transform: [{ translateX: feedAnim }] } : undefined;
              return (
                <Animated.View
                  key={`${hit.appName}-${hit.domain}-${hit.timestamp}-${index}`}
                  style={[styles.liveFeedItem, { backgroundColor: feedBg(hit.category) }, itemStyle]}
                >
                  <Text style={styles.liveFeedApp} numberOfLines={1}>
                    {hit.appName}
                  </Text>
                  <Text style={styles.liveFeedDomain} numberOfLines={1}>
                    {hit.domain}
                  </Text>
                  <Text style={styles.liveFeedTime}>{elapsedLabel(hit.timestamp)}</Text>
                </Animated.View>
              );
            })}
          </ScrollView>
        )}
      </View>

      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>TrackStop</Text>
          <Text style={styles.subtitle}>
            {isRunning ? `Monitoring ${byApp.length} apps` : 'Not monitoring'}
          </Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('Report')}
          style={styles.reportButton}
        >
          <Text style={styles.reportButtonText}>Report</Text>
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <StatCard
          label="Blocked today"
          value={String(blockedCount)}
          color="#A32D2D"
        />
        <View style={styles.statsSpacer} />
        <StatCard label="Apps tracked" value={String(byApp.length)} color="#1A56A0" />
      </View>

      <Pressable
        onPress={handleToggle}
        disabled={isLoading}
        style={[styles.startStopButton, isRunning ? styles.stopButton : styles.startButton]}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.startStopButtonText}>
            {isRunning ? 'Stop Monitoring' : 'Start Monitoring'}
          </Text>
        )}
      </Pressable>

      {hits.length > 0 && worstOffender ? (
        <View style={styles.shameBanner}>
          <Text style={styles.shameText}>{`Today's worst offender: ${worstOffender.appName} (${worstOffender.trackerCount} trackers)`}</Text>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Worst offenders</Text>

      {hits.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Tap Start Monitoring to begin</Text>
        </View>
      ) : (
        <FlatList
          data={byApp}
          keyExtractor={(item) => item.appName}
          renderItem={({ item }) => {
            const topHit = item.hits[0] as TrackerHit | undefined;
            return (
              <AppRow
                appName={item.appName}
                hitCount={item.trackerCount}
                topDomain={topHit?.domain ?? 'Unknown domain'}
                topCategory={item.topCategory}
                privacyScore={item.privacyScore}
                onPress={() =>
                  navigation.navigate('AppDetail', {
                    appName: item.appName,
                    hits: item.hits,
                  })
                }
              />
            );
          }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  liveFeedContainer: {
    marginBottom: 14,
  },
  liveFeedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  liveFeedEmptyCard: {
    backgroundColor: '#F4F4F2',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 12,
  },
  liveFeedEmptyText: {
    color: '#5F5E5A',
    fontSize: 13,
  },
  liveFeedItem: {
    width: 210,
    borderRadius: 10,
    padding: 12,
    marginRight: 10,
  },
  liveFeedApp: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
  },
  liveFeedDomain: {
    color: '#FFFFFF',
    fontSize: 12,
    marginBottom: 4,
  },
  liveFeedTime: {
    color: '#FFFFFF',
    fontSize: 11,
    opacity: 0.9,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  subtitle: {
    fontSize: 14,
    color: '#5F5E5A',
    marginTop: 4,
  },
  reportButton: {
    backgroundColor: '#F4F4F2',
    borderColor: '#DDDDDD',
    borderWidth: 0.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  reportButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A56A0',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  statsSpacer: {
    width: 10,
  },
  startStopButton: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginBottom: 18,
  },
  startButton: {
    backgroundColor: '#1A56A0',
  },
  stopButton: {
    backgroundColor: '#A32D2D',
  },
  startStopButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 10,
  },
  shameBanner: {
    backgroundColor: '#A32D2D',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 14,
    marginBottom: 12,
  },
  shameText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    color: '#5F5E5A',
    fontSize: 14,
  },
  listContent: {
    paddingBottom: 16,
  },
});
