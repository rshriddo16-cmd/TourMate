import React, { useId } from 'react';
import { LatLng } from '../types';
import { Box, COUNTRY, curveThrough, DISTRICTS, District, Point, project } from '../lib/geo';

/*
 * Bangladesh as a nakshi kantha, the stitched quilt of Bengal: every district is a patch with its own
 * running stitch, rivers are ribbons, and small motifs are embroidered where they belong.
 */
const VIVID = ['#E0532F', '#F7B733', '#1F8F8A', '#C2335B', '#5F9B42', '#F5E2B4', '#3B7FB0'];
const SOFT = ['#F8D5C7', '#FBE6B6', '#CBE5DF', '#F5CFDA', '#D9E8C5', '#FBF2DC', '#CFE1EE'];

/** Fields and paddy, for the ground of one day. */
const FIELD = ['#E2ECC9', '#EDEFCB', '#D8E8CC', '#EAEBC6', '#DCEBC3', '#F1EFD3', '#DAE9D4'];

const river = (pts: LatLng[]) => curveThrough(pts.map(project));

/** Course and width of the main rivers and Kaptai Lake. */
const WATER: [LatLng[], number][] = [
  [[[26.0, 89.75], [25.5, 89.68], [24.9, 89.63], [24.4, 89.74], [23.82, 89.76]], 7],
  [[[24.62, 88.12], [24.33, 88.6], [24.07, 89.05], [23.82, 89.76], [23.5, 90.2], [23.25, 90.62]], 6],
  [[[24.92, 92.3], [24.888, 91.868], [24.92, 91.4], [24.55, 91.1], [24.05, 91.0], [23.55, 90.65], [23.25, 90.62], [22.85, 90.68], [22.4, 90.85], [22.0, 91.0]], 7],
  [[[23.88, 90.33], [23.75, 90.345], [23.713, 90.37], [23.7035, 90.392], [23.7025, 90.412], [23.685, 90.435], [23.63, 90.48], [23.57, 90.55]], 0.7],
  [[[23.1, 89.58], [22.82, 89.575], [22.6, 89.55], [22.47, 89.6], [22.25, 89.59], [22.0, 89.53], [21.75, 89.5]], 2.4],
  [[[22.25, 89.59], [22.1, 89.66], [21.95, 89.74], [21.85, 89.795], [21.75, 89.83]], 1.5],
  [[[22.75, 90.4], [22.3, 90.35], [21.95, 90.25], [21.83, 90.22]], 2],
  [[[22.66, 92.2], [22.5, 92.14], [22.44, 92.0], [22.34, 91.84], [22.24, 91.8]], 1.6],
  [[[21.9, 92.4], [22.12, 92.27], [22.2, 92.226], [22.18, 92.13], [22.1, 91.98], [22.12, 91.86]], 0.8],
  [[[22.5, 92.22], [22.57, 92.26], [22.63, 92.2], [22.66, 92.215], [22.7, 92.28], [22.8, 92.31], [22.9, 92.36]], 4.2],
  [[[22.66, 92.215], [22.7, 92.18], [22.78, 92.17]], 2.6],
];
const RIVERS = WATER.map(([pts, w]) => [river(pts), w] as const);

/** Rivers never grow wider than this many pixels, or one would fill the map when a day stays inside a city. */
const RIVER_PX = 46;
const capped = (w: number, px: number) => ({ strokeWidth: `min(${w}px, calc(var(--u, 1) * ${px}px))` });

/** True within `margin` map units of a river bank, when one pixel is `unit` map units. */
export const isOnRiver = ([x, y]: Point, margin: number, unit: number) =>
  WATER.some(([pts, w]) => pts.some((at, i) => {
    if (!i) return false;
    const [x1, y1] = project(pts[i - 1]);
    const [x2, y2] = project(at);
    const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
    return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)) < Math.min(w, unit * RIVER_PX) / 2 + margin;
  }));

const SAINT_MARTIN = `${river([[20.642, 92.32], [20.636, 92.3305], [20.615, 92.332], [20.585, 92.3405], [20.578, 92.337], [20.6, 92.325], [20.622, 92.314], [20.638, 92.315], [20.642, 92.32]])}Z`;

/** Line-drawn motifs, about 40 wide, centred on 0,0. */
const MOTIFS: Record<string, React.ReactNode> = {
  lotus: <path d="M0 14Q-9 0 0-18Q9 0 0 14ZM0 14Q-20 8-17-10Q-4-4 0 14ZM0 14Q20 8 17-10Q4-4 0 14ZM0 14Q-24 18-28 2Q-12 2 0 14ZM0 14Q24 18 28 2Q12 2 0 14Z" />,
  fish: <path d="M-24 0Q-4-17 16 0Q-4 17-24 0ZM16 0L28-9Q24 0 28 9ZM-14-3v.1M-6-8Q0 0-6 8M2-8Q7 0 2 8" />,
  mango: <path d="M-14 12Q-22-14 4-18Q22-18 18-2Q14 10 6 6Q14-2 6-6Q-6-6-2 8Q2 18-14 12ZM-6 4Q-8-8 4-12" />,
  leaf: <path d="M-18 16Q-20-14 18-18Q18 16-18 16ZM-18 16Q0 2 14-14M-8 7V-6M0 0V-11M-6 5H8M2-2H14" />,
  boat: <path d="M-26-2Q-14 8 0 8T26-2Q16 18 0 18T-26-2ZM0 6V-22M0-22Q18-12 14 2H0" />,
  hills: <path d="M-28 12L-14-10L-4 4L8-16L28 12ZM-20 12L-14 0L-8 12M2 12L8-4L16 12" />,
  sun: <path d="M8 0A8 8 0 1 1-8 0A8 8 0 1 1 8 0M0-13V-21M0 13V21M-13 0H-21M13 0H21M-9-9L-15-15M9 9L15 15M9-9L15-15M-9 9L-15 15" />,
};
const EMBROIDERY: [string, LatLng, number][] = [
  ['lotus', [24.35, 90.05], 1], ['fish', [23.05, 90.72], 0.72], ['mango', [24.62, 88.62], 0.95], ['leaf', [24.45, 91.85], 0.8], ['boat', [22.35, 90.1], 0.8],
  ['hills', [22.75, 92.25], 0.75], ['sun', [25.65, 89.0], 0.95], ['fish', [24.85, 91.05], 0.72], ['lotus', [23.3, 89.2], 0.8], ['leaf', [22.0, 89.3], 0.7], ['boat', [24.7, 90.75], 0.6], ['mango', [25.1, 89.35], 0.62],
];

interface QuiltProps {
  tone: 'vivid' | 'soft';
  /** Map units covered by one screen pixel, so the stitches keep their size at any zoom. */
  grain?: number;
  /** Draw only the districts around this view. */
  near?: Box;
  onPick?: (d: District) => void;
  onHover?: (d: District | null) => void;
  /** Sew the patches on one by one. */
  enter?: boolean;
}

const DHAKA = project([23.75, 90.41]);
const ORDER = DISTRICTS.map(d => Math.hypot(d.middle[0] - DHAKA[0], d.middle[1] - DHAKA[1]) / 420);

const Quilt: React.FC<QuiltProps> = ({ tone, grain = 1, near, onPick, onHover, enter }) => {
  const id = useId().replace(/[^\w]/g, '');
  const vivid = tone === 'vivid';

  const g = 2 ** Math.round(Math.log2(grain));
  const span = near ? Math.max(near.w, near.h) * 2.4 : 0;
  const shown = near ? DISTRICTS.filter(d => d.box[0] < near.x + span && d.box[2] > near.x - span && d.box[1] < near.y + span && d.box[3] > near.y - span) : DISTRICTS;
  const closeUp = Boolean(near) && span < 400;
  const colors = vivid ? VIVID : closeUp ? FIELD : SOFT;
  return (
    <g className={`quilt quilt-${tone}`}>
      <defs>
        {colors.map((_, i) => (
          <pattern key={i} id={`${id}${i}`} width="15" height="13" patternUnits="userSpaceOnUse" patternTransform={`scale(${g}) rotate(${[0, 90, 45, -45, 0, 90, -30][i]})`}>
            <path d="M2 3.5H9M9.5 10H15M0 10H1.5" stroke={vivid && i !== 5 ? '#fff' : vivid ? '#C98A2B' : '#fff'} strokeOpacity={vivid ? 0.42 : closeUp ? 0.7 : 0.95} strokeWidth={vivid ? 1.5 : 1.7} strokeLinecap="round" />
          </pattern>
        ))}
      </defs>
      {!closeUp && (
        <>
          <g fill="none" strokeLinejoin="round">
            {(vivid ? [[150, '#0F4A52'], [100, '#125761'], [54, '#17676F']] : [[70, '#B4DAD6'], [34, '#C4E3DF']]).map(([w, c]) => <path key={w} d={COUNTRY} stroke={c as string} strokeWidth={w} transform="translate(0 10)" />)}
          </g>
          <g className="quilt-side">{[15, 11, 7, 3].map(y => <path key={y} d={COUNTRY} transform={`translate(0 ${y})`} />)}</g>
        </>
      )}
      {shown.map(d => (
        <g key={d.name} className={enter ? 'patch is-sewn' : 'patch'} style={enter ? { animationDelay: `${(ORDER[DISTRICTS.indexOf(d)] * 0.9).toFixed(2)}s` } : undefined}
          onClick={onPick && (() => onPick(d))} onPointerEnter={onHover && (() => onHover(d))} onPointerLeave={onHover && (() => onHover(null))}>
          <path d={d.d} fill={colors[d.tone]} className="patch-cloth" />
          <path d={d.d} fill={`url(#${id}${d.tone})`} className="patch-stitch" />
        </g>
      ))}
      <path d={SAINT_MARTIN} fill={colors[1]} className="patch-cloth" />
      <g className="quilt-rivers">
        {RIVERS.map(([d, w]) => <path key={d} d={d} style={capped(vivid ? Math.max(w * 0.85, 1.4) : w, RIVER_PX)} />)}
        {RIVERS.slice(0, 3).map(([d, w]) => <path key={`f${d}`} d={d} className="river-flow" style={capped(w * 0.2, 7)} />)}
      </g>
      {!closeUp && grain > 0.4 && (
        <g className="quilt-motifs">
          {EMBROIDERY.map(([name, at, s], i) => { const [x, y] = project(at); return <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>{MOTIFS[name]}</g>; })}
        </g>
      )}
    </g>
  );
};

export default React.memo(Quilt);
