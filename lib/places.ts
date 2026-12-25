import { LatLng, StopKind } from '../types';
import { DESTINATIONS } from './destinations';
import { districtOf, kmBetween } from './geo';
import { RAW_DISTRICTS } from './districts.data';
import { RAW_PLACES } from './places.data';

export interface Place {
  name: string;
  bangla: string;
  at: LatLng;
  kind: 'district' | 'town' | 'sight';
  stop: StopKind;
  district: string;
  weight: number;
  /** Set when a hand-written guide exists. */
  guide?: string;
}

const KINDS = { d: 'district', u: 'town', n: 'sight', w: 'sight', c: 'sight' } as const;
const STOPS = { d: 'nature', u: 'nature', n: 'nature', w: 'water', c: 'culture' } as const;

/** Spelling-proof form: Sreemangal and Srimangal, or Cumilla and Comilla, become the same word. */
export const fold = (text: string) =>
  text.toLowerCase().normalize('NFC')
    .replace(/chittagong/g, 'chattogram').replace(/jessore/g, 'jashore').replace(/bogra/g, 'bogura')
    .replace(/[^a-z\u0980-\u09ff]/g, '')
    .replace(/ee|ea/g, 'i').replace(/oo|ou|u/g, 'o').replace(/sh/g, 's').replace(/ch+/g, 'c').replace(/kh/g, 'k').replace(/ph/g, 'f')
    .replace(/z/g, 'j').replace(/v/g, 'b').replace(/y/g, 'i')
    .replace(/([a-z])\1+/g, '$1');

const guides: Place[] = DESTINATIONS.map(d => ({
  name: d.name, bangla: d.bangla, at: d.hub, kind: 'sight', stop: 'nature', weight: 10, guide: d.id,
  district: districtOf(d.hub)?.name ?? (d.id === 'saint-martin' ? "Cox's Bazar" : ''),
}));
const taken = new Set(guides.map(g => fold(g.name)));

export const PLACES: Place[] = [
  ...guides,
  ...RAW_PLACES.filter(p => p[4] === 'd' || !taken.has(fold(p[0]))).filter(p => !taken.has(fold(p[0]))).map(([name, bangla, lat, lng, kind, district, weight]): Place => ({
    name, bangla, at: [lat, lng], kind: KINDS[kind], stop: STOPS[kind], district: RAW_DISTRICTS[district][0], weight,
  })),
];

export const DHAKA_PLACE: Place = PLACES.find(p => p.name === 'Dhaka' && p.kind === 'district')!;

export const placeHint = (p: Place) =>
  p.guide ? (p.district && p.district !== p.name ? p.district : 'Popular') : p.kind === 'district' ? 'District' : p.district === p.name ? 'Town' : `${p.district} district`;

const INDEX = PLACES.map(p => ({ p, latin: fold(p.name), bangla: fold(p.bangla), words: p.name.split(/[ ,(]+/).slice(1).map(fold).filter(w => w.length > 2) }));

/** Best matches while someone types a place name. */
export const searchPlaces = (query: string, limit = 7): Place[] => {
  const q = fold(query);
  if (!q) return PLACES.filter(p => p.guide).slice(0, limit);
  return INDEX
    .map(({ p, latin, bangla, words }) => {
      const hit = latin === q || bangla === q ? 100
        : latin.startsWith(q) || (bangla && bangla.startsWith(q)) ? 60
        : words.some(w => w.startsWith(q)) ? 40
        : q.length > 3 && (latin.includes(q) || bangla.includes(q)) ? 20 : 0;
      return { p, score: hit && hit + p.weight * 1.6 };
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.length - b.p.name.length)
    .slice(0, limit)
    .map(r => r.p);
};

/** Words that are also place names, or look like one once folded. */
const ORDINARY = new Set(['sadar', 'nagar', 'char', 'kalai', 'hill', 'tea', 'boat', 'beach', 'island', 'lake', 'river', 'forest', 'park', 'tour', 'trip', 'visit', 'family', 'friends', 'people', 'person', 'days', 'nights', 'budget', 'taka', 'hazar', 'hajar', 'thousand', 'want', 'from', 'with', 'plan', 'cheap', 'quiet', 'some', 'where', 'near', 'around', 'mountain', 'village', 'bangladesh', 'weekend', 'couple', 'food', 'house', 'home', 'jon', 'din', 'jete', 'chai', 'theke', 'amra', 'amader', 'ghurte'].map(fold));
const ENDINGS = ['', 'ে', 'র', 'এ', 'তে', 'য়', 'ের', 'কে', 'য়ে', 'এর'].map(e => e.normalize('NFC'));

const byName = new Map<string, Place>();
INDEX.forEach(({ p, latin, bangla }) => [latin, bangla].forEach(key => {
  const old = byName.get(key);
  if (key.length > 2 && (!old || p.weight > old.weight)) byName.set(key, p);
}));

// Well-known sights also answer to their first word: "Paharpur", "Ratargul", "Lawachara".
PLACES.filter(p => p.kind === 'sight' && p.weight >= 6 && /[ ,]/.test(p.name)).sort((a, b) => b.weight - a.weight).forEach(p => {
  const key = fold(p.name.split(/[ ,]/)[0]);
  if (key.length > 4 && !byName.has(key) && !/^(old|sixty|shrine|church|national|central|star|tomb)/i.test(p.name)) byName.set(key, p);
});

/** Finds the longest place name inside a sentence. */
export const placeInText = (text: string): Place | undefined => {
  const words = text.normalize('NFC').replace(/['’]s\b/g, 's').split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  for (let size = Math.min(5, words.length); size > 0; size--) {
    let best: Place | undefined;
    for (let i = 0; i + size <= words.length; i++) {
      const key = fold(words.slice(i, i + size).join(''));
      if (size === 1 && (key.length < 4 || ORDINARY.has(key))) continue;
      const hit = /[\u0980-\u09ff]/.test(key)
        ? ENDINGS.map(e => (key.endsWith(e) ? byName.get(key.slice(0, key.length - e.length)) : undefined)).find(Boolean)
        : byName.get(key);
      if (hit && (!best || hit.weight > best.weight)) best = hit;
    }
    if (best) return best;
  }
  return undefined;
};

/** Sights close to a point, the best-known first. */
export const sightsNear = (at: LatLng, km: number, limit: number): Place[] =>
  PLACES
    .filter(p => p.kind === 'sight' && !(p.guide === 'old-dhaka'))
    .map(p => ({ p, d: kmBetween(at, p.at) }))
    .filter(r => r.d <= km)
    .sort((a, b) => b.p.weight - b.d / 12 - (a.p.weight - a.d / 12))
    .slice(0, limit)
    .map(r => r.p);
