import React, { useEffect, useMemo, useRef, useState } from 'react';
import Quilt from './Quilt';
import Vehicle from './Vehicle';
import { LatLng, StopKind, VehicleKind } from '../types';
import { arc, Box, boxAround, curveThrough, District, DISTRICTS, districtAt, kmBetween, Point, project, stitches } from '../lib/geo';
import { roadBetween } from '../lib/starter';

export interface Pin { key: string; at: LatLng; kind?: StopKind; label?: string }

interface JourneyMapProps {
  from: { name: string; at: LatLng };
  to?: { name: string; at: LatLng };
  /** Points that drop on the map as they are found. */
  pins?: Pin[];
  /** Leave the country view and move in on the pins. */
  close?: boolean;
  onPick?: (d: District) => void;
  className?: string;
}

const COUNTRY_BOX: Box = boxAround(DISTRICTS.flatMap(d => [[d.box[0], d.box[1]], [d.box[2], d.box[3]]] as Point[]), 0.03, 100);
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The country as a quilt, with one journey sewn across it. */
const JourneyMap: React.FC<JourneyMapProps> = ({ from, to, pins = [], close = false, onPick, className = '' }) => {
  const svg = useRef<SVGSVGElement>(null);
  const thread = useRef<SVGPathElement>(null);
  const vehicle = useRef<SVGGElement>(null);
  const flip = useRef<SVGGElement>(null);
  const camera = useRef<Box | null>(null);
  const [hover, setHover] = useState<District | null>(null);
  const [arrived, setArrived] = useState(false);

  const start = project(from.at);
  const end = to && project(to.at);
  const km = to ? kmBetween(from.at, to.at) : 0;
  const mode: VehicleKind = km > 330 ? 'plane' : km < 25 ? 'rickshaw' : 'bus';
  const path = useMemo(() => {
    if (!to || km < 3) return '';
    const pts = roadBetween(from.at, to.at).map(project);
    return mode === 'plane' || pts.length === 2 ? arc(pts[0], pts[pts.length - 1], -0.18) : curveThrough(pts);
  }, [from.at[0], from.at[1], to?.at[0], to?.at[1]]);
  const lifted = end && districtAt(end);

  const points = pins.map(p => project(p.at));
  const target = close && end
    ? boxAround([end, ...points], 0.35, pins.length ? 5 : 70)
    : COUNTRY_BOX;
  const goal = useRef(target);
  goal.current = target;

  // The camera glides to wherever the plan is taking shape.
  useEffect(() => {
    let raf = 0;
    let before = performance.now();
    const move = (now: number) => {
      const el = svg.current;
      if (el) {
        const dt = Math.min(now - before, 60);
        before = now;
        const cam = camera.current ?? { ...goal.current };
        const k = still() ? 1 : 1 - Math.exp(-dt / 900);
        cam.x += (goal.current.x - cam.x) * k;
        cam.y += (goal.current.y - cam.y) * k;
        cam.w = Math.exp(Math.log(cam.w) + (Math.log(goal.current.w) - Math.log(cam.w)) * k);
        cam.h = Math.exp(Math.log(cam.h) + (Math.log(goal.current.h) - Math.log(cam.h)) * k);
        camera.current = cam;
        el.setAttribute('viewBox', `${cam.x - cam.w / 2} ${cam.y - cam.h / 2} ${cam.w} ${cam.h}`);
        const u = Math.max(cam.w / (el.clientWidth || 600), cam.h / (el.clientHeight || 600));
        el.style.setProperty('--u', String(u));
        if (Math.abs(goal.current.w - cam.w) < goal.current.w * 0.002 && Math.hypot(goal.current.x - cam.x, goal.current.y - cam.y) < goal.current.w * 0.002) return;
      }
      raf = requestAnimationFrame(move);
    };
    raf = requestAnimationFrame(move);
    const observer = new ResizeObserver(() => { cancelAnimationFrame(raf); before = performance.now(); raf = requestAnimationFrame(move); });
    if (svg.current) observer.observe(svg.current);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }, [target.x, target.y, target.w, target.h]);

  // Sew the route, with the vehicle pulling the thread.
  useEffect(() => {
    setArrived(!path);
    if (!path) return;
    let raf = 0;
    let begun = 0;
    const time = still() ? 1 : 1500 + Math.min(km, 400) * 4;
    const sew = (now: number) => {
      begun ||= now;
      const linear = Math.min((now - begun) / time, 1);
      const t = linear < 0.5 ? 2 * linear * linear : 1 - (-2 * linear + 2) ** 2 / 2;
      const line = thread.current;
      if (line && vehicle.current && flip.current) {
        const length = line.getTotalLength();
        line.style.strokeDasharray = stitches(t, Math.max(4, Math.round(length / 13)));
        const p = line.getPointAtLength(length * t);
        const behind = line.getPointAtLength(Math.max(0, length * t - 4));
        const ahead = line.getPointAtLength(Math.min(length, length * t + 4));
        vehicle.current.style.transform = `translate(${p.x}px, ${p.y}px) scale(var(--u))`;
        flip.current.style.transform = `scale(${ahead.x < behind.x ? -1 : 1}, 1)`;
      }
      if (linear < 1) raf = requestAnimationFrame(sew);
      else setArrived(true);
    };
    raf = requestAnimationFrame(sew);
    return () => cancelAnimationFrame(raf);
  }, [path, km]);

  const at = ([x, y]: Point): React.CSSProperties => ({ transform: `translate(${x}px, ${y}px) scale(var(--u))` });
  const zoomed = close && pins.length > 0;

  return (
    <svg ref={svg} className={`journey ${className}`} viewBox={`${COUNTRY_BOX.x - COUNTRY_BOX.w / 2} ${COUNTRY_BOX.y - COUNTRY_BOX.h / 2} ${COUNTRY_BOX.w} ${COUNTRY_BOX.h}`} role="img" aria-label={to ? `Map of Bangladesh with the way from ${from.name} to ${to.name}` : 'Map of Bangladesh'}>
      <Quilt tone="vivid" enter onPick={onPick} onHover={onPick && setHover} grain={zoomed ? target.w / 600 : 1} />
      {lifted && !zoomed && (
        <g key={lifted.name} className="patch-lifted">
          <path d={lifted.d} className="lift-shadow" transform="translate(0 6)" />
          <g className="lift-cloth"><path d={lifted.d} transform="translate(0 7)" className="lift-side" /><path d={lifted.d} className="lift-top" /></g>
        </g>
      )}
      {path && (
        <g key={path} className={zoomed ? 'journey-line is-faint' : 'journey-line'}>
          <path d={path} className="thread-shadow" />
          <path ref={thread} d={path} pathLength={1} className="thread" strokeDasharray="0 2" />
        </g>
      )}
      {!zoomed && <g className="spot" style={at(start)}><circle r="7" /><text y="27">{from.name}</text></g>}
      {hover && hover !== lifted && !zoomed && <g className="spot-hover" style={at(hover.middle)}><text>{hover.name}</text></g>}
      {path && !zoomed && <g ref={vehicle} className={`map-vehicle ${arrived ? 'is-parked' : ''}`}><g ref={flip}><g className="map-vehicle-body"><Vehicle kind={mode} /></g></g></g>}
      {end && arrived && !zoomed && (
        <g className="flag" style={at(end)}>
          <g className="flag-body"><path d="M0 0V-58" /><path d="M0-58H46L37-46L46-34H0Z" className="flag-cloth" /><circle r="5" /></g>
          <text y="-68">{to!.name}</text>
        </g>
      )}
      {pins.map((p, i) => (
        <g key={p.key} style={at(points[i])} className={`drop drop-${p.kind ?? 'near'}`}>
          <g className="drop-body">{p.kind ? <path d="M0 0C-5-10-17-15-17-28a17 17 0 0 1 34 0C17-15 5-10 0 0Z" /> : <circle r="5" />}{p.kind && <circle cy="-28" r="6" />}</g>
          {p.label && <text y="-54" textAnchor="middle">{p.label}</text>}
        </g>
      ))}
    </svg>
  );
};

export default JourneyMap;
