/** CarCare demo photos, shipped in the app (assets/car-hero.webp, assets/dashboard.webp). */
const DEMO_PHOTOS: Record<string, number> = {
  'car-hero': require('../assets/car-hero.webp'),
  dashboard: require('../assets/dashboard.webp'),
};

/** Bundled image source for a demo photo key, or null when the file is absent. */
export function demoPhotoSource(photoKey: string): number | null {
  return DEMO_PHOTOS[photoKey] ?? null;
}
