import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Gauge } from '@/components/Gauge';
import { DemoBadge, GhostButton, GlassCard, PrimaryButton, TabBar } from '@/components/ui';
import { demoPhotoSource } from '@/lib/photos';
import { useApp } from '@/lib/store';
import { palette, radii, shadows, type, useResponsive } from '@/lib/theme';
import { WARNING_LIGHTS } from '@/lib/data';
import type { ServiceRecord } from '@/lib/types';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ServiceRow({ service, onDone }: { service: ServiceRecord; onDone: () => void }) {
  return (
    <View style={styles.serviceRow}>
      <View style={styles.serviceDot} />
      <View style={{ flex: 1 }}>
        <Text style={styles.serviceTitle}>{service.title}</Text>
        <Text style={styles.serviceMeta}>
          {formatDate(service.dueDate)} · {service.dueMileage.toLocaleString()} mi
          {service.cost != null ? ` · $${service.cost}` : ''}
        </Text>
        {service.isDemo ? <DemoBadge /> : null}
      </View>
      {service.status === 'upcoming' ? (
        <Pressable onPress={onDone} accessibilityRole="button" style={styles.donePill}>
          <Text style={styles.donePillText}>Mark done</Text>
        </Pressable>
      ) : (
        <Text style={styles.doneMark}>✓ Done</Text>
      )}
    </View>
  );
}

export default function GarageScreen() {
  const router = useRouter();
  const { car, nextService, daysToNextService, upcomingServices, completedServices, totalSpend, markServiceDone, showDemoData } =
    useApp();
  const { pad, contentMaxWidth, twoPane } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);
  const [needle, setNeedle] = useState(car.healthScore);
  const sweep = useSharedValue(0);
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sweep.value * 360}deg` }],
  }));

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Needle sweep: the gauge replays its spring on refresh.
    setNeedle(0);
    sweep.value = withSpring(1, { damping: 12, stiffness: 120 }, () => {
      sweep.value = 0;
    });
    setTimeout(() => {
      setNeedle(car.healthScore);
      setRefreshing(false);
    }, 900);
  }, [car.healthScore, sweep]);

  const hero = demoPhotoSource('car-hero');
  const redLights = WARNING_LIGHTS.filter((l) => l.color === 'red').slice(0, 4);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: pad, maxWidth: contentMaxWidth }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.yellow} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.kicker}>MY GARAGE</Text>
            <Text style={styles.display}>Never miss{'\n'}a service.</Text>
          </View>
          {Platform.OS === 'web' ? (
            <Pressable onPress={onRefresh} accessibilityRole="button" style={styles.refreshBtn}>
              <Animated.Text style={[styles.refreshIcon, sweepStyle]}>↻</Animated.Text>
              <Text style={styles.refreshLabel}>Refresh</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Gauge-cluster data hero */}
        <GlassCard style={styles.heroCard} tint="light">
          <View style={styles.heroTop}>
            <Gauge value={needle} max={100} label="Health score" />
            <View style={styles.heroStats}>
              <Text style={styles.bigNumber}>
                {daysToNextService == null ? '—' : daysToNextService}
              </Text>
              <Text style={styles.bigLabel}>days to next service</Text>
              <Text style={styles.nextService}>
                {nextService ? nextService.title : 'No service due'}
              </Text>
              <Text style={styles.heroMeta}>
                {nextService ? `${formatDate(nextService.dueDate)} · ${nextService.dueMileage.toLocaleString()} mi` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.statStrip}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{WARNING_LIGHTS.length}</Text>
              <Text style={styles.statLabel}>lights decoded</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{completedServices.length}</Text>
              <Text style={styles.statLabel}>services done</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>${totalSpend.toLocaleString()}</Text>
              <Text style={styles.statLabel}>total spend</Text>
            </View>
          </View>
        </GlassCard>

        {/* Car card */}
        <View style={[styles.carCard, shadows.card]}>
          {hero ? (
            <Image source={hero} style={styles.carImage} resizeMode="cover" />
          ) : (
            <View style={[styles.carImage, styles.carImageFallback]}>
              <Text style={styles.carFallbackText}>🚗</Text>
            </View>
          )}
          <View style={styles.carBody}>
            <View style={styles.carTitleRow}>
              <Text style={styles.carTitle}>
                {car.year} {car.make} {car.model}
              </Text>
              {showDemoData ? <DemoBadge /> : null}
            </View>
            <Text style={styles.carMeta}>
              {car.mileage.toLocaleString()} mi · {car.fuel} · Plate {car.plate}
            </Text>
            <View style={styles.carActions}>
              <PrimaryButton label="Decode a light" onPress={() => router.push('/lights')} />
              <GhostButton label="Ask CarCare" onPress={() => router.push('/ask')} />
            </View>
          </View>
        </View>

        {/* Warning-lights strip */}
        <Text style={styles.sectionTitle}>Know every warning light</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip}>
          {redLights.map((light) => (
            <Pressable
              key={light.id}
              onPress={() => router.push(`/light/${light.id}`)}
              accessibilityRole="button"
              style={styles.stripCard}
            >
              <Text style={[styles.stripGlyph, { color: palette.error }]}>{light.glyph}</Text>
              <Text style={styles.stripName}>{light.name}</Text>
              <Text style={styles.stripUrgency}>STOP NOW</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={() => router.push('/lights')}
            accessibilityRole="button"
            style={[styles.stripCard, styles.stripMore]}
          >
            <Text style={styles.stripMoreText}>See all {WARNING_LIGHTS.length} lights →</Text>
          </Pressable>
        </ScrollView>

        {/* Service timeline */}
        <Text style={styles.sectionTitle}>Service timeline</Text>
        {twoPane ? (
          <View style={styles.twoPane}>
            <View style={styles.pane}>
              <Text style={styles.paneTitle}>Upcoming</Text>
              {upcomingServices.length === 0 ? (
                <Text style={styles.emptyText}>Nothing due — add a service below.</Text>
              ) : (
                upcomingServices.map((s) => (
                  <ServiceRow key={s.id} service={s} onDone={() => markServiceDone(s.id, s.cost)} />
                ))
              )}
            </View>
            <View style={styles.pane}>
              <Text style={styles.paneTitle}>Completed</Text>
              {completedServices.length === 0 ? (
                <Text style={styles.emptyText}>No completed services yet.</Text>
              ) : (
                completedServices.map((s) => (
                  <ServiceRow key={s.id} service={s} onDone={() => undefined} />
                ))
              )}
            </View>
          </View>
        ) : (
          <>
            {upcomingServices.map((s) => (
              <ServiceRow key={s.id} service={s} onDone={() => markServiceDone(s.id, s.cost)} />
            ))}
            {completedServices.map((s) => (
              <ServiceRow key={s.id} service={s} onDone={() => undefined} />
            ))}
            {upcomingServices.length === 0 && completedServices.length === 0 ? (
              <Text style={styles.emptyText}>No services yet — add your first one.</Text>
            ) : null}
          </>
        )}
        <View style={styles.logCta}>
          <PrimaryButton label="Open service log" onPress={() => router.push('/log')} />
        </View>
      </ScrollView>
      <TabBar current="/" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.ground },
  scroll: { flex: 1 },
  content: { paddingTop: 12, paddingBottom: 28, alignSelf: 'center', width: '100%' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  kicker: { ...type.label, color: palette.steel, textTransform: 'uppercase' },
  display: { ...type.displayWide, color: palette.ink, marginTop: 4 },
  refreshBtn: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  refreshIcon: { fontSize: 22, color: palette.ink },
  refreshLabel: { fontSize: 11, fontWeight: '700', color: palette.steel },
  heroCard: { marginTop: 18 },
  heroTop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  heroStats: { flex: 1, minWidth: 150, paddingLeft: 8 },
  bigNumber: { fontFamily: 'BarlowCondensed_800ExtraBold', fontSize: 64, lineHeight: 66, color: palette.ink },
  bigLabel: { ...type.caption, color: palette.steel, textTransform: 'uppercase' },
  nextService: { ...type.subtitle, color: palette.ink, marginTop: 10 },
  heroMeta: { ...type.body, color: palette.steel },
  statStrip: { flexDirection: 'row', marginTop: 16, borderTopWidth: 1, borderTopColor: palette.line, paddingTop: 14 },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: 'BarlowCondensed_700Bold', fontSize: 26, color: palette.ink },
  statLabel: { ...type.caption, color: palette.steel, textTransform: 'uppercase', textAlign: 'center' },
  carCard: { backgroundColor: palette.surface, borderRadius: radii.card, overflow: 'hidden', marginTop: 18 },
  carImage: { width: '100%', height: 190 },
  carImageFallback: { backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' },
  carFallbackText: { fontSize: 64 },
  carBody: { padding: 18 },
  carTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  carTitle: { ...type.title, color: palette.ink },
  carMeta: { ...type.body, color: palette.steel, marginTop: 4 },
  carActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 26, marginBottom: 12 },
  strip: { marginHorizontal: -4 },
  stripCard: {
    width: 150,
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: palette.line,
  },
  stripGlyph: { fontSize: 30, fontWeight: '800' },
  stripName: { ...type.subtitle, color: palette.ink, marginTop: 8 },
  stripUrgency: { ...type.caption, color: palette.error, marginTop: 2 },
  stripMore: { backgroundColor: palette.ink, justifyContent: 'center' },
  stripMoreText: { fontFamily: 'BarlowCondensed_700Bold', fontSize: 20, color: palette.yellow },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.line,
    gap: 12,
  },
  serviceDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.yellow },
  serviceTitle: { ...type.subtitle, color: palette.ink },
  serviceMeta: { ...type.body, color: palette.steel, marginTop: 2 },
  donePill: { backgroundColor: palette.ink, borderRadius: radii.pill, paddingVertical: 8, paddingHorizontal: 12 },
  donePillText: { color: palette.yellow, fontSize: 12, fontWeight: '800' },
  doneMark: { ...type.caption, color: palette.success },
  twoPane: { flexDirection: 'row', gap: 16 },
  pane: { flex: 1 },
  paneTitle: { ...type.subtitle, color: palette.ink, marginBottom: 10 },
  emptyText: { ...type.body, color: palette.steel },
  logCta: { marginTop: 18 },
});
