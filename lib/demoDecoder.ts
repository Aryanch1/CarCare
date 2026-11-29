import { WARNING_LIGHTS, lightById } from './data';
import type { Urgency, WarningLight } from './types';

/**
 * CarCare on-device demo decoder — honest, rule-based decoding used
 * when the backend is not reachable (no key, no backend). Every result
 * it produces is labelled DEMO in the UI. It never invents facts: a
 * light is looked up in the fixed database of 20 lights, a symptom is
 * matched against fixed rules, and anything unrecognised gets an
 * honest fallback that says so and points to a mechanic.
 *
 * Pure functions with no React Native imports, so this module can be
 * tested directly in Node.
 */

export interface DecodeResult {
  title: string;
  meaning: string;
  urgency: Urgency;
  likelyCause: string;
  steps: string[];
  source: 'demo' | 'live';
  lightId: string | null;
  matched: boolean;
}

export function decodeLight(lightId: string): DecodeResult {
  const light: WarningLight | undefined = lightById(lightId);
  if (!light) {
    return unknownFallback(`Warning light "${lightId}"`);
  }
  return {
    title: light.name,
    meaning: light.meaning,
    urgency: light.urgency,
    likelyCause: light.likelyCause,
    steps: light.steps,
    source: 'demo',
    lightId: light.id,
    matched: true,
  };
}

interface SymptomRule {
  match: RegExp;
  title: string;
  meaning: string;
  urgency: Urgency;
  likelyCause: string;
  steps: string[];
}

const SYMPTOM_RULES: SymptomRule[] = [
  {
    match: /squeal|squeak|screech|grind|grinding/i,
    title: 'Squealing or grinding brakes',
    meaning: 'A high-pitched squeal usually means the brake pads are worn down to their wear indicator. Grinding means metal on metal.',
    urgency: 'soon',
    likelyCause: 'Worn brake pads; if it grinds, the pads are gone and the discs are being damaged.',
    steps: [
      'Listen for whether it happens only when braking, or all the time.',
      'Book a brake inspection within days — grinding needs same-day attention.',
      'Do not wait: worn brakes take longer to stop the car.',
    ],
  },
  {
    match: /smell.*burn|burning smell|burnt smell/i,
    title: 'Burning smell',
    meaning: 'Something is overheating — brakes, oil dripping on a hot part, or an electrical fault.',
    urgency: 'stop',
    likelyCause: 'Oil leaking onto the exhaust, a sticking brake calliper, or wiring overheating.',
    steps: [
      'Pull over safely and switch the engine off.',
      'Look under the car for smoke, but do not touch anything hot.',
      'If you see smoke or the smell is strong, call for help rather than driving on.',
      'A brake smell after a long downhill can be normal — if it fades, mention it at your next service.',
    ],
  },
  {
    match: /vibrat|shak|wobbl|steering wheel.*shak/i,
    title: 'Vibration or shaking',
    meaning: 'The car shakes, most often at speed or when braking.',
    urgency: 'monitor',
    likelyCause: 'Unbalanced wheels, a buckled wheel, or warped brake discs if it shakes when braking.',
    steps: [
      'Note when it happens: at a certain speed, or only when braking.',
      'Have the wheels balanced — it is a quick, cheap check.',
      'If it shakes when braking, book a brake check soon.',
    ],
  },
  {
    match: /smell.*petrol|smell.*gas|fuel smell|gasoline/i,
    title: 'Smell of fuel',
    meaning: 'Fuel vapour is escaping somewhere it should not. Fuel leaks are a fire risk.',
    urgency: 'stop',
    likelyCause: 'A loose fuel cap, a cracked fuel line, or a leaking injector seal.',
    steps: [
      'Switch the engine off and do not smoke or use a phone near the car.',
      'Check the fuel cap is tight.',
      'If the smell stays, do not drive — call for help and have the fuel lines checked.',
    ],
  },
  {
    match: /overheat|temperature.*high|temp.*gauge.*red|steam/i,
    title: 'Engine overheating',
    meaning: 'The engine is running too hot. Driving on can warp the engine and turn a small fix into a big bill.',
    urgency: 'stop',
    likelyCause: 'Low coolant, a leak, a stuck thermostat, or a failed cooling fan.',
    steps: [
      'Pull over safely and switch the engine off.',
      'Wait at least 30 minutes before opening anything under the bonnet.',
      'Never open the coolant cap while the engine is hot.',
      'Once cool, check the coolant level or call for help.',
    ],
  },
  {
    match: /click|clicking|won.t start|wont start|crank|dead battery|no start/i,
    title: 'Car will not start',
    meaning: 'The engine turns over slowly, clicks, or does nothing at all.',
    urgency: 'soon',
    likelyCause: 'A flat or dying battery is the most common cause, followed by a faulty starter or loose terminals.',
    steps: [
      'Check the battery terminals are tight and free of white or green crust.',
      'Try a jump start with proper leads — red to positive, black to a metal ground.',
      'If it starts, drive for 30 minutes and have the battery tested the same day.',
      'If it clicks but never turns over, the starter or battery needs a shop.',
    ],
  },
  {
    match: /leak|puddle|fluid under|oil on (the )?(ground|driveway|floor)/i,
    title: 'Fluid leak under the car',
    meaning: 'Fluid is pooling under the car. The colour and feel narrow down what it is.',
    urgency: 'soon',
    likelyCause: 'Engine oil (dark brown), coolant (green, pink or orange, sweet smell), or transmission fluid (red).',
    steps: [
      'Put white paper under the leak to see the colour.',
      'Check the oil and coolant levels before driving.',
      'Book a shop soon — a small leak becomes a big repair if it runs dry.',
      'If the puddle is large or the fluid is red, do not drive far.',
    ],
  },
  {
    match: /rattle|clunk|knock|bang/i,
    title: 'Rattling or clunking noise',
    meaning: 'Something loose is knocking — often suspension, exhaust, or a heat shield.',
    urgency: 'soon',
    likelyCause: 'A worn suspension bush, a loose exhaust hanger, or a loose heat shield.',
    steps: [
      'Note when it happens: over bumps, when turning, or all the time.',
      'A heat shield rattle is cheap; a suspension clunk is not — get it looked at soon.',
      'Avoid rough roads until it is checked.',
    ],
  },
  {
    match: /smoke|exhaust.*smoke|white smoke|blue smoke|black smoke/i,
    title: 'Smoke from the exhaust',
    meaning: 'Exhaust smoke that is not just cold-morning vapour points to something burning inside the engine.',
    urgency: 'soon',
    likelyCause: 'White smoke can mean coolant burning; blue smoke means oil burning; black smoke means too much fuel.',
    steps: [
      'Note the colour and whether it stops once the engine is warm.',
      'Check the oil and coolant levels.',
      'Book a shop soon — blue or white smoke should not be ignored.',
    ],
  },
  {
    match: /pull|drift|steer.*(left|right)|wander/i,
    title: 'Car pulls to one side',
    meaning: 'The car drifts left or right when you hold the wheel straight.',
    urgency: 'monitor',
    likelyCause: 'Uneven tyre pressure, worn tyres, or wheel alignment out of spec.',
    steps: [
      'Check all tyre pressures first — it is the most common cause and free to fix.',
      'If the pressures are right, book a wheel alignment check.',
      'Check tyre wear: one side wearing faster than the other confirms alignment trouble.',
    ],
  },
];

const RULES: SymptomRule[] = SYMPTOM_RULES;

function unknownFallback(subject: string): DecodeResult {
  return {
    title: 'Not recognised',
    meaning: `${subject} is not in CarCare's on-device decoder. This is general information only — a qualified mechanic with the car in front of them can tell you more.`,
    urgency: 'monitor',
    likelyCause: 'Unknown — the demo decoder only covers the 20 common warning lights and the most frequent symptoms.',
    steps: [
      'Write down exactly what you see, hear or smell, and when it happens.',
      'Take a photo of the dashboard light or the area involved.',
      'Show the note and photo to a mechanic, or ask CarCare again with more detail.',
    ],
    source: 'demo',
    lightId: null,
    matched: false,
  };
}

export function decodeSymptom(text: string): DecodeResult {
  const clean = text.trim();
  if (!clean) return unknownFallback('An empty description');
  for (const rule of RULES) {
    if (rule.match.test(clean)) {
      return {
        title: rule.title,
        meaning: rule.meaning,
        urgency: rule.urgency,
        likelyCause: rule.likelyCause,
        steps: rule.steps,
        source: 'demo',
        lightId: null,
        matched: true,
      };
    }
  }
  return unknownFallback(`"${clean.length > 60 ? `${clean.slice(0, 57)}…` : clean}"`);
}

export function decode(input: { lightId?: string; symptom?: string }): DecodeResult {
  if (input.lightId) return decodeLight(input.lightId);
  if (input.symptom) return decodeSymptom(input.symptom);
  return unknownFallback('Nothing to decode');
}

/** The lights the decoder knows, for the Lights screen grid. */
export function allLights(): WarningLight[] {
  return WARNING_LIGHTS;
}

/** Suggested starter symptoms shown on the decoder screen. */
export const SUGGESTED_SYMPTOMS: string[] = [
  'My brakes squeal when I stop',
  'There is a burning smell after driving',
  'The car vibrates at motorway speed',
  'My car will not start, it just clicks',
  'There is a puddle under the car',
  'The steering wheel shakes when I brake',
];
