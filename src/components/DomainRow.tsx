import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

type DomainRowProps = {
  domain: string;
  category: string;
  owner: string;
  isBlocked: boolean;
  onToggleBlock: () => void;
};

const categoryDotColor = (category: string): string => {
  const value = category.toLowerCase();
  if (value === 'ads') {
    return '#A32D2D';
  }
  if (value === 'analytics') {
    return '#854F0B';
  }
  return '#5F5E5A';
};

export default function DomainRow({
  domain,
  category,
  owner,
  isBlocked,
  onToggleBlock,
}: DomainRowProps) {
  return (
    <View style={styles.card}>
      <View style={styles.leftSection}>
        <View style={[styles.dot, { backgroundColor: categoryDotColor(category) }]} />
        <View style={styles.textContainer}>
          <Text style={styles.domain}>{domain}</Text>
          <Text style={styles.owner}>{owner}</Text>
        </View>
      </View>

      <Switch
        value={isBlocked}
        onValueChange={onToggleBlock}
        trackColor={{ false: '#DDDDDD', true: '#1A56A0' }}
        thumbColor="#FFFFFF"
      />
    </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  domain: {
    fontSize: 14,
    color: '#1A1A1A',
    fontFamily: 'monospace',
    marginBottom: 3,
  },
  owner: {
    fontSize: 12,
    color: '#5F5E5A',
  },
});
