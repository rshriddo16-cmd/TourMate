import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { SceneKey } from './Scenes';
import Quilt, { isOnRiver } from './Quilt';
import Vehicle from './Vehicle';
import { Trip, VehicleKind } from '../types';
import { arc, Box, boxAround, curveThrough, isOnLand, Point, project, stitches } from '../lib/geo';

export interface Step {
  key: string;
  /** 0 is the way there, then one chapter per day. */
  chapter: number;
  d: string;
  end: Point;
  mode: VehicleKind;
  title: string;
  detail: string;
  box: Box;
  slot?: string;
}

const ORIGIN = { name: 'Dhaka', at: [23.75, 90.41] as [number, number] };

/** Turns a trip into the moves shown on the map: the way from Dhaka, then every stop. */
export const tripSteps = (trip: Trip): Step[] => {
  const { destination: d, travel } = trip;
  const steps: Step[] = [];
  if (d.route.length && travel) {
    const whole = boxAround(d.route.flatMap(r => r.via).map(project), 0.22, 150);
    d.route.forEach((leg, i) => {
      const pts = leg.via.map(project);
      const main = i === 0;
      steps.push({
        key: `way-${i}`, chapter: 0,
        d: main && travel.mode === 'plane' ? arc(pts[0], pts[pts.length - 1], -0.16) : curveThrough(pts),
        end: pts[pts.length - 1],
        mode: main ? travel.mode : leg.mode,
        title: `${main ? (d.from ?? ORIGIN).name : d.route[i - 1].to} to ${leg.to}`,
        detail: main ? `${travel.name}, ${travel.hours}` : `By ${leg.mode === 'cng' ? 'CNG' : leg.mode}`,
        box: whole,
      });
    });
  }
  let from = project(d.hub);
  trip.days.forEach(day => {
    if (!day.stops.length) return;
    const start = d.moves ? from : project(d.hub);
    const pts = day.stops.map(s => project(s.stop.at));
    const whole = boxAround([start, ...pts], 0.3, 1.2);
    // When some stops are far apart and others are neighbours, follow each hop instead of showing the whole day.
    const crowded = pts.some((p, i) => pts.some((q, j) => j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.max(whole.w, whole.h) * 0.09));
    from = start;
    day.stops.forEach((s, i) => {
      const local = d.around.mode;
      const far = Math.hypot(pts[i][0] - from[0], pts[i][1] - from[1]);
      const nearWater = s.stop.kind === 'water' && /boat|shuvolong|row|lalakhal|haor|cruise/i.test(`${s.stop.name} ${s.stop.note}`);
      steps.push({
        key: `${day.day}-${s.slot}`, chapter: day.day,
        d: arc(from, pts[i], far < 0.5 ? 0.3 : i % 2 ? 0.16 : -0.16),
        end: pts[i],
        mode: nearWater ? 'boat' : local === 'jeep' && far < 1.5 ? 'rickshaw' : local,
        title: s.stop.name, detail: s.time, slot: s.slot,
        box: crowded ? boxAround([from, pts[i]], 0.55, 0.9) : whole,
      });
      from = pts[i];
    });
  });
  return steps;
};

const GLYPHS: Record<SceneKey, React.ReactNode[]> = {
  coast: [
    <g key="palm"><path d="M0 0Q2-9 0-17" stroke="#8A6A48" strokeWidth="2.2" fill="none" /><path d="M0-17q-7-5-11 1M0-17q7-5 11 1M0-17q-5-8-9-7M0-17q5-8 9-7" stroke="#4E8B3A" strokeWidth="3" fill="none" strokeLinecap="round" /></g>,
    <path key="hill" d="M-14 0Q0-20 14 0Z" fill="#8DBB6A" />,
  ],
  tea: [
    <g key="tea" fill="none" strokeLinecap="round" strokeDasharray="0 4.4"><path d="M-13 0H14" stroke="#4E8B3A" strokeWidth="5.4" /><path d="M-11-5H12" stroke="#6FA64A" strokeWidth="5" /><path d="M-9-10H10" stroke="#7FB552" strokeWidth="4.6" /></g>,
    <g key="tree"><path d="M0 0V-12" stroke="#4A3A2C" strokeWidth="2" /><ellipse cx="0" cy="-14" rx="9" ry="4.6" fill="#2F6B3C" /></g>,
  ],
  hills: [
    <g key="hill"><path d="M-18 0Q-6-26 4-12Q10-20 20 0Z" fill="#6DA35A" /><path d="M-18 0Q-8-24 0-16Q-8-8-4 0Z" fill="#4E8B3A" /></g>,
    <g key="tree"><circle cx="0" cy="-7" r="6.5" fill="#2F6B3C" /><circle cx="-1.6" cy="-9" r="4.2" fill="#4E8B3A" /></g>,
  ],
  mangrove: [
    <g key="man"><path d="M0-6-5 1M0-6V1M0-6 5 1" stroke="#5B4632" strokeWidth="1.6" /><circle cx="-5" cy="-10" r="5.4" fill="#2C7A72" /><circle cx="4" cy="-11" r="6.4" fill="#1F5B45" /></g>,
    <g key="man2"><circle cx="-6" cy="-5" r="5" fill="#3F8A4F" /><circle cx="2" cy="-7" r="6" fill="#2F6B3C" /><circle cx="9" cy="-4" r="4.4" fill="#3F8A4F" /></g>,
  ],
  city: [
    <g key="house"><path d="M-11 0V-11H-1V0ZM1 0V-17H10V0Z" fill="#EBA48D" /><path d="M3-14h2v3H3ZM7-14h2v3H7ZM3-8h2v3H3ZM7-8h2v3H7ZM-9-8h2v3h-2ZM-5-8h2v3h-2Z" fill="#fff" opacity=".8" /></g>,
    <g key="dome"><path d="M-8 0V-7H8V0Z" fill="#D9527A" /><path d="M-6-7Q-6-15 0-19Q6-15 6-7Z" fill="#C2335B" /></g>,
  ],
  river: [
    <g key="reed" fill="none" stroke="#4E8B3A" strokeWidth="2" strokeLinecap="round"><path d="M-6 0Q-7-9-10-14M-2 0Q-2-11 0-18M3 0Q4-9 9-13" /></g>,
    <g key="tree"><circle cx="0" cy="-7" r="6.5" fill="#4E8B3A" /><circle cx="-1.6" cy="-9" r="4.2" fill="#8DBB6A" /></g>,
  ],
  heritage: [
    <g key="spire"><path d="M-9 0V-9H9V0Z" fill="#CC5F2F" /><path d="M-7-9Q-7-19 0-25Q7-19 7-9Z" fill="#B4481F" /><path d="M-2.4 0v-4a2.4 2.4 0 0 1 4.8 0v4Z" fill="#6E2812" /></g>,
    <g key="tree"><circle cx="0" cy="-7" r="6.5" fill="#5E8A3C" /><circle cx="-1.6" cy="-9" r="4.2" fill="#8DBB6A" /></g>,
  ],
};

/** Trees, hills and houses for one camera position, kept clear of the stops. */
const Scenery: React.FC<{ trip: Trip; box: Box; shown: boolean }> = React.memo(({ trip, box, shown }) => {
  const { destination: d } = trip;
  const items = useMemo(() => {
    const keepClear = [project(d.hub), ...d.stops.map(s => project(s.at))];
    const span = Math.max(box.w, box.h) * 2.3;
    const size = span / 34;
    let seed = Math.abs(Math.round((box.x + box.y) * 97)) + 13;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const placed: { p: Point; g: number }[] = [];
    for (let i = 0; i < 1400 && placed.length < 170; i++) {
      const p: Point = [box.x + (r() - 0.5) * span, box.y + (r() - 0.5) * span];
      if (!isOnLand(p)) continue;
      if (isOnRiver(p, size * 0.6, Math.max(box.w, box.h) / 700)) continue;
      if (keepClear.some(s => Math.hypot(s[0] - p[0], s[1] - p[1]) < size)) continue;
      if (placed.some(o => Math.hypot(o.p[0] - p[0], o.p[1] - p[1]) < size * 1.25)) continue;
      placed.push({ p, g: r() > (d.scene === 'heritage' ? 0.9 : 0.45) ? 0 : 1 });
    }
    return placed.sort((a, b) => a.p[1] - b.p[1]).map(o => ({ ...o, s: size / 36 }));
  }, [d, box.x, box.y, box.w, box.h]);
  const glyphs = GLYPHS[d.scene];
  return (
    <g className={`map-scenery ${shown ? 'is-shown' : ''}`}>
      {items.map((o, i) => <g key={i} transform={`translate(${o.p[0].toFixed(3)} ${o.p[1].toFixed(3)}) scale(${o.s.toFixed(5)})`}>{glyphs[o.g % glyphs.length]}</g>)}
    </g>
  );
});

const CITIES: [string, [number, number]][] = [
  ['Rajshahi', [24.37, 88.6]], ['Rangpur', [25.75, 89.25]], ['Mymensingh', [24.75, 90.4]], ['Sylhet', [24.896, 91.869]],
  ['Khulna', [22.815, 89.56]], ['Barishal', [22.7, 90.36]], ['Chattogram', [22.36, 91.8]],
];

interface RouteMapProps {
  trip: Trip;
  steps: Step[];
  active: number;
  playing: boolean;
  onActive: (index: number) => void;
  onPlaying: (playing: boolean) => void;
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const RouteMap: React.FC<RouteMapProps> = ({ trip, steps, active, playing, onActive, onPlaying }) => {
  const frame = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const vehicle = useRef<SVGGElement>(null);
  const flip = useRef<SVGGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const camera = useRef<{ x: number; y: number; w: number } | null>(null);
  const elapsed = useRef(0);
  const [size, setSize] = useState({ w: 600, h: 600 });

  const step = steps[Math.min(active, steps.length - 1)];
  const chapter = step?.chapter ?? 0;
  const last = steps.length - 1;

  useLayoutEffect(() => {
    const el = frame.current!;
    const measure = () => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 600 });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => { elapsed.current = 0; }, [step?.key, step?.d]);

  // One loop moves the camera, draws the line and drives the vehicle.
  useEffect(() => {
    if (!step) return;
    const instant = still();
    const travelTime = chapter === 0 ? 3000 : 1300;
    const restTime = chapter === 0 ? 700 : 1500;
    let raf = 0;
    let before = performance.now();
    let advanced = false;
    const unit = Math.max(step.box.w / size.w, step.box.h / size.h);
    paths.current.slice(0, steps.length).forEach((p, i) => {
      if (p && i !== active) p.style.strokeDasharray = i < active ? stitches(1, Math.max(3, Math.min(90, Math.round(p.getTotalLength() / unit / 25)))) : '0 2';
    });

    const tick = (now: number) => {
      const dt = Math.min(now - before, 60);
      before = now;
      elapsed.current += dt;

      // Leave room for the caption above and the controls below.
      const aspect = size.w / size.h;
      const w = Math.max((step.box.w * size.w) / (size.w - 60), (step.box.h * size.w) / Math.max(size.h - 200, 140));
      const target = { x: step.box.x, y: step.box.y, w };
      // How many stitches fit the line once the camera has settled.
      const u = w / size.w;
      const cam = camera.current ?? { ...target };
      const k = instant ? 1 : 1 - Math.exp(-dt / 420);
      const wide = Math.exp(Math.log(cam.w) + (Math.log(target.w) - Math.log(cam.w)) * k);
      // Zooming in also pulls the view towards the target, so it never drifts off the screen.
      const left = (1 - k) * Math.min(1, wide / cam.w);
      cam.x = target.x + (cam.x - target.x) * left;
      cam.y = target.y + (cam.y - target.y) * left;
      cam.w = wide;
      camera.current = cam;
      const h = cam.w / aspect;
      svg.current?.setAttribute('viewBox', `${cam.x - cam.w / 2} ${cam.y - h / 2} ${cam.w} ${h}`);
      svg.current?.style.setProperty('--u', String(cam.w / size.w));

      const linear = instant ? 1 : Math.min(elapsed.current / travelTime, 1);
      const t = linear < 0.5 ? 2 * linear * linear : 1 - (-2 * linear + 2) ** 2 / 2;
      const path = paths.current[active];
      if (path && vehicle.current && flip.current) {
        const length = path.getTotalLength();
        path.style.strokeDasharray = stitches(t, Math.max(3, Math.min(90, Math.round(length / u / 19))));
        const p = path.getPointAtLength(length * t);
        const ahead = path.getPointAtLength(Math.min(length * t + length * 0.02, length));
        const behind = path.getPointAtLength(Math.max(length * t - length * 0.02, 0));
        vehicle.current.style.transform = `translate(${p.x}px, ${p.y}px) scale(var(--u))`;
        flip.current.style.transform = `scale(${ahead.x < behind.x ? -1 : 1}, 1)`;
        // On arrival the vehicle makes way for the pin.
        vehicle.current.style.opacity = chapter > 0 && linear >= 1 ? '0' : '1';
      }

      if (playing && !advanced && elapsed.current > travelTime + restTime) {
        advanced = true;
        if (active < last) onActive(active + 1);
        else onPlaying(false);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step, steps, active, playing, last, size, chapter, onActive, onPlaying]);

  const toggle = useCallback(() => {
    if (!playing && active >= last) onActive(0);
    onPlaying(!playing);
  }, [playing, active, last, onActive, onPlaying]);

  // Keep the scenery of the view we are leaving until the next one has faded in.
  const wayBox = useMemo(() => boxAround([project(trip.destination.hub), ...trip.destination.stops.map(s => project(s.at))], 0.35, 5), [trip.destination]);
  const viewKey = (s: Step) => (s.chapter === 0 ? 'way' : [s.box.x, s.box.y, s.box.w].map(n => n.toFixed(3)).join());
  const recent = useRef<{ key: string; box: Box }[]>([]);
  if (step && recent.current[0]?.key !== viewKey(step)) {
    const view = { key: viewKey(step), box: step.chapter === 0 ? wayBox : step.box };
    recent.current = [view, ...recent.current.filter(v => v.key !== view.key)].slice(0, 2);
  }
  const views = [...recent.current].sort((a, b) => a.key.localeCompare(b.key));

  if (!step) return null;
  const chapters = [...new Set(steps.map(s => s.chapter))];
  const finished = !playing && active >= last;
  const inChapter = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter === chapter);

  return (
    <div className="route-map" ref={frame}>
      <svg ref={svg} className="route-svg" role="img" aria-label={`Map of the trip to ${trip.destination.name}. Now showing: ${step.title}`}>
        <Quilt tone="soft" near={chapter === 0 ? undefined : step.box} grain={Math.max(step.box.w / size.w, step.box.h / size.h) * 1.25} />
        {views.map(v => <Scenery key={v.key} trip={trip} box={v.box} shown={v.key === viewKey(step)} />)}
        {chapter === 0 && CITIES.filter(([name]) => name !== trip.destination.name && name !== trip.destination.from?.name && !trip.destination.route.some(leg => leg.to === name)).map(([name, at]) => {
          const [x, y] = project(at);
          return <g key={name} className="map-city" style={{ transform: `translate(${x}px, ${y}px) scale(var(--u))` }}><circle r="3" /><text x="8" y="5">{name}</text></g>;
        })}

        {steps.map((s, i) => {
          const shown = s.chapter === chapter || s.chapter === 0;
          return (
            <g key={s.key} className={`map-leg ${shown ? '' : 'is-hidden'} ${s.chapter === 0 && chapter > 0 ? 'is-faint' : ''}`}>
              <path d={s.d} className="map-plan" />
              {i <= active && <path d={s.d} className="map-under" />}
              <path
                ref={el => { paths.current[i] = el; }}
                d={s.d}
                pathLength={1}
                className="map-done"
              />
            </g>
          );
        })}

        {chapter === 0 && (() => {
          const start = trip.destination.from ?? ORIGIN;
          const [x, y] = project(start.at);
          return <g className="map-place" style={{ transform: `translate(${x}px, ${y}px) scale(var(--u))` }}><circle r="8" /><text x="0" y="-18">{start.name}</text></g>;
        })()}
        {chapter === 0 && inChapter.map(({ s, i }) => (
          <g key={s.key} className="map-place is-end" style={{ transform: `translate(${s.end[0]}px, ${s.end[1]}px) scale(var(--u))` }}>
            <circle r="8" />
            <text x="0" y="28">{trip.destination.route[i].to}</text>
          </g>
        ))}

        {/* The active pin is drawn last, on top of its neighbours. */}
        {chapter > 0 && inChapter.map((item, n) => ({ ...item, n })).sort((a, b) => Number(a.i === active) - Number(b.i === active)).map(({ s, i, n }) => (
          <g
            key={s.key}
            className={`map-pin ${i === active ? 'is-active' : ''} ${i < active ? 'is-past' : ''}`}
            style={{ transform: `translate(${s.end[0]}px, ${s.end[1]}px) scale(var(--u))` }}
            onClick={() => { onPlaying(false); onActive(i); }}
          >
            <title>{s.title}</title>
            <g className="map-pin-body"><path d="M0 0C-5-10-17-15-17-28a17 17 0 0 1 34 0C17-15 5-10 0 0Z" /><text y="-22">{n + 1}</text></g>
          </g>
        ))}

        <g ref={vehicle} className="map-vehicle"><g ref={flip}><g className="map-vehicle-body"><Vehicle kind={step.mode} /></g></g></g>
      </svg>

      <div className="map-caption" key={step.key} aria-live="polite">
        <span>{chapter === 0 ? 'Getting there' : `Day ${chapter}, ${step.detail}`}</span>
        <strong>{step.title}</strong>
        {chapter === 0 && <span>{step.detail}</span>}
      </div>

      <div className="map-controls">
        <button type="button" onClick={() => { onPlaying(false); onActive(Math.max(active - 1, 0)); }} disabled={active === 0} aria-label="Previous stop"><SkipBack /></button>
        <button type="button" className="map-play" onClick={toggle}>
          {playing ? <><Pause aria-hidden="true" />Pause</> : finished ? <><RotateCcw aria-hidden="true" />Replay</> : <><Play aria-hidden="true" />Play trip</>}
        </button>
        <button type="button" onClick={() => { onPlaying(false); onActive(Math.min(active + 1, last)); }} disabled={active >= last} aria-label="Next stop"><SkipForward /></button>
        <div className="map-progress" aria-hidden="true">
          {chapters.map(c => {
            const own = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.chapter === c);
            const done = own.filter(({ i }) => i <= active).length / own.length;
            return <span key={c} style={{ flexGrow: own.length }}><i style={{ transform: `scaleX(${done})` }} /></span>;
          })}
        </div>
      </div>
    </div>
  );
};

export default RouteMap;
