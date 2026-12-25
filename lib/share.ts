import { Trip, TripSpec } from '../types';
import { planLines, planReader } from './readPlan';
import { bake, storePlan } from './plans';
import { bdt, count } from './planner';
import { fromQuery, toQuery } from './tripLink';

const pack = async (text: string) => {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let raw = '';
  bytes.forEach(b => { raw += String.fromCharCode(b); });
  return btoa(raw).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unpack = async (code: string) => {
  const raw = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const stream = new Blob([Uint8Array.from(raw, c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
};

/** A link that carries the whole trip, so it opens on any phone. */
export const shareUrl = async (trip: Trip): Promise<string> => {
  const page = window.location.href.split('#')[0];
  const d = trip.destination;
  if (!d.source) return `${page}#/trip?${toQuery(trip.spec)}`;
  const plan = bake(d, trip.spec);
  // Choices are sent by position, because the reader gives them new ids.
  const go = d.travel.findIndex(t => t.id === trip.travel?.id);
  const stay = d.stays.findIndex(s => s.id === trip.stay?.id);
  const code = await pack(JSON.stringify({ from: d.from, source: d.source, days: plan.days.length, go, stay, lines: planLines(plan) }));
  return `${page}#/shared?${toQuery({ ...trip.spec, to: '-', go: undefined, stay: undefined, swaps: {} })}&plan=${code}`;
};

/** Opens a shared link. The content is checked the same way as an AI answer. */
export const openShared = async (query: string): Promise<TripSpec | null> => {
  try {
    const spec = fromQuery(query);
    const data = JSON.parse(await unpack(new URLSearchParams(query).get('plan') ?? ''));
    const at = Array.isArray(data.from?.at) ? [Number(data.from.at[0]), Number(data.from.at[1])] as [number, number] : [23.75, 90.41] as [number, number];
    const from = { name: String(data.from?.name ?? 'Dhaka').slice(0, 60), bangla: String(data.from?.bangla ?? 'ঢাকা').slice(0, 60), at };
    const reader = planReader({ name: 'Trip', from, days: Math.min(10, Number(data.days) || spec.days) });
    reader.feed(String(data.lines));
    const plan = reader.finish();
    if (!plan) return null;
    const stored = storePlan({ ...plan, source: data.source === 'starter' ? 'starter' : 'ai' });
    return { ...spec, to: stored.id, go: stored.travel[data.go]?.id, stay: stored.stays[data.stay]?.id };
  } catch {
    return null;
  }
};

/** The trip as plain text, for a chat. */
export const tripText = (trip: Trip): string => {
  const { destination: d, spec } = trip;
  return [
    `${d.name}, ${count(spec.days, 'day', 'days')} for ${count(spec.people, 'person', 'people')}. About ${bdt(trip.perPerson)} each.`,
    trip.travel ? `Travel: ${trip.travel.name}, ${trip.travel.hours}` : '',
    trip.stay ? `Stay: ${trip.stay.name}` : '',
    ...trip.days.map(day => `\nDay ${day.day}\n${day.stops.map(s => `${s.time}  ${s.stop.name}`).join('\n')}`),
  ].filter(Boolean).join('\n');
};

