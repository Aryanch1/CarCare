import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, Chip, DemoBadge, Disclaimer, GhostButton, PrimaryButton, TabBar } from '@/components/ui';
import { decodeRemote } from '@/lib/ai';
import { WARNING_LIGHTS } from '@/lib/data';
import { SUGGESTED_SYMPTOMS } from '@/lib/demoDecoder';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import { URGENCY_LABEL, type WarningLight } from '@/lib/types';

const CATEGORIES = ['All', 'Engine', 'Fluids', 'Brakes', 'Tyres', 'Electrical', 'Safety', 'Comfort'] as const;

const CATEGORY_KEY: Record<string, WarningLight['category'] | null> = {
  All: null,
  Engine: 'engine',
  Fluids: 'fluids',
  Brakes: 'brakes',
  Tyres: 'tyres',
  Electrical: 'electrical',
  Safety: 'safety',
  Comfort: 'comfort',
};

function LightCard({ light, onOpen }: { light: WarningLight; onOpen: () => void }) {
  const color = light.color === 'red' ? palette.error : light.color === 'amber' ? palette.soon : palette.success;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" style={styles.lightCard}>
      <Text style={[styles.glyph, { color }]}>{light.glyph}</Text>
      <Text style={styles.lightName}>{light.name}</Text>
      <Text style={[styles.lightUrgency, { color }]}>{URGENCY_LABEL[light.urgency]}</Text>
    </Pressable>
  );
}

export default function LightsScreen() {
  const router = useRouter();
  const { recordHistory } = useApp();
  const { pad, contentMaxWidth, columns } = useResponsive();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [symptom, setSymptom] = useState('');
  const [decoding, setDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cat = CATEGORY_KEY[category];
    return WARNING_LIGHTS.filter(
      (l) =>
        (!cat || l.category === cat) &&
        (!q || l.name.toLowerCase().includes(q) || l.meaning.toLowerCase().includes(q)),
    );
  }, [query, category]);

  const decodeSymptom = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setDecoding(true);
    setError(null);
    try {
      const result = await decodeRemote({ symptom: clean });
      recordHistory({ kind: 'symptom', title: result.title, lightId: null });
      router.push({
        pathname: '/light/[id]',
        params: { id: 'symptom', title: result.title, urgency: result.urgency, meaning: result.meaning, cause: result.likelyCause, steps: JSON.stringify(result.steps), source: result.source },
      } as never);
    } catch {
      setError('Something went wrong decoding that symptom. Try again.');
    } finally {
      setDecoding(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>WARNING LIGHT DECODER</Text>
        <Text style={styles.display}>Which light{'\n'}is on?</Text>
        <Text style={styles.intro}>
          Tap the light you see on your dashboard, or describe a noise, smell or vibration below.
        </Text>

        <TextInput
          style={styles.search}
          placeholder="Search lights, e.g. oil, brake, tyre…"
          placeholderTextColor={palette.muted}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
        />
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>

        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No light matches that search.</Text>
            <Text style={styles.emptyText}>Try a different word, or describe the symptom below.</Text>
          </View>
        ) : (
          <View style={[styles.grid, { flexDirection: columns > 1 ? 'row' : 'column', flexWrap: 'wrap' }]}>
            {filtered.map((light) => (
              <View key={light.id} style={{ width: columns > 1 ? '48%' : '100%', marginBottom: 10, marginRight: columns > 1 ? '2%' : 0 }}>
                <LightCard light={light} onOpen={() => router.push(`/light/${light.id}`)} />
              </View>
            ))}
          </View>
        )}

        <Text style={styles.sectionTitle}>Describe a symptom</Text>
        <TextInput
          style={[styles.search, styles.symptomInput]}
          placeholder="e.g. squealing when I brake, burning smell…"
          placeholderTextColor={palette.muted}
          value={symptom}
          onChangeText={setSymptom}
          multiline
          autoCapitalize="none"
        />
        <View style={styles.chips}>
          {SUGGESTED_SYMPTOMS.slice(0, 4).map((s) => (
            <Chip key={s} label={s} selected={false} onPress={() => setSymptom(s)} />
          ))}
        </View>
        {decoding ? (
          <BouncingDots />
        ) : (
          <PrimaryButton label="Decode symptom" onPress={() => void decodeSymptom(symptom)} disabled={!symptom.trim()} />
        )}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <View style={styles.demoRow}>
          <DemoBadge />
          <Text style={styles.demoNote}>Decoder runs on-device until the live service is connected.</Text>
        </View>
        <Disclaimer />
        <View style={{ height: 16 }} />
        <GhostButton label="Ask a car question instead" onPress={() => router.push('/ask')} />
      </ScrollView>
      <TabBar current="/lights" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.steel, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  intro: { ...type.body, color: palette.steel, marginTop: 8 },
  search: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 18,
    fontSize: 16,
    color: palette.ink,
    marginTop: 16,
  },
  symptomInput: { minHeight: 64, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 },
  grid: { marginTop: 8 },
  lightCard: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.line,
    minHeight: 120,
  },
  glyph: { fontSize: 32, fontWeight: '800' },
  lightName: { ...type.subtitle, color: palette.ink, marginTop: 8 },
  lightUrgency: { ...type.caption, marginTop: 4 },
  empty: { backgroundColor: palette.surface, borderRadius: 22, padding: 20, marginTop: 12 },
  emptyTitle: { ...type.subtitle, color: palette.ink },
  emptyText: { ...type.body, color: palette.steel, marginTop: 4 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 26, marginBottom: 4 },
  errorText: { color: palette.error, ...type.body, marginTop: 10 },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  demoNote: { ...type.caption, color: palette.steel, flex: 1 },
});
