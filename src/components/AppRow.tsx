import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type AppRowProps = {
  appName: string;
  hitCount: number;
  topDomain: string;
  topCategory: string;
  privacyScore: number;
  onPress: () => void;
};

const categoryColorMap: Record<string, string> = {
  analytics: '#1A56A0',
  ads: '#A32D2D',
  marketing: '#854F0B',
  telemetry: '#5F5E5A',
};

export default function AppRow({
  appName,
  hitCount,
  topDomain,
  topCategory,
  privacyScore,
  onPress,
}: AppRowProps) {
  const normalizedCategory = topCategory.toLowerCase();
  const categoryColor = categoryColorMap[normalizedCategory] ?? '#5F5E5A';
  const scoreColor =
    privacyScore >= 80 ? '#0F6E56' : privacyScore >= 50 ? '#854F0B' : '#A32D2D';

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.leftSection}>
        <Text style={styles.appName}>{appName}</Text>
        <View style={[styles.categoryPill, { backgroundColor: categoryColor }]}>
          <Text style={styles.categoryText}>{topCategory}</Text>
        </View>
        <Text style={styles.domainText} numberOfLines={1}>
          {topDomain}
        </Text>
      </View>

      <View style={styles.rightSection}>
        <View style={[styles.scoreCircle, { borderColor: scoreColor }]}>
          <Text style={[styles.scoreText, { color: scoreColor }]}>{privacyScore}</Text>
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>{`${hitCount} trackers`}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  leftSection: {
    flex: 1,
    marginRight: 10,
  },
  appName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 6,
  },
  categoryPill: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
  },
  categoryText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  domainText: {
    fontSize: 12,
    color: '#5F5E5A',
  },
  badge: {
    backgroundColor: '#A32D2D',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  scoreCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '700',
  },
  badgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
