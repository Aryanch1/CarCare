import Constants from 'expo-constants';

/**
 * CarCare runtime config.
 *
 * Decodes and car questions come from the Java backend (built by a
 * separate agent): GET /health, POST /api/decode, POST /api/ask. On
 * native, EXPO_PUBLIC_API_URL is the deployed origin; on web the app
 * calls the same-origin /api path. When no endpoint answers, the app
 * falls back to its on-device demo decoder (lib/demoDecoder.ts) and
 * labels the result DEMO — decodes are always available either way,
 * and nothing is ever presented as live when it is not.
 *
 * No key ever lives in this file or in app code; any key is
 * server-side only in the backend.
 */

/** Deployed backend origin for native, or '' to use same-origin /api on web. */
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/$/, '');

/** Default local backend origin used when no deployed URL is set. */
export const API_BASE_DEFAULT = 'http://localhost:8080';

/**
 * Set to true once the Firebase project for CarCare exists and the values
 * in lib/firebase.ts / lib/firebase.native.ts are the real web config.
 * No project exists yet — TODO-CARCARE placeholders in both files;
 * wiring is a publish step. Until then the app runs in local/guest mode
 * with the full accounts screens ready in code.
 */
export const firebaseConfigured = false;

/** 'live' when the backend answers, 'demo' while the on-device decoder is used. */
export const aiMode: 'live' | 'demo' = 'demo';

/** App name and version — read from app.json, the single version source. */
export const appName: string = Constants.expoConfig?.name ?? 'CarCare';
export const appVersion: string = Constants.expoConfig?.version ?? '1.0.0';

/** Figma design file for CarCare. */
export const figmaUrl = 'https://www.figma.com/design/T9pQDZBOPg0AV9EZCM3sjA';
