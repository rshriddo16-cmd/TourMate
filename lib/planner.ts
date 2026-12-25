import { Costs, DayPlan, Destination, StayOption, Stop, TravelOption, Trip, TripSpec } from '../types';
import { findTripPlace } from './plans';

const BREAKFAST = 120;
export const MAX_PEOPLE = 40;

export const maxDays = (d: Destination) => d.days.length;
export const clampDays = (d: Destination, days: number) => Math.min(Math.max(Math.round(days) || d.minDays, d.minDays), maxDays(d));

const stopCost = (s: Stop, people: number) => (s.each ?? 0) * people + (s.shared ?? 0);
export const roomsFor = (stay: StayOption, people: number) => (stay.room ? Math.ceil(people / (stay.sleeps ?? 2)) : 0);

const buildDays = (d: Destination, spec: TripSpec, dayCount: number): DayPlan[] => {
  const planned = d.days.slice(0, dayCount);
  const base = new Set(planned.flat().map(([id]) => id));
  return planned.map((slots, i) => {
    const stops = slots.flatMap(([slot, time]) => {
      const swap = spec.swaps[slot];
      if (swap === '') return [];
      const id = swap && !base.has(swap) ? swap : slot;
      const stop = d.stops.find(s => s.id === id) ?? d.stops.find(s => s.id === slot)!;
      return [{ slot, time, stop, cost: stopCost(stop, spec.people) }];
    });
    return { day: i + 1, stops, cost: stops.reduce((sum, s) => sum + s.cost, 0) };
  });
};

const price = (d: Destination, days: DayPlan[], people: number, travel: TravelOption | null, stay: StayOption | null): Costs => {
  const nights = days.length - 1;
  const all = days.flatMap(day => day.stops);
  const sum = (food: boolean) => all.filter(s => (s.stop.kind === 'food') === food).reduce((t, s) => t + s.cost, 0);
  const t = d.transfer;
  const transfer = t ? (t.each ?? 0) * people + (t.vehicle ? t.vehicle * Math.ceil(people / (t.seats ?? people)) : 0) : 0;
  const around = d.around.perDay * Math.ceil(people / d.around.seats) * days.length;
  return {
    travel: (travel ? travel.fare * 2 * people : 0) + transfer + around,
    stay: !stay ? 0 : stay.package ? stay.package * people : (stay.room ?? 0) * roomsFor(stay, people) * nights,
    food: sum(true) + (stay?.package ? 0 : BREAKFAST * people * days.length),
    activities: sum(false),
  };
};

const add = (c: Costs) => c.travel + c.stay + c.food + c.activities;

/** Builds the whole trip. The same request always gives the same plan. */
export const planTrip = (spec: TripSpec): Trip | null => {
  const destination = findTripPlace(spec.to);
  if (!destination) return null;
  const people = Math.min(Math.max(Math.round(spec.people) || 1, 1), MAX_PEOPLE);
  const dayCount = clampDays(destination, spec.days);
  const clean: TripSpec = { ...spec, people, days: dayCount };
  const days = buildDays(destination, clean, dayCount);

  const ways: (TravelOption | null)[] = destination.travel.length ? destination.travel : [null];
  const rooms: (StayOption | null)[] = dayCount > 1 ? destination.stays : [null];
  const options = ways
    .filter(w => !w || !spec.go || !destination.travel.some(t => t.id === spec.go) || w.id === spec.go)
    .flatMap(travel => rooms
      .filter(r => !r || !spec.stay || !destination.stays.some(s => s.id === spec.stay) || r.id === spec.stay)
      .map(stay => {
        const costs = price(destination, days, people, travel, stay);
        return { travel, stay, costs, total: add(costs), comfort: (travel?.comfort ?? 0) + (stay?.comfort ?? 0) * 1.1 };
      }));

  const cheapest = [...options].sort((a, b) => a.total - b.total)[0];
  let best = cheapest;
  if (spec.budget) {
    // The most comfortable mix that still fits the budget, or the cheapest one if nothing fits.
    const fits = options.filter(o => o.total <= spec.budget!);
    if (fits.length) best = fits.sort((a, b) => b.comfort - a.comfort || a.total - b.total)[0];
  } else {
    // No budget given: aim for the middle.
    const fromMiddle = (o: (typeof options)[number]) => Math.abs((o.travel?.comfort ?? 2) - 2) + Math.abs((o.stay?.comfort ?? 2) - 2);
    best = [...options].sort((a, b) => fromMiddle(a) - fromMiddle(b) || a.total - b.total)[0];
  }

  return {
    spec: clean, destination, nights: dayCount - 1, days,
    travel: best.travel, stay: best.stay, rooms: best.stay ? roomsFor(best.stay, people) : 0,
    costs: best.costs, total: best.total, perPerson: Math.ceil(best.total / people),
  };
};

export const lowestPrice = (d: Destination, people: number, days = d.minDays) => {
  const spec: TripSpec = { to: d.id, days, people, budget: 1, swaps: {} };
  return planTrip(spec)!;
};

/** Ideas that bring a trip back under its budget, cheapest change first. */
export const savings = (trip: Trip): { label: string; change: Partial<TripSpec>; total: number }[] => {
  const { spec, destination } = trip;
  const ideas: { label: string; change: Partial<TripSpec> }[] = [];
  if (spec.stay || spec.go) ideas.push({ label: 'Use the cheapest room and transport', change: { stay: undefined, go: undefined } });
  if (spec.days > destination.minDays) ideas.push({ label: `Make it ${spec.days - 1} ${spec.days - 1 === 1 ? 'day' : 'days'}`, change: { days: spec.days - 1 } });
  return ideas
    .map(idea => ({ ...idea, total: planTrip({ ...spec, ...idea.change })!.total }))
    .filter(idea => idea.total < trip.total);
};

/** The next stop that could replace this one, or null when the guide has no more ideas. */
export const nextSwap = (trip: Trip, slot: string): string | null => {
  const { destination, days } = trip;
  const current = days.flatMap(d => d.stops).find(s => s.slot === slot)?.stop;
  if (!current) return null;
  const used = new Set(days.flatMap(d => d.stops).map(s => s.stop.id));
  const base = new Set(destination.days.slice(0, trip.spec.days).flat().map(([id]) => id));
  const pool = destination.stops.filter(s => (s.kind === 'food') === (current.kind === 'food') && (s.id === slot || !base.has(s.id)));
  const at = pool.findIndex(s => s.id === current.id);
  const next = [...pool.slice(at + 1), ...pool.slice(0, Math.max(at, 0))].find(s => !used.has(s.id));
  return next?.id ?? null;
};

export const bdt = (n: number) => `${Math.round(n).toLocaleString('en-US')} BDT`;
export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
