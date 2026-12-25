import { Destination, TripSpec } from '../types';
import { findDestination } from './destinations';

/*
 * Plans made for one person (by AI, from the starter planner, or by editing a guide) live in this browser.
 * A plan never changes once stored: every edit stores a new one, which is what makes Undo and Back work.
 */
const KEY = 'tourmate.plans';
const KEEP = 40;

type Stored = { id: string; at: number; plan: Destination };
const memory = new Map<string, Stored>();
let loaded = false;

const load = () => {
  if (loaded) return;
  loaded = true;
  try {
    (JSON.parse(localStorage.getItem(KEY) ?? '[]') as Stored[]).forEach(s => { if (!memory.has(s.id)) memory.set(s.id, s); });
  } catch { /* Private windows can refuse storage. Plans then last until the tab closes. */ }
};

const inUse = () => {
  try {
    return `${localStorage.getItem('tourmate.trips')}${localStorage.getItem('tourmate.bookings')}`;
  } catch { return ''; }
};

const save = () => {
  const used = inUse();
  const all = [...memory.values()].sort((a, b) => b.at - a.at);
  const keep = all.filter((s, i) => i < KEEP || used.includes(s.id));
  try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch { /* see load */ }
};

const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const findTripPlace = (id: string): Destination | undefined => {
  const guide = findDestination(id);
  if (guide) return guide;
  load();
  return memory.get(id)?.plan;
};

export const storePlan = (plan: Destination): Destination => {
  load();
  const id = newId();
  const stored = { ...plan, id, family: plan.family ?? id, match: undefined };
  memory.set(id, { id, at: Date.now(), plan: stored });
  save();
  return stored;
};

/** Writes swaps and removals into the plan itself, so the days can be edited freely. */
export const bake = (d: Destination, spec: TripSpec): Destination => ({
  ...d,
  days: d.days.map(day => day.flatMap(([slot, time]) => {
    const swap = spec.swaps[slot];
    return swap === '' ? [] : [[swap && d.stops.some(s => s.id === swap) ? swap : slot, time] as [string, string]];
  })),
});
