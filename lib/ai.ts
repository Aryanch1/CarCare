import { Platform } from 'react-native';

import { API_BASE, API_BASE_DEFAULT } from './config';
import { decode as demoDecode, type DecodeResult } from './demoDecoder';

/**
 * CarCare backend client. The Java backend (built by a separate agent)
 * serves GET /health, POST /api/decode and POST /api/ask. When it does
 * not answer — no backend running, no network — every call falls back
 * to the on-device demo decoder and the result is labelled DEMO, so the
 * app is always useful and never presents demo output as live.
 */

function baseUrl(): string {
  if (API_BASE) return API_BASE;
  if (Platform.OS === 'web') return '';
  return API_BASE_DEFAULT;
}

async function postJson<T>(path: string, body: unknown, timeoutMs = 6000): Promise<T | null> {
  const url = `${baseUrl()}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface BackendDecode {
  meaning: string;
  urgency: string;
  likelyCause: string;
  steps: string[];
  source?: string;
}

/** Backend urgency values (STOP_NOW / BOOK_SOON / MONITOR) map to the app's short form. */
function normalizeUrgency(value: string): 'stop' | 'soon' | 'monitor' | null {
  const v = value.trim().toLowerCase().replace(/_/g, '-');
  if (v === 'stop' || v === 'stop-now') return 'stop';
  if (v === 'soon' || v === 'book-soon') return 'soon';
  if (v === 'monitor') return 'monitor';
  return null;
}

export async function decodeRemote(input: { lightId?: string; symptom?: string }): Promise<DecodeResult> {
  const live = await postJson<BackendDecode>('/api/decode', input);
  const urgency = live ? normalizeUrgency(live.urgency ?? '') : null;
  if (live && live.meaning && urgency) {
    return {
      title: input.lightId ?? 'Symptom',
      meaning: live.meaning,
      urgency,
      likelyCause: live.likelyCause ?? '',
      steps: live.steps ?? [],
      source: 'live',
      lightId: input.lightId ?? null,
      matched: true,
    };
  }
  const demo = demoDecode(input);
  return { ...demo, source: 'demo' };
}

export interface AskResult {
  answer: string;
  source: 'live' | 'demo';
}

const ASK_DEMO: { match: RegExp; answer: string }[] = [
  {
    match: /quote|fair|price|cost|how much/i,
    answer:
      'To judge a quote, ask the shop to break it into parts and labour, then compare the parts price with a parts store and the labour hours with the standard time for the job. A fair quote names the exact parts and the hourly rate. If the total is more than about a third above a second quote for the same work, ask the shop to explain the difference before you agree.',
  },
  {
    match: /oil|change oil|oil change/i,
    answer:
      'Most petrol cars need an oil change every 5,000 to 7,500 miles or once a year, whichever comes first — your handbook has the exact interval for your car. Full synthetic oil lasts longer than conventional oil. Check the level monthly with the dipstick: between the two marks is right, and dark oil alone is not a problem, it darkens as it works.',
  },
  {
    match: /battery/i,
    answer:
      'A car battery usually lasts 3 to 5 years. Short trips wear it out faster because the alternator never gets time to recharge it fully. If the car cranks slowly on cold mornings, have the battery tested — most parts stores test it free. Keep the terminals clean and tight.',
  },
  {
    match: /tyre|tire/i,
    answer:
      'Check tyre pressures monthly, cold, against the sticker inside the driver door — not the number on the tyre sidewall, which is the maximum. Rotate tyres every 5,000 to 7,500 miles so they wear evenly. Replace a tyre when the tread is at 2/32 inch, or when you see cracks, bulges or a nail in the sidewall.',
  },
];

export async function askRemote(question: string): Promise<AskResult> {
  const live = await postJson<{ answer: string }>('/api/ask', { question });
  if (live?.answer) return { answer: live.answer, source: 'live' };
  const clean = question.trim();
  for (const rule of ASK_DEMO) {
    if (rule.match.test(clean)) return { answer: rule.answer, source: 'demo' };
  }
  return {
    answer:
      'CarCare could not reach the live service, so here is the honest demo answer: that question is outside the on-device demo knowledge. As a rule of thumb, write down the symptom, when it happens and what changed recently, then check your handbook and ask a qualified mechanic with the car in front of them. The live service answers free-text questions like this when it is connected.',
    source: 'demo',
  };
}

/** True when the backend answers its health check. */
export async function backendAlive(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${baseUrl()}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}
