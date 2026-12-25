import { Trip, TripSpec, VehicleKind } from '../types';
import { kmBetween } from './geo';
import { count } from './planner';

/*
 * Booking. Everything here is a working demo: departures and free seats are samples, nothing is held and
 * nothing is charged. To go live, replace the sample times and seats (TIMES, takenSeats) and reserve() with calls to a server that
 * talks to a bus, rail, flight or hotel partner. The pages do not need to change.
 */
export const BOOKING_IS_DEMO = true;

export interface BookItem {
  id: string;
  kind: 'travel' | 'stay' | 'ride';
  mode?: VehicleKind;
  title: string;
  from?: string;
  to?: string;
  date: string;
  until?: string;
  time?: string;
  detail: string;
  /** Departure times to choose from. */
  times?: string[];
  /** Seats across, for modes where people choose a seat. */
  layout?: [number, number];
  seats?: string[];
  total: number;
  on: boolean;
  link?: { label: string; url: string };
}

export interface Booking {
  id: string;
  made: string;
  name: string;
  pay: string;
  spec: TripSpec;
  place: string;
  bangla: string;
  items: BookItem[];
  total: number;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (iso: string, days: number) => { const [y, m, d] = iso.split('-').map(Number); return isoDate(new Date(y, m - 1, d + days)); };
export const showDate = (iso: string, long = false) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' });
};

export const LAST_ROW = 9;
const seeded = (text: string) => { let h = 7; for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 2147483647; return () => ((h = (h * 16807) % 2147483647) - 1) / 2147483646; };

/** Sample seats that are already taken on one departure. */
export const takenSeats = (item: BookItem): Set<string> => {
  const r = seeded(`${item.title}${item.date}${item.time}`);
  return new Set(allSeats(item).filter(() => r() < 0.3));
};
export const allSeats = (item: BookItem) => {
  const wide = item.layout ? item.layout[0] + item.layout[1] : 0;
  return Array.from({ length: LAST_ROW }, (_, row) => Array.from({ length: wide }, (__, c) => `${'ABCDEFGHI'[row]}${c + 1}`)).flat();
};
/** Free seats, as close together as possible. */
export const bestSeats = (item: BookItem, people: number): string[] => {
  if (!item.layout) return [];
  const taken = takenSeats(item);
  const free = allSeats(item).filter(s => !taken.has(s));
  let best = free.slice(0, people);
  let tight = Infinity;
  for (let i = 0; i + people <= free.length; i++) {
    const group = free.slice(i, i + people);
    const spread = group[group.length - 1].charCodeAt(0) - group[0].charCodeAt(0) + i * 0.01;
    if (spread < tight) { tight = spread; best = group; }
  }
  return best;
};

const TIMES: Partial<Record<VehicleKind, [string[], string[]]>> = {
  bus: [['7:30 AM', '2:00 PM', '4:30 PM'], ['9:30 PM', '10:30 PM', '11:30 PM']],
  train: [['7:00 AM', '11:15 AM', '3:20 PM'], ['8:30 PM', '10:00 PM', '11:00 PM']],
  plane: [['8:00 AM', '11:40 AM', '4:10 PM'], ['8:00 AM', '11:40 AM', '4:10 PM']],
  boat: [['8:00 AM', '1:00 PM'], ['6:30 PM', '9:00 PM']],
};

const linkFor = (mode: VehicleKind) =>
  mode === 'train' ? { label: 'Bangladesh Railway', url: 'https://eticket.railway.gov.bd/' }
  : mode === 'plane' ? { label: 'GoZayaan', url: 'https://gozayaan.com/' }
  : mode === 'bus' ? { label: 'Shohoz', url: 'https://www.shohoz.com/' } : undefined;

/** Everything in a trip that needs booking. */
export const bookItems = (trip: Trip, start: string): BookItem[] => {
  const { destination: d, spec, travel, stay } = trip;
  const items: BookItem[] = [];
  const from = d.from?.name ?? 'Dhaka';
  const end = addDays(start, spec.days - 1);
  const main = d.route[0]?.to ?? d.name;
  if (travel && d.route.length) {
    const night = travel.mode !== 'plane' && kmBetween(d.from?.at ?? [23.75, 90.41], d.hub) > 130;
    const times = (TIMES[travel.mode] ?? TIMES.bus!)[night ? 1 : 0];
    const seat = travel.mode === 'bus' || travel.mode === 'train' ? { layout: (travel.comfort > 1 && travel.mode === 'bus' ? [1, 2] : [2, 2]) as [number, number] } : {};
    const both = { kind: 'travel' as const, mode: travel.mode, detail: travel.name, times, total: travel.fare * spec.people, on: true, link: linkFor(travel.mode), ...seat };
    items.push({ id: 'out', title: `${from} to ${main}`, from, to: main, date: night ? addDays(start, -1) : start, time: times[Math.min(1, times.length - 1)], ...both });
    items.push({ id: 'back', title: `${main} to ${from}`, from: main, to: from, date: end, time: times[Math.min(1, times.length - 1)], ...both });
  }
  if (stay && trip.nights > 0 && trip.costs.stay > 0) {
    items.push({
      id: 'stay', kind: 'stay', title: stay.name, date: start, until: end, total: trip.costs.stay, on: true,
      detail: stay.package ? `${count(spec.people, 'person', 'people')}, meals included` : `${count(trip.rooms, 'room', 'rooms')} for ${count(trip.nights, 'night', 'nights')}. ${stay.note}`,
      link: { label: 'Booking.com', url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(`${d.district || d.name}, Bangladesh`)}` },
    });
  }
  const t = d.transfer;
  if (t) {
    const cars = t.vehicle ? Math.ceil(spec.people / (t.seats ?? spec.people)) : 0;
    items.push({ id: 'transfer', kind: 'ride', mode: d.route[1]?.mode ?? d.around.mode, title: t.name, date: start, detail: cars ? `${count(cars, 'vehicle', 'vehicles')}, there and back` : 'There and back', total: (t.each ?? 0) * spec.people + (t.vehicle ?? 0) * cars, on: true });
  }
  if (d.around.perDay > 0) {
    const cars = Math.ceil(spec.people / d.around.seats);
    items.push({ id: 'around', kind: 'ride', mode: d.around.mode, title: d.around.name, date: start, until: spec.days > 1 ? end : undefined, detail: `${count(cars, 'vehicle', 'vehicles')} with driver for ${count(spec.days, 'day', 'days')}`, total: d.around.perDay * cars * spec.days, on: true });
  }
  return items.map(i => (i.layout ? { ...i, seats: bestSeats(i, spec.people) } : i));
};

const KEY = 'tourmate.bookings';
let memory: Booking[] | null = null;
export const loadBookings = (): Booking[] => {
  if (memory) return memory;
  try { const all = JSON.parse(localStorage.getItem(KEY) ?? '[]'); memory = Array.isArray(all) ? all : []; } catch { memory = []; }
  return memory!;
};
const store = (all: Booking[]) => { memory = all; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* Kept until the tab closes. */ } };
export const cancelBooking = (id: string) => store(loadBookings().filter(b => b.id !== id));

/** Makes the booking. In the demo this only writes tickets to this browser. */
export const reserve = async (b: Omit<Booking, 'id' | 'made'>, onItem: (index: number) => void): Promise<Booking> => {
  for (let i = 0; i < b.items.length; i++) {
    onItem(i);
    await new Promise(done => setTimeout(done, 650));
  }
  const code = Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  const booking: Booking = { ...b, id: `DEMO-${code}`, made: new Date().toISOString() };
  store([booking, ...loadBookings()]);
  return booking;
};
