import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type OnboardingScreenProps = {
  onFinish: () => Promise<void>;
};

type Slide = {
  title: string;
  body: string;
};

const slides: Slide[] = [
  {
    title: 'Your phone is a snitch',
    body:
      'Most apps quietly contact tracker domains in the background, collecting behavior signals you never consented to share.',
  },
  {
    title: 'We sit in the middle',
    body:
      'TrackStop runs a local VPN on your phone and inspects outgoing DNS traffic to reveal who each app is talking to.',
  },
  {
    title: "You're in control",
    body:
      'Block tracker categories per app, monitor live traffic, and export blocklists—without root access or sending your data to the cloud.',
  },
];

function Illustration({ index }: { index: number }) {
  if (index === 0) {
    return (
      <View style={styles.illustrationFrame}>
        <View style={styles.phoneShape}>
          <View style={styles.redDot} />
          <View style={styles.grayBar} />
          <View style={styles.grayBarShort} />
        </View>
        <View style={styles.signalCircleOuter}>
          <View style={styles.signalCircleInner} />
        </View>
      </View>
    );
  }

  if (index === 1) {
    return (
      <View style={styles.illustrationFrame}>
        <View style={styles.leftNode} />
        <View style={styles.middleShield} />
        <View style={styles.rightNode} />
        <View style={styles.linkLeft} />
        <View style={styles.linkRight} />
      </View>
    );
  }

  return (
    <View style={styles.illustrationFrame}>
      <View style={styles.controlCard}>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Ads</Text>
          <View style={styles.toggleOn} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Analytics</Text>
          <View style={styles.toggleOn} />
        </View>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Telemetry</Text>
          <View style={styles.toggleOff} />
        </View>
      </View>
    </View>
  );
}

export default function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const [index, setIndex] = useState<number>(0);
  const current = slides[index] as Slide;
  const isLast = index === slides.length - 1;

  const dots = useMemo(
    () =>
      slides.map((_, dotIndex) => (
        <View
          key={dotIndex}
          style={[
            styles.dot,
            dotIndex === index ? styles.dotActive : styles.dotInactive,
          ]}
        />
      )),
    [index],
  );

  return (
    <View style={styles.container}>
      <Illustration index={index} />
      <Text style={styles.title}>{current.title}</Text>
      <Text style={styles.body}>{current.body}</Text>

      <View style={styles.paginatorRow}>{dots}</View>

      <View style={styles.actionsRow}>
        {index > 0 ? (
          <Pressable
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={() => setIndex((prev) => prev - 1)}
          >
            <Text style={styles.secondaryButtonText}>Back</Text>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}

        {isLast ? (
          <Pressable style={[styles.actionButton, styles.primaryButton]} onPress={onFinish}>
            <Text style={styles.primaryButtonText}>Start Protecting</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() => setIndex((prev) => prev + 1)}
          >
            <Text style={styles.primaryButtonText}>Next</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 28,
  },
  illustrationFrame: {
    height: 220,
    backgroundColor: '#F4F4F2',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    marginBottom: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  body: {
    fontSize: 16,
    color: '#5F5E5A',
    lineHeight: 24,
  },
  paginatorRow: {
    flexDirection: 'row',
    marginTop: 24,
    marginBottom: 18,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  dotActive: {
    backgroundColor: '#1A56A0',
  },
  dotInactive: {
    backgroundColor: '#DDDDDD',
  },
  actionsRow: {
    marginTop: 'auto',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionButton: {
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButton: {
    backgroundColor: '#1A56A0',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#F4F4F2',
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
  },
  secondaryButtonText: {
    color: '#1A1A1A',
    fontSize: 15,
    fontWeight: '600',
  },
  spacer: {
    width: 72,
  },
  phoneShape: {
    width: 108,
    height: 160,
    borderRadius: 18,
    borderColor: '#1A1A1A',
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    padding: 12,
    justifyContent: 'center',
  },
  redDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#A32D2D',
    marginBottom: 10,
  },
  grayBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#DDDDDD',
    marginBottom: 8,
  },
  grayBarShort: {
    height: 10,
    width: 56,
    borderRadius: 5,
    backgroundColor: '#DDDDDD',
  },
  signalCircleOuter: {
    position: 'absolute',
    right: 38,
    top: 56,
    width: 64,
    height: 64,
    borderRadius: 32,
    borderColor: '#A32D2D',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signalCircleInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#A32D2D',
  },
  leftNode: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#A32D2D',
    position: 'absolute',
    left: 58,
  },
  middleShield: {
    width: 62,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#1A56A0',
    position: 'absolute',
  },
  rightNode: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0F6E56',
    position: 'absolute',
    right: 58,
  },
  linkLeft: {
    width: 58,
    height: 4,
    backgroundColor: '#5F5E5A',
    position: 'absolute',
    left: 98,
  },
  linkRight: {
    width: 58,
    height: 4,
    backgroundColor: '#5F5E5A',
    position: 'absolute',
    right: 98,
  },
  controlCard: {
    width: 220,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 0.5,
    borderColor: '#DDDDDD',
    padding: 14,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  toggleLabel: {
    fontSize: 15,
    color: '#1A1A1A',
  },
  toggleOn: {
    width: 34,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0F6E56',
  },
  toggleOff: {
    width: 34,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DDDDDD',
  },
});
