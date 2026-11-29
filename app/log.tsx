import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DemoBadge, GhostButton, PrimaryButton, TabBar } from '@/components/ui';
import { useApp } from '@/lib/store';
import { palette, type, useResponsive } from '@/lib/theme';
import type { ServiceRecord } from '@/lib/types';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ServiceCard({
  service,
  onDone,
  onDelete,
}: {
  service: ServiceRecord;
  onDone: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{service.title}</Text>
          <Text style={styles.cardMeta}>
            {formatDate(service.dueDate)} · {service.dueMileage.toLocaleString()} mi
          </Text>
          <Text style={styles.cardMeta}>{service.shop}</Text>
          {service.notes ? <Text style={styles.cardNotes}>{service.notes}</Text> : null}
        </View>
        <Text style={styles.cost}>{service.cost != null ? `$${service.cost}` : '—'}</Text>
      </View>
      <View style={styles.cardFooter}>
        {service.isDemo ? <DemoBadge /> : null}
        <Text style={[styles.status, service.status === 'done' ? styles.statusDone : styles.statusDue]}>
          {service.status === 'done' ? '✓ Completed' : 'Upcoming'}
        </Text>
        <View style={{ flex: 1 }} />
        {service.status === 'upcoming' ? (
          <Pressable onPress={onDone} accessibilityRole="button" style={styles.donePill}>
            <Text style={styles.donePillText}>Mark done</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={onDelete} accessibilityRole="button" style={styles.deletePill}>
          <Text style={styles.deletePillText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function LogScreen() {
  const router = useRouter();
  const { upcomingServices, completedServices, totalSpend, markServiceDone, deleteService, history, clearHistory } =
    useApp();
  const { pad, contentMaxWidth, twoPane } = useResponsive();
  const [tab, setTab] = useState<'upcoming' | 'done' | 'history'>('upcoming');

  const shown = useMemo(
    () => (tab === 'upcoming' ? upcomingServices : tab === 'done' ? completedServices : []),
    [tab, upcomingServices, completedServices],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.kicker}>SERVICE LOG</Text>
        <Text style={styles.display}>Every service,{'\n'}every dollar.</Text>
        <View style={styles.spendCard}>
          <Text style={styles.spendLabel}>TOTAL SPEND ON COMPLETED SERVICES</Text>
          <Text style={styles.spendValue}>${totalSpend.toLocaleString()}</Text>
          <Text style={styles.spendMeta}>
            {completedServices.length} completed · {upcomingServices.length} upcoming
          </Text>
        </View>

        <View style={styles.tabs}>
          {(['upcoming', 'done', 'history'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              accessibilityRole="button"
              style={[styles.tab, tab === t ? styles.tabActive : styles.tabPlain]}
            >
              <Text style={[styles.tabText, tab === t ? styles.tabTextActive : styles.tabTextPlain]}>
                {t === 'upcoming' ? 'Upcoming' : t === 'done' ? 'Completed' : 'History'}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'history' ? (
          <>
            {history.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>No decodes yet.</Text>
                <Text style={styles.emptyText}>
                  Lights you decode and questions you ask show up here, so you can open them again in one tap.
                </Text>
              </View>
            ) : (
              history.map((h) => (
                <Pressable
                  key={h.id}
                  onPress={() => {
                    if (h.lightId) router.push(`/light/${h.lightId}`);
                  }}
                  style={styles.historyRow}
                >
                  <Text style={styles.historyTitle}>{h.title}</Text>
                  <Text style={styles.historyMeta}>
                    {h.kind === 'light' ? 'Warning light' : h.kind === 'symptom' ? 'Symptom' : 'Question'} ·{' '}
                    {new Date(h.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Text>
                </Pressable>
              ))
            )}
            {history.length > 0 ? (
              <View style={styles.clearRow}>
                <GhostButton label="Clear history" onPress={clearHistory} />
              </View>
            ) : null}
          </>
        ) : (
          <>
            {shown.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>
                  {tab === 'upcoming' ? 'Nothing due.' : 'No completed services yet.'}
                </Text>
                <Text style={styles.emptyText}>
                  {tab === 'upcoming'
                    ? 'Add a service below and CarCare will count down to it.'
                    : 'Mark an upcoming service done and it lands here with its cost.'}
                </Text>
              </View>
            ) : twoPane ? (
              <View style={styles.twoCol}>
                {shown.map((s) => (
                  <View key={s.id} style={styles.twoColItem}>
                    <ServiceCard
                      service={s}
                      onDone={() => markServiceDone(s.id, s.cost)}
                      onDelete={() => deleteService(s.id)}
                    />
                  </View>
                ))}
              </View>
            ) : (
              shown.map((s) => (
                <ServiceCard
                  key={s.id}
                  service={s}
                  onDone={() => markServiceDone(s.id, s.cost)}
                  onDelete={() => deleteService(s.id)}
                />
              ))
            )}
          </>
        )}

        <View style={styles.addCta}>
          <PrimaryButton label="+ Add a service" onPress={() => router.push('/add-service')} />
        </View>
      </ScrollView>
      <TabBar current="/log" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  kicker: { ...type.label, color: palette.steel, textTransform: 'uppercase' },
  display: { ...type.display, color: palette.ink, marginTop: 4 },
  spendCard: {
    backgroundColor: palette.ink,
    borderRadius: 30,
    padding: 20,
    marginTop: 16,
  },
  spendLabel: { ...type.caption, color: palette.steelSoft, textTransform: 'uppercase' },
  spendValue: { fontFamily: 'BarlowCondensed_800ExtraBold', fontSize: 48, color: palette.yellow, lineHeight: 52 },
  spendMeta: { ...type.body, color: palette.steelSoft, marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 8, marginTop: 18 },
  tab: { flex: 1, borderRadius: 999, paddingVertical: 10, alignItems: 'center' },
  tabPlain: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line },
  tabActive: { backgroundColor: palette.ink },
  tabText: { fontSize: 14, fontWeight: '700' },
  tabTextPlain: { color: palette.ink },
  tabTextActive: { color: palette.yellow },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
  },
  cardTop: { flexDirection: 'row', gap: 12 },
  cardTitle: { ...type.subtitle, color: palette.ink },
  cardMeta: { ...type.body, color: palette.steel, marginTop: 2 },
  cardNotes: { ...type.body, color: palette.body, marginTop: 6, fontStyle: 'italic' },
  cost: { fontFamily: 'BarlowCondensed_700Bold', fontSize: 26, color: palette.ink },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  status: { ...type.caption },
  statusDone: { color: palette.success },
  statusDue: { color: palette.soon },
  donePill: { backgroundColor: palette.ink, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12 },
  donePillText: { color: palette.yellow, fontSize: 12, fontWeight: '800' },
  deletePill: { borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: palette.line },
  deletePillText: { color: palette.error, fontSize: 12, fontWeight: '700' },
  empty: { backgroundColor: palette.surface, borderRadius: 22, padding: 20, marginTop: 12 },
  emptyTitle: { ...type.subtitle, color: palette.ink },
  emptyText: { ...type.body, color: palette.steel, marginTop: 4 },
  twoCol: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  twoColItem: { width: '48%' },
  historyRow: {
    backgroundColor: palette.surface,
    borderRadius: 18,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: palette.line,
  },
  historyTitle: { ...type.subtitle, color: palette.ink },
  historyMeta: { ...type.body, color: palette.steel, marginTop: 2 },
  clearRow: { marginTop: 10, alignSelf: 'flex-start' },
  addCta: { marginTop: 18 },
});
