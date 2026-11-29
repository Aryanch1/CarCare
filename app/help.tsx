import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GhostButton } from '@/components/ui';
import { palette, type, useResponsive } from '@/lib/theme';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Red lights mean stop',
    body: 'A red warning light — oil pressure, brake system, coolant temperature — means pull over safely and switch the engine off. Driving on can turn a small fix into a very big bill, or put you in danger.',
  },
  {
    title: 'Amber lights mean book a shop soon',
    body: 'Amber lights (check engine, ABS, tyre pressure) usually mean the car is safe to drive for now, but get it checked within days. Avoid long trips until you know what it is.',
  },
  {
    title: 'Green lights are information',
    body: 'Green lights usually just tell you something is on — headlights, indicators, cruise control. No action needed.',
  },
  {
    title: 'If you smell fuel or burning',
    body: 'Switch the engine off, step away from the car, and call for help. Do not smoke, do not use your phone next to the car, and do not keep driving to see if it goes away.',
  },
  {
    title: 'CarCare is general information only',
    body: 'Decodes and answers in this app are general information, not a substitute for a qualified mechanic with the car in front of them. When in doubt, ask a professional.',
  },
  {
    title: 'Saving money without cutting corners',
    body: 'Regular oil changes, correct tyre pressures and catching a small leak early are the cheapest repairs there are. Skipping a service rarely saves money — it moves the cost to a bigger repair later.',
  },
];

export default function HelpScreen() {
  const router = useRouter();
  const { pad, contentMaxWidth } = useResponsive();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back" onPress={() => router.back()} />
        <Text style={styles.display}>Help &amp; safety</Text>
        <Text style={styles.intro}>The short version of staying safe on the road.</Text>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.card}>
            <Text style={styles.cardTitle}>{s.title}</Text>
            <Text style={styles.cardBody}>{s.body}</Text>
          </View>
        ))}
        <Text style={styles.footnote}>
          In an emergency, call your local emergency number. CarCare never stores bank details.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  display: { ...type.display, color: palette.ink, marginTop: 18 },
  intro: { ...type.body, color: palette.steel, marginTop: 6 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardTitle: { ...type.subtitle, color: palette.ink },
  cardBody: { ...type.body, color: palette.body, marginTop: 6 },
  footnote: { ...type.caption, color: palette.steel, marginTop: 18 },
});
