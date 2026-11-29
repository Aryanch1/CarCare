import { useWindowDimensions } from 'react-native';

/**
 * CarCare design tokens — one consistent system for the whole app.
 *
 * Identity: "garage dashboard". Asphalt ink (#171A21) is the ground,
 * signal yellow (#FACC15) the ONE strong theme colour, steel gray
 * (#6B7280) the secondary, on paper (#F6F4EF). No orange accent, no
 * indigo/violet. Navigation is a flat labelled bottom tab bar
 * (Garage / Lights / Log / Settings) — deliberately unlike FixMate's
 * slate + safety-orange workbench, Chakra Petch display face and top
 * segmented tabs. Home leads with a gauge-cluster data hero (big
 * numbers: days to next service, health score, lights decoded) over a
 * car card, a warning-lights strip and a service timeline below.
 * Barlow Condensed (700/800) is the display face.
 */

export const palette = {
  // Asphalt ink — the ground.
  ink: '#171A21',
  inkDeep: '#0F1116',
  inkSoft: '#23262E',
  inkLight: '#3A3E48',
  // Signal yellow — the one accent, for key CTAs and highlights.
  yellow: '#FACC15',
  yellowDeep: '#EAB308',
  yellowSoft: '#FEF9C3',
  yellowPale: '#FEFCE8',
  // Steel gray — secondary accent for chips and numbers.
  steel: '#6B7280',
  steelDeep: '#4B5563',
  steelSoft: '#E5E7EB',
  // Status colors.
  stop: '#DC2626',
  stopSoft: '#FEE2E2',
  soon: '#D97706',
  soonSoft: '#FEF3C7',
  ok: '#15803D',
  okSoft: '#DCFCE7',
  // Ground — paper.
  ground: '#F6F4EF',
  body: '#3F444E',
  muted: '#9CA3AF',
  line: 'rgba(23, 26, 33, 0.12)',
  surface: '#FFFFFF',
  glass: 'rgba(255, 255, 255, 0.62)',
  glassStrong: 'rgba(255, 255, 255, 0.88)',
  sheet: 'rgba(255, 255, 255, 0.94)',
  aurora: ['#F6F4EF', '#FEFCE8', '#FEF9C3'] as const,
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  success: '#15803D',
  successSoft: '#DCFCE7',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  card: 30,
  sheet: 38,
  pill: 999,
  input: 24,
} as const;

/**
 * Display typeface — Barlow Condensed (bundled via
 * @expo-google-fonts/barlow-condensed, loaded in app/_layout.tsx).
 * Used for headlines, screen titles and big numbers; body text stays
 * on the system font.
 */
export const font = {
  display: 'BarlowCondensed_700Bold',
  displayHeavy: 'BarlowCondensed_800ExtraBold',
  bold: 'BarlowCondensed_700Bold',
} as const;

export const type = {
  display: { fontFamily: font.displayHeavy, fontSize: 38, lineHeight: 42, letterSpacing: 0.2 },
  displayWide: { fontFamily: font.displayHeavy, fontSize: 50, lineHeight: 54, letterSpacing: 0.2 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30, letterSpacing: 0.2 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '700' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.1 },
} as const;

export const shadows = {
  card: {
    shadowColor: '#171A21',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 6,
  },
  glow: {
    shadowColor: '#FACC15',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 8,
  },
  float: {
    shadowColor: '#171A21',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

export type Breakpoint = 'compact' | 'medium' | 'wide' | 'desktop';

export interface Responsive {
  breakpoint: Breakpoint;
  width: number;
  contentMaxWidth: number;
  pad: number;
  columns: number;
  twoPane: boolean;
  display: typeof type.display | typeof type.displayWide;
}

export function useResponsive(): Responsive {
  const { width } = useWindowDimensions();
  if (width < 600) {
    return { breakpoint: 'compact', width, contentMaxWidth: width, pad: 20, columns: 1, twoPane: false, display: type.display };
  }
  if (width < 840) {
    return { breakpoint: 'medium', width, contentMaxWidth: 640, pad: 28, columns: 1, twoPane: false, display: type.displayWide };
  }
  if (width < 1280) {
    return { breakpoint: 'wide', width, contentMaxWidth: 1024, pad: 32, columns: 2, twoPane: true, display: type.displayWide };
  }
  return { breakpoint: 'desktop', width, contentMaxWidth: 1120, pad: 40, columns: 3, twoPane: true, display: type.displayWide };
}
