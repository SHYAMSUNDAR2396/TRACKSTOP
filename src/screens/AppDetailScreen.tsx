import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { StackScreenProps } from '@react-navigation/stack';
import DomainRow from '../components/DomainRow';
import useBlockPreferences from '../hooks/useBlockPreferences';
import VpnBridge from '../VpnBridge';
import type { RootStackParamList } from '../../App';

type Props = StackScreenProps<RootStackParamList, 'AppDetail'>;

type DomainSummary = {
  domain: string;
  category: string;
  owner: string;
};

export default function AppDetailScreen({ route }: Props) {
  const { appName, hits } = route.params;
  const { isBlocked, toggleCategory } = useBlockPreferences();

  const domainRows = useMemo<DomainSummary[]>(() => {
    const domainMap = new Map<string, DomainSummary>();

    hits.forEach((hit) => {
      if (!domainMap.has(hit.domain)) {
        domainMap.set(hit.domain, {
          domain: hit.domain,
          category: hit.category,
          owner: hit.owner,
        });
      }
    });

    return Array.from(domainMap.values());
  }, [hits]);

  const stats = useMemo(() => {
    const uniqueDomains = new Set(hits.map((hit) => hit.domain)).size;
    const uniqueCompanies = new Set(hits.map((hit) => hit.owner)).size;
    return {
      totalCalls: hits.length,
      uniqueDomains,
      uniqueCompanies,
    };
  }, [hits]);

  const exportBlocklist = async () => {
    try {
      const filePath = await VpnBridge.exportBlocklist();
      await Share.share({
        url: `file://${filePath}`,
        message: filePath,
      });
    } catch {
      Alert.alert('Export failed', 'Could not export blocklist right now.');
    }
  };

  const renderItem = ({ item }: { item: DomainSummary }) => (
    <DomainRow
      domain={item.domain}
      category={item.category}
      owner={item.owner}
      isBlocked={isBlocked(appName, item.category)}
      onToggleBlock={() => {
        toggleCategory(appName, item.category).catch(() => undefined);
      }}
    />
  );

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>{appName}</Text>

      <View style={styles.statsCard}>
        <Text style={styles.statText}>Total tracker calls: {stats.totalCalls}</Text>
        <Text style={styles.statText}>Unique domains: {stats.uniqueDomains}</Text>
        <Text style={styles.statText}>Unique companies: {stats.uniqueCompanies}</Text>
      </View>

      <Text style={styles.sectionTitle}>Domains contacted</Text>

      <FlatList
        data={domainRows}
        keyExtractor={(item) => item.domain}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <Pressable style={styles.exportButton} onPress={exportBlocklist}>
        <Text style={styles.exportButtonText}>Export as Pi-hole blocklist</Text>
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
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 10,
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 14,
    marginBottom: 14,
  },
  statText: {
    fontSize: 14,
    color: '#1A1A1A',
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 10,
  },
  listContent: {
    paddingBottom: 10,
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
});
