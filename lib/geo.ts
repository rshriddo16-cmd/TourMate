import { LatLng } from '../types';
import { RAW_DISTRICTS } from './districts.data';

export type Point = [number, number];

const SCALE = 160;
const SQUEEZE = Math.cos((23.7 * Math.PI) / 180);
// The map lies on a table: turned a little, and flattened as if seen from the front.
const TURN = (-13 * Math.PI) / 180;
const FLATTEN = 0.76;

/** Map units. One degree of latitude is about 160 units before the map is tilted. */
export const project = ([lat, lng]: LatLng): Point => {
  const x = (lng - 90.35) * SQUEEZE * SCALE;
  const y = (23.7 - lat) * SCALE;
  return [x * Math.cos(TURN) - y * Math.sin(TURN), (x * Math.sin(TURN) + y * Math.cos(TURN)) * FLATTEN];
};

export interface District {
  name: string;
  bangla: string;
  tone: number;
  d: string;
  rings: Point[][];
  box: [number, number, number, number];
  middle: Point;
}

const areaOf = (r: Point[]) => Math.abs(r.reduce((sum, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return sum + x * b - a * y; }, 0) / 2);

export const DISTRICTS: District[] = RAW_DISTRICTS.map(([name, bangla, tone, raw]) => {
  const rings = raw.map(steps => {
    const ring: Point[] = [];
    let [lng, lat] = [0, 0];
    for (let i = 0; i < steps.length; i += 2) {
      lng += steps[i];
      lat += steps[i + 1];
      ring.push(project([lat / 1000, lng / 1000]));
    }
    return ring;
  });
  const all = rings.flat();
  const xs = all.map(p => p[0]);
  const ys = all.map(p => p[1]);
  const main = [...rings].sort((a, b) => areaOf(b) - areaOf(a))[0];
  const middle: Point = [main.reduce((s, p) => s + p[0], 0) / main.length, main.reduce((s, p) => s + p[1], 0) / main.length];
  return {
    name, bangla, tone, rings, middle,
    d: rings.map(r => `M${r.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L')}Z`).join(''),
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
  };
});

export const COUNTRY = DISTRICTS.map(d => d.d).join('');

const inRing = ([x, y]: Point, ring: Point[]) => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

export const districtAt = (p: Point) =>
  DISTRICTS.find(d => p[0] >= d.box[0] && p[0] <= d.box[2] && p[1] >= d.box[1] && p[1] <= d.box[3] && d.rings.some(r => inRing(p, r)));
export const districtOf = (at: LatLng) => districtAt(project(at));
export const isOnLand = (p: Point) => Boolean(districtAt(p));

export const inBangladesh = ([lat, lng]: LatLng) => lat > 20.5 && lat < 26.7 && lng > 88 && lng < 92.75;

/** Straight-line distance in km. */
export const kmBetween = (a: LatLng, b: LatLng) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

const n = (v: number) => v.toFixed(2);

/** Smooth curve through every point. */
export const curveThrough = (pts: Point[]) => {
  let d = `M${n(pts[0][0])},${n(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`;
  }
  return d;
};

/** One gentle bend between two points. */
export const arc = (a: Point, b: Point, bend = 0.18) => {
  const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend;
  const my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend;
  return `M${n(a[0])},${n(a[1])}Q${n(mx)},${n(my)} ${n(b[0])},${n(b[1])}`;
};

/** Dash pattern that shows the first part of a line as running stitches. For paths with pathLength 1. */
export const stitches = (shown: number, count: number) => {
  if (shown <= 0) return '0 2';
  const step = 1 / count;
  const thread = step * 0.68;
  const whole = Math.floor(shown / step);
  const part = Math.min(shown - whole * step, thread);
  return `${`${thread.toFixed(5)} ${(step - thread).toFixed(5)} `.repeat(whole)}${part.toFixed(5)} 2`;
};

export interface Box { x: number; y: number; w: number; h: number }

export const boxAround = (pts: Point[], pad: number, min: number): Box => {
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.max((x1 - x0) * (1 + pad * 2), min);
  const h = Math.max((y1 - y0) * (1 + pad * 2), min);
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w, h };
};
