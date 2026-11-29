import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { palette } from '@/lib/theme';

const AnimatedLine = Animated.createAnimatedComponent(Line);

/**
 * Speedometer gauge. The needle sweeps with a spring to the given
 * fraction (0–1) of the dial — the pull-to-refresh motif: on the
 * Garage screen the needle sweeps as the user pulls, and on release
 * the gauge fills. On web the same animation runs from the header
 * refresh button.
 */
export function Gauge({
  value,
  max,
  label,
  size = 190,
}: {
  value: number;
  max: number;
  label: string;
  size?: number;
}) {
  const fraction = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const angle = useSharedValue(-120);

  useEffect(() => {
    angle.value = withSpring(-120 + fraction * 240, { damping: 14, stiffness: 120 });
  }, [fraction, angle]);

  const cx = size / 2;
  const cy = size / 2 + 8;
  const r = size / 2 - 14;
  const needleProps = useAnimatedProps(() => {
    const rad = (angle.value * Math.PI) / 180;
    return {
      x1: cx,
      y1: cy,
      x2: cx + Math.cos(rad) * (r - 18),
      y2: cy + Math.sin(rad) * (r - 18),
    };
  });

  const arcPath = describeArc(cx, cy, r, -120, 120);

  return (
    <View style={[styles.wrap, { width: size, height: size * 0.72 }]}>
      <Svg width={size} height={size * 0.72} viewBox={`0 0 ${size} ${size * 0.72}`}>
        <Path d={arcPath} stroke={palette.steelSoft} strokeWidth={12} fill="none" strokeLinecap="round" />
        <Path
          d={describeArc(cx, cy, r, -120, -120 + fraction * 240)}
          stroke={palette.yellow}
          strokeWidth={12}
          fill="none"
          strokeLinecap="round"
        />
        <G>
          {[0, 25, 50, 75, 100].map((pct) => {
            const a = ((-120 + (pct / 100) * 240) * Math.PI) / 180;
            const x1 = cx + Math.cos(a) * (r - 16);
            const y1 = cy + Math.sin(a) * (r - 16);
            const x2 = cx + Math.cos(a) * (r - 26);
            const y2 = cy + Math.sin(a) * (r - 26);
            const tx = cx + Math.cos(a) * (r - 40);
            const ty = cy + Math.sin(a) * (r - 40);
            return (
              <G key={pct}>
                <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={palette.steel} strokeWidth={2} />
                <SvgText x={tx} y={ty + 4} fontSize={11} fill={palette.steel} textAnchor="middle">
                  {pct}
                </SvgText>
              </G>
            );
          })}
        </G>
        <AnimatedLine animatedProps={needleProps} stroke={palette.ink} strokeWidth={4} strokeLinecap="round" />
        <Circle cx={cx} cy={cy} r={10} fill={palette.ink} />
        <Circle cx={cx} cy={cy} r={4} fill={palette.yellow} />
      </Svg>
      <View style={styles.readout}>
        <Text style={styles.value}>{Math.round(value)}</Text>
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    position: 'relative',
  },
  readout: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 6,
    alignItems: 'center',
  },
  value: {
    fontFamily: 'BarlowCondensed_800ExtraBold',
    fontSize: 34,
    color: palette.ink,
    lineHeight: 36,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: palette.steel,
    textTransform: 'uppercase',
  },
});
