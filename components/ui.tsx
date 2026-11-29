import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { palette, radii, shadows, type } from '@/lib/theme';
import type { Urgency } from '@/lib/types';
import { URGENCY_LABEL } from '@/lib/types';

/** Two-layer frosted glass: outer view carries background + shadow, inner overflow:hidden view clips the BlurView. A bare BlurView paints a hard white plate on Android. */
export function GlassCard({
  children,
  style,
  tint = 'light',
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  tint?: 'light' | 'dark';
}) {
  return (
    <View style={[styles.glassOuter, style]}>
      <View style={styles.glassClip}>
        <BlurView
          intensity={tint === 'dark' ? 40 : 18}
          tint={tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.glassInner}>{children}</View>
      </View>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={[animated, { opacity: disabled ? 0.55 : 1 }]}>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        disabled={disabled}
        accessibilityRole="button"
      >
        <LinearGradient
          colors={[palette.yellow, palette.yellowDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.primaryButton, shadows.glow]}
        >
          <Text style={styles.primaryButtonText}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function GhostButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 12, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 10, stiffness: 260 });
        }}
        accessibilityRole="button"
        style={styles.ghostButton}
      >
        <Text style={styles.ghostButtonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable
        onPress={() => {
          scale.value = withSpring(1.12, { damping: 8, stiffness: 400 }, () => {
            scale.value = withSpring(1, { damping: 10, stiffness: 300 });
          });
          onPress();
        }}
        accessibilityRole="button"
        style={[styles.chip, selected ? styles.chipSelected : styles.chipPlain]}
      >
        <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextPlain]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.field}
        placeholderTextColor={palette.muted}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

/** Bouncing-dots loading state — never a frozen button or a stock spinner. */
export function BouncingDots({ color = palette.ink }: { color?: string }) {
  const d1 = useSharedValue(0);
  const d2 = useSharedValue(0);
  const d3 = useSharedValue(0);
  useEffect(() => {
    d1.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d2.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
    d3.value = withRepeat(withTiming(-6, { duration: 320 }), -1, true);
  }, [d1, d2, d3]);
  const s1 = useAnimatedStyle(() => ({ transform: [{ translateY: d1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ translateY: d2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ translateY: d3.value }] }));
  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, { backgroundColor: color }, s1]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s2]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, s3]} />
    </View>
  );
}

export function DemoBadge() {
  return (
    <View style={styles.demoBadge}>
      <Text style={styles.demoBadgeText}>DEMO</Text>
    </View>
  );
}

export function LiveBadge() {
  return (
    <View style={styles.liveBadge}>
      <Text style={styles.liveBadgeText}>LIVE</Text>
    </View>
  );
}

export function Disclaimer() {
  return (
    <View style={styles.disclaimer}>
      <Text style={styles.disclaimerText}>
        General information only — not a substitute for a qualified mechanic. If anything feels
        unsafe, stop driving and get help.
      </Text>
    </View>
  );
}

const URGENCY_STYLE: Record<Urgency, { bg: string; text: string }> = {
  stop: { bg: palette.error, text: '#FFFFFF' },
  soon: { bg: palette.soon, text: '#FFFFFF' },
  monitor: { bg: palette.success, text: '#FFFFFF' },
};

/** Big coloured urgency banner for detail screens. */
export function UrgencyBanner({ urgency }: { urgency: Urgency }) {
  const style = URGENCY_STYLE[urgency];
  return (
    <View style={[styles.urgencyBanner, { backgroundColor: style.bg }]}>
      <Text style={[styles.urgencyText, { color: style.text }]}>{URGENCY_LABEL[urgency]}</Text>
    </View>
  );
}

/** Flat labelled bottom tab bar (Garage / Lights / Log / Settings). */
const TABS = [
  { route: '/', label: 'Garage', icon: '🏠' },
  { route: '/lights', label: 'Lights', icon: '💡' },
  { route: '/log', label: 'Log', icon: '🧾' },
  { route: '/settings', label: 'Settings', icon: '⚙️' },
] as const;

export function TabBar({ current }: { current: string }) {
  const router = useRouter();
  return (
    <View style={styles.tabBar}>
      {TABS.map((tab) => {
        const active = current === tab.route;
        return (
          <Pressable
            key={tab.route}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                router.replace(tab.route as never);
              }
            }}
            accessibilityRole="button"
            style={styles.tabItem}
          >
            <Text style={[styles.tabIcon, active ? styles.tabActive : styles.tabInactive]}>
              {tab.icon}
            </Text>
            <Text style={[styles.tabLabel, active ? styles.tabActive : styles.tabInactive]}>
              {tab.label}
            </Text>
            {active ? <View style={styles.tabDot} /> : <View style={styles.tabDotIdle} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  glassOuter: {
    borderRadius: radii.card,
    ...shadows.card,
  },
  glassClip: {
    borderRadius: radii.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.7)',
  },
  glassInner: {
    padding: 18,
  },
  primaryButton: {
    borderRadius: radii.pill,
    paddingVertical: 15,
    paddingHorizontal: 26,
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: palette.ink,
  },
  ghostButton: {
    borderRadius: radii.pill,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  ghostButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: palette.ink,
  },
  chip: {
    borderRadius: radii.pill,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  chipPlain: {
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  chipSelected: {
    backgroundColor: palette.ink,
    borderWidth: 1,
    borderColor: palette.ink,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextPlain: { color: palette.ink },
  chipTextSelected: { color: palette.yellow },
  fieldWrap: {
    marginBottom: 14,
  },
  fieldLabel: {
    ...type.label,
    color: palette.steel,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  field: {
    backgroundColor: palette.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: palette.line,
    paddingVertical: 13,
    paddingHorizontal: 18,
    fontSize: 16,
    color: palette.ink,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  demoBadge: {
    backgroundColor: palette.ink,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
  },
  demoBadgeText: {
    color: palette.yellow,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  liveBadge: {
    backgroundColor: palette.success,
    borderRadius: radii.pill,
    paddingVertical: 3,
    paddingHorizontal: 9,
    alignSelf: 'flex-start',
  },
  liveBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  disclaimer: {
    backgroundColor: palette.yellowSoft,
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
  },
  disclaimerText: {
    ...type.caption,
    color: palette.steelDeep,
  },
  urgencyBanner: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginVertical: 12,
  },
  urgencyText: {
    fontFamily: 'BarlowCondensed_800ExtraBold',
    fontSize: 24,
    letterSpacing: 0.5,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    paddingBottom: 10,
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  tabIcon: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  tabActive: { color: palette.ink },
  tabInactive: { color: palette.muted },
  tabDot: {
    width: 18,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.yellow,
    marginTop: 3,
  },
  tabDotIdle: {
    width: 18,
    height: 4,
    marginTop: 3,
  },
});
