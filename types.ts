import type { SceneKey } from './components/Scenes';

/** [latitude, longitude] */
export type LatLng = [number, number];

export type VehicleKind = 'bus' | 'train' | 'plane' | 'jeep' | 'boat' | 'cng' | 'rickshaw';
export type StopKind = 'food' | 'nature' | 'culture' | 'water' | 'market';

export interface Stop {
  id: string;
  name: string;
  note: string;
  at: LatLng;
  kind: StopKind;
  /** Estimated cost in BDT for one person. */
  each?: number;
  /** Estimated cost in BDT shared by the whole group. */
  shared?: number;
}

export interface TravelOption {
  id: string;
  mode: VehicleKind;
  name: string;
  /** One-way fare in BDT for one person. */
  fare: number;
  hours: string;
  comfort: 1 | 2 | 3;
}

export interface StayOption {
  id: string;
  name: string;
  note: string;
  comfort: 1 | 2 | 3;
  /** Price of one room for one night. */
  room?: number;
  sleeps?: number;
  /** Price for one person for the whole trip, meals included (boat trips). */
  package?: number;
}

export interface Destination {
  id: string;
  name: string;
  bangla: string;
  scene: SceneKey;
  blurb: string;
  /** Guides only: words in a request that mean this place. */
  match?: RegExp;
  /** Where the plan came from. Guides have none. */
  source?: 'ai' | 'starter';
  /** Shared by every version of the same plan, so edits do not restart the page. */
  family?: string;
  district?: string;
  /** Where the trip starts. Dhaka when left out. */
  from?: Origin;
  hub: LatLng;
  minDays: number;
  /** Each day starts where the last one ended, instead of at the hub. */
  moves?: boolean;
  /** One list per day: [stop id, time]. */
  days: [string, string][][];
  stops: Stop[];
  /** Way from Dhaka. The chosen travel option drives the first leg. */
  route: { mode: VehicleKind; to: string; via: LatLng[] }[];
  travel: TravelOption[];
  stays: StayOption[];
  around: { mode: VehicleKind; name: string; perDay: number; seats: number };
  /** One-off return transfers after the main journey. */
  transfer?: { name: string; each?: number; vehicle?: number; seats?: number };
  tips: string[];
  /** Rules or closures people must know before they go. */
  warning?: { text: string; checked: string };
}

export interface Origin { name: string; bangla: string; at: LatLng }

/** Everything needed to rebuild a trip. Kept in the address bar, so a link is the whole trip. */
export interface TripSpec {
  to: string;
  days: number;
  people: number;
  budget?: number;
  stay?: string;
  go?: string;
  /** Planned stop id -> replacement stop id, or '' when removed. */
  swaps: Record<string, string>;
}

export interface PlannedStop {
  slot: string;
  time: string;
  stop: Stop;
  cost: number;
}

export interface DayPlan {
  day: number;
  stops: PlannedStop[];
  cost: number;
}

export interface Costs {
  travel: number;
  stay: number;
  food: number;
  activities: number;
}

export interface Trip {
  spec: TripSpec;
  destination: Destination;
  nights: number;
  rooms: number;
  travel: TravelOption | null;
  stay: StayOption | null;
  days: DayPlan[];
  costs: Costs;
  total: number;
  perPerson: number;
}

export type ViewState = 'landing' | 'planning' | 'trip' | 'book' | 'trips';
