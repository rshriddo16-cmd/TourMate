import { Destination, LatLng, Origin, StayOption, Stop, StopKind, TravelOption, VehicleKind } from '../types';
import { SceneKey } from '../components/Scenes';
import { districtOf, inBangladesh, kmBetween } from './geo';
import { fold, Place, sightsNear } from './places';
import { addDay, estimateStays, estimateTravel, roadBetween, sceneFor } from './starter';

/*
 * Turns the AI's answer into a plan the site can trust. Nothing is used as it comes:
 * text is trimmed, prices are limited, and every point must be in Bangladesh and near the trip.
 */
const MODES: VehicleKind[] = ['bus', 'train', 'plane', 'jeep', 'boat', 'cng', 'rickshaw'];
const KINDS: StopKind[] = ['food', 'nature', 'culture', 'water', 'market'];
const SCENES: SceneKey[] = ['coast', 'tea', 'hills', 'mangrove', 'city', 'river', 'heritage'];

type Line = Record<string, unknown>;
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const money = (v: unknown, max: number) => { const n = Math.round(Number(v)); return n > 0 ? Math.min(n, max) : undefined; };
const pick = <T extends string>(v: unknown, from: T[], other: T) => (from.includes(v as T) ? (v as T) : other);
const point = (v: unknown): LatLng | undefined => {
  if (!Array.isArray(v) || v.length < 2) return undefined;
  const at: LatLng = [Number(v[0]), Number(v[1])];
  return inBangladesh(at) ? at : inBangladesh([at[1], at[0]]) ? [at[1], at[0]] : undefined;
};
const minutes = (t: string) => { const m = t.match(/(\d+)(?::(\d+))?\s*([ap])/i); return m ? ((Number(m[1]) % 12) + (/p/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2] ?? 0) : 720; };

export interface Draft {
  name: string;
  bangla: string;
  blurb: string;
  hub?: LatLng;
  stops: { day: number; time: string; stop: Stop }[];
  /** What the AI is working on, for the progress line. */
  doing: 'thinking' | 'route' | 'days' | 'prices';
}

export interface PlanBase { place?: Place; name: string; from: Origin; days: number; family?: string; district?: string }

export const planReader = (base: PlanBase) => {
  let rest = '';
  let bracket = 0;
  let count = 0;
  let head: Line = {};
  let hub: LatLng | undefined = base.place?.at;
  let near: Place[] = hub ? sightsNear(hub, 60, 80) : [];
  const legs: { mode: VehicleKind; to: string; at?: LatLng; via: LatLng[] }[] = [];
  const planned: Draft['stops'] = [];
  const spares: Stop[] = [];
  const travel: TravelOption[] = [];
  const stays: StayOption[] = [];
  const tips: string[] = [];
  let around: Destination['around'] | undefined;
  let transfer: Destination['transfer'];
  let warning = '';
  let doing: Draft['doing'] = 'thinking';

  const readStop = (l: Line): Stop | undefined => {
    const name = text(l.name, 70);
    if (!name) return undefined;
    const key = fold(name);
    const known = near.find(p => { const k = fold(p.name); return k === key || (k.length > 6 && key.includes(k)); });
    const centre = hub ?? point(l.at);
    if (!centre) return undefined;
    let at = known?.at ?? point(l.at);
    if (!at || kmBetween(at, centre) > 140) {
      // No usable point: keep the stop, close to the centre of the trip.
      const turn = count * 2.4;
      at = [centre[0] + Math.sin(turn) * 0.009, centre[1] + Math.cos(turn) * 0.009];
    }
    return { id: `s${++count}`, name, note: text(l.note, 180), at, kind: pick(l.kind, KINDS, 'nature'), each: money(l.each, 20000), shared: money(l.shared, 100000) };
  };

  const take = (l: Line) => {
    switch (l.type) {
      case 'place': {
        head = l;
        const at = point(l.at);
        if (at) hub = at;
        if (hub) near = sightsNear(hub, 60, 80);
        doing = 'route';
        break;
      }
      case 'leg':
        if (legs.length < 3) legs.push({ mode: pick(l.mode, MODES, 'bus'), to: text(l.to, 40), at: point(l.at), via: (Array.isArray(l.via) ? l.via : []).map(point).filter((p): p is LatLng => Boolean(p)).slice(0, 5) });
        break;
      case 'stop': {
        doing = 'days';
        const stop = readStop(l);
        const day = Math.round(Number(l.day));
        if (stop && day >= 1 && day <= 10 && planned.filter(p => p.day === day).length < 8) planned.push({ day, time: /^\d{1,2}:\d\d [AP]M$/i.test(text(l.time, 12)) ? text(l.time, 12).toUpperCase() : '10:00 AM', stop });
        break;
      }
      case 'spare': { const stop = readStop(l); if (stop && spares.length < 12) spares.push(stop); break; }
      case 'travel': {
        doing = 'prices';
        const fare = money(l.fare, 30000);
        if (fare && travel.length < 4) travel.push({ id: `t${travel.length + 1}`, mode: pick(l.mode, MODES, 'bus'), name: text(l.name, 50) || 'Bus', fare, hours: text(l.hours, 30).toLowerCase() || 'time varies', comfort: Math.min(3, Math.max(1, Math.round(Number(l.comfort)) || travel.length + 1)) as 1 | 2 | 3 });
        break;
      }
      case 'stay': {
        doing = 'prices';
        const [room, pack] = [money(l.room, 80000), money(l.package, 80000)];
        if ((room || pack) && stays.length < 4) stays.push({ id: `h${stays.length + 1}`, name: text(l.name, 50) || 'Room', note: text(l.note, 110).replace(/\.$/, ''), comfort: Math.min(3, Math.max(1, Math.round(Number(l.comfort)) || stays.length + 1)) as 1 | 2 | 3, ...(pack ? { package: pack } : { room, sleeps: Math.min(8, Math.max(1, Math.round(Number(l.sleeps)) || 2)) }) });
        break;
      }
      case 'around': around = { mode: pick(l.mode, MODES, 'cng'), name: text(l.name, 60) || 'Local transport', perDay: money(l.perDay, 60000) ?? 0, seats: Math.min(50, Math.max(1, Math.round(Number(l.seats)) || 4)) }; break;
      case 'transfer': {
        const [each, vehicle] = [money(l.each, 20000), money(l.vehicle, 60000)];
        if (each || vehicle) transfer = { name: text(l.name, 70) || 'Local transfer', each, vehicle, seats: Math.min(50, Math.max(1, Math.round(Number(l.seats)) || 8)) };
        break;
      }
      case 'tip': if (text(l.text, 200) && tips.length < 5) tips.push(text(l.text, 200)); break;
      case 'warning': warning = `${warning} ${text(l.text, 400)}`.trim(); break;
    }
  };

  const feed = (delta: string) => {
    // Read one {...} at a time, so line breaks or stray text between objects do not matter.
    for (const c of delta) {
      if (!bracket && c !== '{') continue;
      rest += c;
      if (c === '{') bracket++;
      else if (c === '}') bracket--;
      // A new object began before the last one closed: drop the broken one.
      if (rest.length > 7 && rest.endsWith('{"type"')) { rest = '{"type"'; bracket = 1; }
      if (!bracket) {
        try { take(JSON.parse(rest)); } catch { /* Skip a broken line. */ }
        rest = '';
      }
    }
  };

  const name = () => text(head.name, 60) || base.place?.name || base.name;
  const draft = (): Draft => ({ name: name(), bangla: text(head.bangla, 60) || base.place?.bangla || '', blurb: text(head.blurb, 200), hub, stops: [...planned], doing });

  /** The finished plan, or null when the answer was not usable. */
  const finish = (): Destination | null => {
    if (!hub || planned.length < 2) return null;
    const total = Math.max(1, Math.min(base.days, 10));
    const days = Array.from({ length: total }, (_, i) => planned.filter(p => p.day === i + 1).sort((a, b) => minutes(a.time) - minutes(b.time)).map(p => [p.stop.id, p.time] as [string, string]));
    while (days.length > 1 && !days[days.length - 1].length) days.pop();
    const ways = travel.length ? travel : estimateTravel(base.from.at, hub);
    const far = kmBetween(base.from.at, hub) > 9;
    const route = !far || !ways.length ? [] : legs.length
      ? legs.map((leg, i) => ({ ...leg, to: leg.to || name(), via: leg.via }))
      : [{ mode: ways[0].mode, to: name(), at: undefined, via: [] as LatLng[] }];
    // Join the legs: each starts where the last one ended, and the final one ends at the destination.
    let start: LatLng = base.from.at;
    const joined = route.map((leg, i) => {
      const end = i === route.length - 1 ? hub! : leg.at ?? leg.via[leg.via.length - 1] ?? hub!;
      const middle = leg.via.filter(p => kmBetween(p, start) > 6 && kmBetween(p, end) > 6);
      const via = !middle.length && i === 0 && kmBetween(start, end) > 60 ? roadBetween(start, end) : [start, ...middle, end];
      start = end;
      return { mode: leg.mode, to: leg.to, via };
    });
    let plan: Destination = {
      id: '', family: base.family, source: 'ai', name: name(), bangla: text(head.bangla, 60) || base.place?.bangla || name(),
      district: districtOf(hub)?.name ?? text(head.district, 40) ?? base.district, from: base.from,
      scene: SCENES.includes(head.scene as SceneKey) ? (head.scene as SceneKey) : sceneFor(hub, name(), planned.map(p => p.stop.kind)),
      blurb: text(head.blurb, 200), hub, minDays: 1, days, stops: [...planned.map(p => p.stop), ...spares],
      route: joined, travel: route.length ? ways : [], stays: stays.length ? stays : estimateStays(name()),
      around: around ?? { mode: 'cng', name: 'CNG for the day', perDay: 1500, seats: 4 }, transfer,
      tips: tips.length ? tips : ['Agree every fare before you set off.', 'Carry cash. Card machines are rare outside towns.'],
      warning: warning ? { text: warning, checked: '' } : undefined,
    };
    while (plan.days.length < total) plan = addDay(plan);
    return plan;
  };

  return { feed, draft, finish };
};

/** The plan as the AI wrote it, for asking for a change or for a share link. */
export const planLines = (d: Destination): string => {
  const planned = new Set(d.days.flat().map(([id]) => id));
  const cost = (s: Stop) => ({ kind: s.kind, at: s.at, each: s.each ?? 0, shared: s.shared ?? 0 });
  const lines: Line[] = [
    { type: 'place', name: d.name, bangla: d.bangla, district: d.district, at: d.hub, scene: d.scene, blurb: d.blurb },
    ...d.route.map((r, i) => ({ type: 'leg', mode: r.mode, to: r.to, at: r.via[r.via.length - 1], via: r.via.slice(1, -1) })),
    ...d.days.flatMap((day, i) => day.flatMap(([id, time]) => { const s = d.stops.find(x => x.id === id); return s ? [{ type: 'stop', day: i + 1, time, name: s.name, note: s.note, ...cost(s) }] : []; })),
    ...d.stops.filter(s => !planned.has(s.id)).slice(0, 6).map(s => ({ type: 'spare', name: s.name, note: s.note, ...cost(s) })),
    ...d.travel.map(({ id: _, ...t }) => ({ type: 'travel', ...t })),
    ...d.stays.map(({ id: _, ...s }) => ({ type: 'stay', ...s })),
    { type: 'around', ...d.around },
    ...(d.transfer ? [{ type: 'transfer', ...d.transfer }] : []),
    ...(d.warning ? [{ type: 'warning', text: d.warning.text }] : []),
    ...d.tips.map(t => ({ type: 'tip', text: t })),
  ];
  return lines.map(l => JSON.stringify(l)).join('\n');
};
