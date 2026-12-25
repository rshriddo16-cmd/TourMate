import { Destination, LatLng, Origin, StayOption, Stop, TravelOption } from '../types';
import { SceneKey } from '../components/Scenes';
import { districtOf, kmBetween } from './geo';
import { DHAKA_PLACE, Place, placeInText, sightsNear } from './places';

/*
 * Builds a sensible first plan for any point in Bangladesh without AI: real sights nearby, plus
 * transport and rooms estimated from the distance. It also fills any gap an AI plan leaves.
 */
const PADMA: LatLng = [23.445, 90.262];
const JAMUNA: LatLng = [24.398, 89.777];
const CUMILLA: LatLng = [23.46, 91.18];
const FENI: LatLng = [23.02, 91.4];
const CHATTOGRAM: LatLng = [22.36, 91.8];
const BHAIRAB: LatLng = [24.05, 90.98];
const DHAKA: LatLng = [23.75, 90.41];

/** Airports with regular domestic flights. */
const AIRPORTS: [string, LatLng][] = [
  ['Dhaka', [23.843, 90.398]], ["Cox's Bazar", [21.452, 91.964]], ['Sylhet', [24.963, 91.867]], ['Chattogram', [22.25, 91.813]],
  ['Saidpur', [25.759, 88.909]], ['Jashore', [23.184, 89.161]], ['Barishal', [22.801, 90.301]], ['Rajshahi', [24.437, 88.616]],
];

const side = ([lat, lng]: LatLng) => (lng > 90.15 && !(lat < 23.35 && lng < 90.62) ? 'east' : lat > 23.95 || (lat > 23.6 && lng > 89.7) ? 'northwest' : 'southwest');

/** Waypoints that follow the main roads and the two big bridges. */
export const roadBetween = (from: LatLng, to: LatLng): LatLng[] => {
  const [a, b] = [side(from), side(to)];
  const via: LatLng[] = [];
  const toDhaka = (p: LatLng): LatLng[] => (p[0] < 22.62 && p[1] > 91.2 ? [CHATTOGRAM, FENI, CUMILLA] : p[0] < 23.3 && p[1] > 90.9 ? [FENI, CUMILLA] : p[0] < 23.7 && p[1] > 90.95 ? [CUMILLA] : p[1] > 91.1 ? [BHAIRAB] : [])
    .filter(v => kmBetween(v, p) > 25) as LatLng[];
  if (a !== b) {
    if (a === 'east') via.push(...toDhaka(from), ...(kmBetween(from, DHAKA) > 30 ? [DHAKA] : []));
    if (a === 'northwest' && b !== 'southwest') via.push(JAMUNA);
    if (a === 'southwest' && b !== 'northwest') via.push(PADMA);
    if (b === 'northwest' && a !== 'southwest') via.push(JAMUNA);
    if (b === 'southwest' && a !== 'northwest') via.push(PADMA);
    if (b === 'east') via.push(...(kmBetween(to, DHAKA) > 30 ? [DHAKA] : []), ...toDhaka(to).reverse());
  } else if (a === 'east' && kmBetween(from, to) > 60) {
    const [up, down] = [toDhaka(from), toDhaka(to).reverse()];
    const shared = up.filter(p => down.includes(p));
    via.push(...up.filter(p => !shared.includes(p)), ...(shared.length ? [shared[0]] : []), ...down.filter(p => !shared.includes(p)));
  }
  // Between two northern places the Jamuna Bridge road is shorter than going through Dhaka.
  if (from[0] > 24.1 && to[0] > 24.1 && a !== b) via.splice(0, via.length, JAMUNA);
  return [from, ...via.filter(v => kmBetween(v, from) > 12 && kmBetween(v, to) > 12), to];
};

const length = (pts: LatLng[]) => pts.slice(1).reduce((sum, p, i) => sum + kmBetween(pts[i], p), 0) * 1.18;
const near10 = (n: number) => Math.max(20, Math.round(n / 10) * 10);
const hours = (h: number) => (Math.round(h) < 2 ? 'about 1 hour' : `about ${Math.round(h)} hours`);

export const estimateTravel = (from: LatLng, to: LatLng): TravelOption[] => {
  const km = length(roadBetween(from, to));
  if (km < 12) return [];
  const drive = km / 38 + 0.4;
  const options: TravelOption[] = [
    { id: 'bus', mode: 'bus', name: km > 180 ? 'Night bus, non-AC' : 'Bus, non-AC', fare: near10(km * 2.35), hours: hours(drive), comfort: 1 },
    { id: 'acbus', mode: 'bus', name: 'AC bus', fare: near10(km * 3.6), hours: hours(drive), comfort: 2 },
  ];
  const port = (at: LatLng) => AIRPORTS.map(([name, p]) => ({ name, km: kmBetween(p, at) })).sort((a, b) => a.km - b.km)[0];
  const [out, into] = [port(from), port(to)];
  if (km > 190 && out.km < 45 && into.km < 75 && out.name !== into.name && (out.name === 'Dhaka' || into.name === 'Dhaka')) {
    options.push({ id: 'plane', mode: 'plane', name: `Flight to ${into.name}, then by road`, fare: 5200 + near10(into.km * 12), hours: hours(2 + into.km / 35), comfort: 3 });
  }
  return options;
};

export const estimateStays = (where: string): StayOption[] => [
  { id: 'basic', name: 'Guest house', note: `Simple rooms in ${where}`, comfort: 1, room: 1200, sleeps: 3 },
  { id: 'mid', name: 'AC hotel', note: `Family rooms in ${where}`, comfort: 2, room: 2800, sleeps: 3 },
  { id: 'top', name: 'Best hotel nearby', note: 'More space and breakfast, sometimes in the district town', comfort: 3, room: 5500, sleeps: 3 },
];

export const sceneFor = (at: LatLng, name = '', kinds: string[] = []): SceneKey => {
  if (/beach|sea|kuakata|patenga|dwip/i.test(name)) return 'coast';
  if (/haor|river|lake|char|bil/i.test(name)) return 'river';
  if (/garh|vihara|bihar|temple|palace|mosque|rajbari/i.test(name)) return 'heritage';
  const d = districtOf(at)?.name ?? '';
  if (/Bandarban|Rangamati|Khagrachhari/.test(d)) return 'hills';
  if (/Cox/.test(d)) return 'coast';
  if (/Sylhet|Moulvibazar|Habiganj|Panchagarh/.test(d)) return 'tea';
  if (/Bagerhat|Satkhira|Khulna/.test(d) && at[0] < 22.6) return 'mangrove';
  if (d === 'Dhaka') return 'city';
  if (/Naogaon|Bogura|Dinajpur|Rajshahi|Natore|Cumilla/.test(d) && kinds.includes('culture')) return 'heritage';
  return 'river';
};

const NOTES: Record<string, string> = {
  nature: 'Go early, when it is cool and quiet.', water: 'Agree the boat fare before you get in.', culture: 'Check the opening day and time locally.', market: 'Go in the morning, when it is busiest.', food: '',
};

const DAY_SLOTS = ['9:00 AM', '11:00 AM', '4:00 PM'];

/** One more day, from sights the plan does not use yet. */
export const addDay = (d: Destination): Destination => {
  const no = d.days.length + 1;
  const used = new Set(d.stops.map(s => s.name));
  const base = d.moves && d.days.length ? d.stops.find(s => s.id === d.days[d.days.length - 1].at(-1)?.[0])?.at ?? d.hub : d.hub;
  const id = (k: string) => `${k}${no}x${d.stops.length}`;
  const sights = sightsNear(base, 45, 30).filter(p => !used.has(p.name) && !p.guide).slice(0, 3);
  const fresh: Stop[] = sights.map((p, i) => ({ id: id(`s${i}`), name: p.name, note: NOTES[p.stop], at: p.at, kind: p.stop, each: p.stop === 'culture' ? 30 : undefined }));
  if (!fresh.length) fresh.push({ id: id('s0'), name: `Free morning in ${d.name}`, note: 'Walk, rest, or ask people what they like here.', at: [base[0] + 0.006, base[1] + 0.005], kind: 'nature' });
  const lunch: Stop = { id: id('l'), name: 'Local lunch', note: 'Rice, bhorta, dal and the fish of the day.', at: [base[0] - 0.004, base[1] + 0.006], kind: 'food', each: 220 };
  const dinner: Stop = { id: id('d'), name: 'Dinner in town', note: 'Ask where local families eat.', at: [base[0] + 0.003, base[1] - 0.006], kind: 'food', each: 280 };
  const slots = fresh.map((s, i) => [s.id, DAY_SLOTS[i]] as [string, string]);
  slots.splice(Math.min(2, slots.length), 0, [lunch.id, '1:30 PM']);
  slots.push([dinner.id, '7:30 PM']);
  return { ...d, stops: [...d.stops, ...fresh, lunch, dinner], days: [...d.days, slots] };
};

export const originOf = (p: Place): Origin => ({ name: p.name, bangla: p.bangla, at: p === DHAKA_PLACE ? DHAKA : p.at });

export const starterPlan = (place: Place, from: Origin, days: number): Destination => {
  const kinds = sightsNear(place.at, 45, 10).map(p => p.stop);
  const travel = estimateTravel(from.at, place.at);
  let plan: Destination = {
    id: '', source: 'starter', name: place.name, bangla: place.bangla || place.name, district: place.district, from,
    scene: sceneFor(place.at, place.name, kinds),
    blurb: `A first plan for ${place.name}, using sights on the map nearby.`,
    hub: place.at, minDays: 1, days: [], stops: [],
    route: travel.length ? [{ mode: 'bus', to: place.name, via: roadBetween(from.at, place.at) }] : [],
    travel, stays: estimateStays(place.name),
    around: { mode: 'cng', name: 'CNG for the day', perDay: 1500, seats: 4 },
    tips: ['This is a starter plan. Check opening times and road conditions locally.', 'Carry cash. Card machines and ATMs are rare outside towns.', 'Agree every fare before you set off.'],
  };
  if (place.kind === 'sight') {
    plan.stops = [{ id: 'main', name: place.name, note: 'Start here, while it is cool and quiet.', at: place.at, kind: place.stop }];
  }
  for (let i = 0; i < days; i++) plan = addDay(plan);
  if (place.kind === 'sight') plan.days[0].unshift(['main', '8:00 AM']);
  return plan;
};

export const originInText = (text: string): Place | undefined => {
  const m = text.match(/(?:\bfrom|starting (?:in|at))\s+([\p{L}\p{M}' ]{3,30})/iu)?.[1] ?? text.match(/([\p{L}\p{M}']+)\s+(?:theke|থেকে)(?![\p{L}\p{M}])/iu)?.[1];
  if (!m) {
    // "Chattogram to Sajek"
    const pair = text.match(/([\p{L}\p{M}']+)\s+to\s+(?=\p{L})/iu)?.[1];
    return pair ? placeInText(pair) : undefined;
  }
  return m ? placeInText(m.split(/\s+(?:to|for|with|on)\s+/i)[0].split(/\s+/).slice(0, 2).join(' ')) ?? placeInText(m.split(/\s+/)[0]) : undefined;
};
