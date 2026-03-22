import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type StatCardProps = {
  label: string;
  value: string;
  color?: string;
};

export default function StatCard({ label, value, color = '#1A56A0' }: StatCardProps) {
  return (
    <View style={styles.card}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#F4F4F2',
    borderRadius: 10,
    padding: 14,
  },
  value: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A56A0',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    color: '#5F5E5A',
  },
});
