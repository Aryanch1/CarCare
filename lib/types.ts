/** CarCare types — cars, warning lights, services, history, profile. */

export type Urgency = 'stop' | 'soon' | 'monitor';

export const URGENCY_LABEL: Record<Urgency, string> = {
  stop: 'STOP NOW',
  soon: 'BOOK A SHOP SOON',
  monitor: 'SAFE TO DRIVE, MONITOR',
};

export const URGENCY_BLURB: Record<Urgency, string> = {
  stop: 'Stop the car safely as soon as you can. Do not keep driving.',
  soon: 'Book a shop within the next few days. Avoid long trips until it is checked.',
  monitor: 'Safe to drive for now. Keep an eye on it and mention it at your next service.',
};

export interface WarningLight {
  id: string;
  name: string;
  /** Dashboard glyph, drawn as text so no icon font is needed. */
  glyph: string;
  /** Amber, red or green as it shows on the dash. */
  color: 'red' | 'amber' | 'green';
  urgency: Urgency;
  meaning: string;
  likelyCause: string;
  steps: string[];
  category: 'engine' | 'fluids' | 'brakes' | 'tyres' | 'electrical' | 'safety' | 'comfort';
}

export interface ServiceRecord {
  id: string;
  title: string;
  /** 'upcoming' shows in the countdown; 'done' in completed history. */
  status: 'upcoming' | 'done';
  dueDate: string;
  dueMileage: number;
  mileage: number | null;
  cost: number | null;
  shop: string;
  notes: string;
  isDemo: boolean;
  createdAt: number;
}

export interface CarProfile {
  make: string;
  model: string;
  year: number;
  mileage: number;
  plate: string;
  fuel: string;
  healthScore: number;
}

export interface HistoryEntry {
  id: string;
  at: number;
  kind: 'light' | 'symptom' | 'ask';
  title: string;
  lightId: string | null;
}

export interface UserProfile {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
  provider: string | null;
}
