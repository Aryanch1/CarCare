import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, DemoBadge, Disclaimer, GhostButton, LiveBadge, UrgencyBanner } from '@/components/ui';
import { decodeRemote } from '@/lib/ai';
import { lightById } from '@/lib/data';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import { URGENCY_BLURB, type Urgency } from '@/lib/types';
import type { DecodeResult } from '@/lib/demoDecoder';

export default function LightDetailScreen() {
  const params = useLocalSearchParams<{
    id: string;
    title?: string;
    urgency?: string;
    meaning?: string;
    cause?: string;
    steps?: string;
    source?: string;
  }>();
  const router = useRouter();
  const { recordHistory } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [remoteResult, setRemoteResult] = useState<DecodeResult | null>(null);
  const [remoteLoading, setRemoteLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const recordedRef = React.useRef(false);

  // Symptom decodes arrive with the result already in the route params —
  // derive it during render instead of setting state in an effect.
  const symptomResult = React.useMemo<DecodeResult | null>(() => {
    if (params.id !== 'symptom' || !params.meaning) return null;
    let steps: string[] = [];
    try {
      steps = JSON.parse(params.steps ?? '[]') as string[];
    } catch {
      steps = [];
    }
    return {
      title: params.title ?? 'Symptom',
      meaning: params.meaning,
      urgency: (params.urgency as Urgency) ?? 'monitor',
      likelyCause: params.cause ?? '',
      steps,
      source: (params.source as 'live' | 'demo') ?? 'demo',
      lightId: null,
      matched: true,
    };
  }, [params.id, params.meaning, params.title, params.urgency, params.cause, params.steps, params.source]);

  // Symptom decodes arrive ready-made in the route params, so the
  // displayed result is the symptom result when present, else the
  // remotely-decoded (or demo-fallback) light result.
  const result = symptomResult ?? remoteResult;
  const loading = symptomResult ? false : remoteLoading;

  useEffect(() => {
    if (symptomResult) return;
    let alive = true;
    decodeRemote({ lightId: params.id })
      .then((r) => {
        if (!alive) return;
        setRemoteResult(r);
        if (r.matched && !recordedRef.current) {
          recordedRef.current = true;
          recordHistory({ kind: 'light', title: r.title, lightId: params.id });
        }
      })
      .catch(() => {
        if (alive) setError('Could not decode that light. Try again.');
      })
      .finally(() => {
        if (alive) setRemoteLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [params.id, symptomResult, recordHistory]);

  const light = params.id !== 'symptom' ? lightById(params.id) : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back to lights" onPress={() => router.back()} />
        {loading ? (
          <View style={styles.loading}>
            <BouncingDots />
            <Text style={styles.loadingText}>Decoding the light…</Text>
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : result ? (
          <>
            <View style={styles.titleRow}>
              {light ? <Text style={styles.glyph}>{light.glyph}</Text> : null}
              <Text style={styles.display}>{result.title}</Text>
            </View>
            <View style={styles.badgeRow}>
              {result.source === 'live' ? <LiveBadge /> : <DemoBadge />}
              <Text style={styles.sourceNote}>
                {result.source === 'live' ? 'Decoded by the live service.' : 'Decoded on-device (demo).'}
              </Text>
            </View>
            <UrgencyBanner urgency={result.urgency} />
            <Text style={styles.blurb}>{URGENCY_BLURB[result.urgency]}</Text>

            <Text style={styles.sectionTitle}>What it means</Text>
            <Text style={styles.body}>{result.meaning}</Text>

            <Text style={styles.sectionTitle}>Likely cause</Text>
            <Text style={styles.body}>{result.likelyCause}</Text>

            <Text style={styles.sectionTitle}>What to do next</Text>
            {result.steps.map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={[styles.body, { flex: 1 }]}>{step}</Text>
              </View>
            ))}
            {!result.matched ? (
              <View style={styles.unknownBox}>
                <Text style={styles.unknownText}>
                  This light or symptom is not in the on-device decoder yet. A mechanic with the
                  car in front of them can tell you more.
                </Text>
              </View>
            ) : null}
            <Disclaimer />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  loading: { alignItems: 'center', marginTop: 60 },
  loadingText: { ...type.body, color: palette.steel, marginTop: 8 },
  errorBox: { backgroundColor: palette.errorSoft, borderRadius: 22, padding: 20, marginTop: 16 },
  errorTitle: { ...type.subtitle, color: palette.error },
  errorText: { ...type.body, color: palette.steel, marginTop: 4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  glyph: { fontSize: 40, fontWeight: '800', color: palette.soon },
  display: { ...type.display, color: palette.ink, flex: 1 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  sourceNote: { ...type.caption, color: palette.steel },
  blurb: { ...type.bodyStrong, color: palette.ink, marginTop: 4 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 24, marginBottom: 8 },
  body: { ...type.body, color: palette.body },
  stepRow: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'flex-start' },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { color: palette.yellow, fontWeight: '800', fontSize: 14 },
  unknownBox: { backgroundColor: palette.yellowSoft, borderRadius: 16, padding: 14, marginTop: 8 },
  unknownText: { ...type.body, color: palette.steelDeep },
});
