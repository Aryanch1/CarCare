import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BouncingDots, DemoBadge, Disclaimer, GhostButton, LiveBadge, PrimaryButton } from '@/components/ui';
import { askRemote } from '@/lib/ai';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';

const SUGGESTED = [
  'Is this quote fair? Oil change $85, brake pads $240',
  'How often should I change my oil?',
  'How long does a car battery last?',
  'When should I rotate my tyres?',
];

interface Message {
  role: 'user' | 'carcare';
  text: string;
  source?: 'live' | 'demo';
}

export default function AskScreen() {
  const router = useRouter();
  const { recordHistory } = useApp();
  const { pad, contentMaxWidth } = useResponsive();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async (q: string) => {
    const clean = q.trim();
    if (!clean || asking) return;
    setQuestion('');
    setError(null);
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setAsking(true);
    try {
      const result = await askRemote(clean);
      setMessages((prev) => [...prev, { role: 'carcare', text: result.answer, source: result.source }]);
      recordHistory({ kind: 'ask', title: clean.length > 60 ? `${clean.slice(0, 57)}…` : clean, lightId: null });
    } catch {
      setError('Something went wrong asking that. Try again.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <GhostButton label="← Back to garage" onPress={() => router.back()} />
        <Text style={styles.display}>Ask CarCare</Text>
        <Text style={styles.intro}>
          Noises, smells, quotes, service intervals — ask in plain words.
        </Text>

        {messages.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Try one of these</Text>
            {SUGGESTED.map((s) => (
              <Text key={s} style={styles.suggestion} onPress={() => void ask(s)}>
                “{s}”
              </Text>
            ))}
          </View>
        ) : (
          messages.map((m, i) => (
            <View key={i} style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.carBubble]}>
              <Text style={[styles.bubbleText, m.role === 'user' ? styles.userText : styles.carText]}>
                {m.text}
              </Text>
              {m.role === 'carcare' ? (
                <View style={styles.badgeRow}>
                  {m.source === 'live' ? <LiveBadge /> : <DemoBadge />}
                </View>
              ) : null}
            </View>
          ))
        )}
        {asking ? <BouncingDots /> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="Ask about your car…"
          placeholderTextColor={palette.muted}
          value={question}
          onChangeText={setQuestion}
          multiline
          autoCapitalize="none"
          onSubmitEditing={() => void ask(question)}
        />
        <PrimaryButton label="Ask" onPress={() => void ask(question)} disabled={!question.trim() || asking} />
        <Disclaimer />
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
  empty: { backgroundColor: palette.surface, borderRadius: 22, padding: 18, marginTop: 18, borderWidth: 1, borderColor: palette.line },
  emptyTitle: { ...type.subtitle, color: palette.ink, marginBottom: 8 },
  suggestion: { ...type.body, color: palette.steelDeep, paddingVertical: 6 },
  bubble: { borderRadius: 22, padding: 16, marginTop: 12, maxWidth: '92%' },
  userBubble: { backgroundColor: palette.ink, alignSelf: 'flex-end' },
  carBubble: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, alignSelf: 'flex-start' },
  bubbleText: { ...type.body },
  userText: { color: '#FFFFFF' },
  carText: { color: palette.body },
  badgeRow: { marginTop: 10 },
  input: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 18,
    fontSize: 16,
    color: palette.ink,
    marginTop: 18,
    minHeight: 56,
    textAlignVertical: 'top',
  },
  errorText: { color: palette.error, ...type.body, marginTop: 10 },
});
