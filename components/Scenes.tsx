import React, { useId } from 'react';

/**
 * Poster-style landscapes of Bangladesh, drawn in SVG so the site needs no photo files.
 * Every scene is drawn on a 1600 x 1000 canvas with its subject around x = 1100,
 * which leaves the upper left as open sky for headlines.
 */
export type SceneKey = 'coast' | 'tea' | 'hills' | 'mangrove' | 'city' | 'river' | 'heritage';

const W = 1600;
const H = 1000;

const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

type Curve = (x: number) => number;

const line = (f: Curve, x0 = -40, x1 = W + 40, step = 20) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += step) pts.push(`${x},${f(x).toFixed(1)}`);
  return `M${pts.join('L')}`;
};
const land = (f: Curve) => `${line(f)}L${W + 40},${H + 40}L-40,${H + 40}Z`;

const Sky: React.FC<{ id: string; from: string; to: string }> = ({ id, from, to }) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={from} />
        <stop offset="0.62" stopColor={to} />
      </linearGradient>
    </defs>
    <rect x="-40" y="-40" width={W + 80} height={H + 80} fill={`url(#${id})`} />
  </>
);

const Birds: React.FC<{ x: number; y: number; color?: string }> = ({ x, y, color = '#10333A' }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round">
    <g className="scene-birds">
      <path d="M0 0q12-14 22 0q12-14 24 0" />
      <path d="M70 34q9-11 17 0q9-11 18 0" />
      <path d="M96-26q8-9 14 0q8-9 15 0" />
    </g>
  </g>
);

/** Country boat with a woven-mat roof and a boatman. */
const Nouka: React.FC<{ x: number; y: number; s?: number; hull?: string; roof?: string; shirt?: string }> = ({
  x, y, s = 1, hull = '#10333A', roof = '#D9A24E', shirt = '#D2401F',
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="scene-bob">
      <path d="M-62-22a52 46 0 0 1 104 0Z" fill={roof} />
      <path d="M-44-22a34 40 0 0 1 20-40M-18-22a40 46 0 0 1 4-46M12-22a40 46 0 0 0-8-46M32-22a34 40 0 0 0-18-38" fill="none" stroke="#10333A" strokeOpacity=".28" strokeWidth="3" />
      <path d="M104-104 142 30" stroke="#10333A" strokeWidth="4" strokeLinecap="round" />
      <path d="M92-30v-34q0-14 13-14t13 14v34Z" fill={shirt} />
      <circle cx="105" cy="-90" r="10" fill="#5B3526" />
      <path d="M-170-46Q-120-22-60-22H70Q130-22 186-58Q150 26 60 26H-50Q-140 26-170-46Z" fill={hull} />
      <path d="M-150-26Q-110-8-54-8H66Q120-8 164-32" fill="none" stroke="#F7B733" strokeWidth="5" />
    </g>
  </g>
);

const Ripples: React.FC<{ seed: number; y0: number; y1: number; n: number; color: string; opacity?: number }> = ({
  seed, y0, y1, n, color, opacity = 0.5,
}) => {
  const r = random(seed);
  return (
    <g fill={color} opacity={opacity} className="scene-ripples">
      {Array.from({ length: n }, (_, i) => {
        const t = r();
        const w = 40 + t * 150 * (0.4 + r());
        return <rect key={i} x={r() * W - 60} y={y0 + t * (y1 - y0)} width={w} height={3 + t * 5} rx="4" />;
      })}
    </g>
  );
};

/* ---------- Cox's Bazar: evening beach with a moon boat ---------- */
const Coast: React.FC<{ id: string }> = ({ id }) => {
  const r = random(7);
  const glints = Array.from({ length: 17 }, (_, i) => {
    const w = 230 - Math.abs(i - 4) * 9 + r() * 70 - 90;
    return { y: 566 + i * 12, w, x: 1130 - w / 2 + (r() - 0.5) * 46 };
  });
  const shore: Curve = x => 800 - x * 0.035 + Math.sin(x / 210) * 14;
  return (
    <>
      <Sky id={id} from="#FDEBC4" to="#F8AF84" />
      <circle className="scene-sun" cx="1130" cy="470" r="138" fill="#EF5B38" />
      <g fill="#FFF6E0" opacity=".75">
        <rect x="820" y="372" width="270" height="16" rx="8" />
        <rect x="910" y="404" width="420" height="14" rx="7" />
        <rect x="1240" y="300" width="230" height="14" rx="7" />
        <rect x="250" y="462" width="300" height="12" rx="6" />
      </g>
      <rect x="-40" y="556" width={W + 80} height="300" fill="#17767D" />
      <rect x="-40" y="556" width={W + 80} height="42" fill="#0F5E66" />
      <Ripples seed={31} y0={606} y1={760} n={34} color="#5FB4B2" />
      <g fill="#FBC987">{glints.map((g, i) => <rect key={i} x={g.x} y={g.y} width={g.w} height="6" rx="3" />)}</g>
      <Nouka x={640} y={612} s={0.42} />
      <path d={land(x => shore(x) - 36)} fill="#9CD3CC" />
      <path d={land(x => shore(x) - 20 + Math.sin(x / 60) * 5)} fill="#FFFDF5" />
      <path d={land(shore)} fill="#D9A971" />
      <path d={land(x => shore(x) + 46 + Math.sin(x / 130) * 9)} fill="#F2CE93" />
      {/* beach umbrellas */}
      {[[250, 872, 1], [420, 860, 0.86], [566, 850, 0.74]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <ellipse cx="14" cy="42" rx="84" ry="9" fill="#C08C54" opacity=".5" />
          <path d="M0 40V-70" stroke="#10333A" strokeWidth="6" />
          <path d="M-74-58Q0-142 74-58Z" fill={i === 1 ? '#F7B733' : '#D2401F'} />
          <path d="M-26-58Q0-150 26-58Z" fill="#FFFDF5" />
          <path d="M22 40 34 12 84 0M34 12 92 22 96 40" fill="none" stroke="#0F5E66" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}
      {/* moon boat */}
      <ellipse cx="1112" cy="850" rx="190" ry="17" fill="#B98550" opacity=".55" />
      <path d="M1120 800V560" stroke="#10333A" strokeWidth="7" />
      <path d="M1120 564 1214 592 1120 624Z" fill="#D2401F" />
      <path d="M820 640Q1090 1010 1424 566Q1136 830 820 640Z" transform="translate(0 40)" fill="#10333A" />
      <path d="M842 700Q1096 962 1400 640" fill="none" stroke="#F7B733" strokeWidth="9" transform="translate(0 14)" />
      <path d="M868 734Q1096 964 1372 690" fill="none" stroke="#D2401F" strokeWidth="9" transform="translate(0 14)" />
      <path d="M990 758 984 716M1060 774V728M1210 744 1216 700" stroke="#10333A" strokeWidth="8" strokeLinecap="round" />
      <Birds x={760} y={250} />
    </>
  );
};

/* ---------- Sylhet: tea rows ---------- */
const TeaHill: React.FC<{ top: Curve; rows: number; from: number; to: number; seed: number }> = ({ top, rows, from, to, seed }) => {
  const greens = ['#6FA64A', '#7FB552', '#639A45'];
  let y = from * 0.6;
  return (
    <>
      <path d={land(top)} fill="#2F6B3C" />
      {Array.from({ length: rows }, (_, k) => {
        const size = from + ((to - from) * k) / rows;
        y += size * 0.92;
        const offset = y;
        const flat = 1 - (k / rows) * 0.55;
        const f: Curve = x => top(800) + (top(x) - top(800)) * flat + offset;
        const d = line(f, -60 + ((k * 13 + seed) % 40), W + 60);
        return (
          <g key={k} fill="none" strokeLinecap="round">
            <path d={d} stroke="#23573A" strokeWidth={size} strokeDasharray={`0 ${size * 0.82}`} />
            <path d={d} stroke={greens[(k + seed) % 3]} strokeWidth={size * 0.84} strokeDasharray={`0 ${size * 0.82}`} transform={`translate(0 ${-size * 0.2})`} />
          </g>
        );
      })}
    </>
  );
};

const Picker: React.FC<{ x: number; y: number; s: number; sari: string }> = ({ x, y, s, sari }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M14-66 44-60 38-14 12-18Z" fill="#D9A24E" />
    <path d="M16-52 42-47M15-38 41-34" stroke="#9A6A28" strokeWidth="4" />
    <path d="M-22 20Q-26-60 0-74Q24-60 22 20Z" fill={sari} />
    <path d="M-10-54Q-34-40-42-18" stroke="#5B3526" strokeWidth="8" strokeLinecap="round" fill="none" />
    <circle cx="-3" cy="-86" r="13" fill="#5B3526" />
    <path d="M-10-100Q14-106 14-82Q16-66 6-62Q8-88-12-94Z" fill={sari} />
  </g>
);

const ShadeTree: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0Q-6-120 4-210M0-120Q30-160 62-186M0-100Q-30-140-56-160" fill="none" stroke="#4A3A2C" strokeWidth="9" strokeLinecap="round" />
    <g fill="#2B6A4B"><ellipse cx="4" cy="-226" rx="92" ry="34" /><ellipse cx="78" cy="-192" rx="62" ry="24" /><ellipse cx="-66" cy="-172" rx="58" ry="22" /></g>
    <g fill="#4E8B3A"><ellipse cx="-6" cy="-238" rx="72" ry="20" /><ellipse cx="74" cy="-200" rx="44" ry="13" /><ellipse cx="-70" cy="-179" rx="40" ry="11" /></g>
  </g>
);

const Tea: React.FC<{ id: string }> = ({ id }) => {
  const back: Curve = x => 600 - 90 * Math.exp(-(((x - 1240) / 330) ** 2)) - 40 * Math.exp(-(((x - 260) / 300) ** 2));
  const mid: Curve = x => 690 - 96 * Math.exp(-(((x - 760) / 340) ** 2)) + 20 * Math.sin(x / 260);
  const front: Curve = x => 850 - 100 * Math.exp(-(((x - 1420) / 420) ** 2)) - 24 * Math.exp(-(((x - 100) / 300) ** 2));
  return (
    <>
      <Sky id={id} from="#D3ECE4" to="#FBF1CC" />
      <circle className="scene-sun" cx="1170" cy="330" r="92" fill="#F7B733" />
      <path d={land(x => 500 + Math.sin(x / 170) * 34 + Math.sin(x / 71) * 12)} fill="#A9D3C3" />
      <path d={land(x => 560 + Math.sin(x / 210 + 2) * 36 + Math.sin(x / 90) * 9)} fill="#74B09B" />
      <TeaHill top={back} rows={7} from={15} to={21} seed={1} />
      <ShadeTree x={1290} y={560} s={0.72} />
      <ShadeTree x={930} y={630} s={0.62} />
      <TeaHill top={mid} rows={8} from={24} to={34} seed={2} />
      <Picker x={1000} y={762} s={0.82} sari="#D2401F" />
      <Picker x={1112} y={790} s={0.86} sari="#F7B733" />
      <ShadeTree x={330} y={760} s={1} />
      <TeaHill top={front} rows={6} from={40} to={62} seed={3} />
      <Picker x={1270} y={872} s={1.35} sari="#C2335B" />
      <path d={line(x => front(x) + 126, 1130, 1420)} fill="none" stroke="#23573A" strokeWidth="58" strokeLinecap="round" strokeDasharray="0 46" />
      <path d={line(x => front(x) + 114, 1130, 1420)} fill="none" stroke="#7FB552" strokeWidth="49" strokeLinecap="round" strokeDasharray="0 46" />
      <Birds x={760} y={330} />
    </>
  );
};

/* ---------- Sajek: ridges above the clouds ---------- */
const CloudBank: React.FC<{ y: number; seed: number; size: number; color: string }> = ({ y, seed, size, color }) => {
  const r = random(seed);
  return (
    <g fill={color} className="scene-clouds" style={{ animationDuration: `${size / 4}s` }}>
      {Array.from({ length: Math.ceil(1800 / (size * 1.05)) }, (_, i) => (
        <circle key={i} cx={-80 + i * size * 1.05 + r() * 30} cy={y + r() * size * 0.55} r={size * (0.55 + r() * 0.55)} />
      ))}
      <rect x="-40" y={y + size * 0.3} width={W + 80} height={size * 1.6} />
    </g>
  );
};

const Cottage: React.FC<{ x: number; y: number; s: number; roof?: string }> = ({ x, y, s, roof = '#D2401F' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-44 0V44M0 0V52M44 0V44" stroke="#4A3A2C" strokeWidth="7" />
    <rect x="-52" y="-50" width="104" height="54" fill="#F3D9A4" />
    <path d="M-52-32H52M-52-14H52" stroke="#C99A55" strokeWidth="3" />
    <rect x="-12" y="-38" width="24" height="42" fill="#0F5E66" />
    <rect x="24" y="-36" width="18" height="18" fill="#0F5E66" />
    <path d="M-74-44-44-96H44L74-44Z" fill={roof} />
    <path d="M-74-44-44-96H-26L-44-44Z" fill="#fff" opacity=".18" />
    <path d="M-62 4H62" stroke="#4A3A2C" strokeWidth="8" />
  </g>
);

const Hills: React.FC<{ id: string }> = ({ id }) => {
  const front: Curve = x => 850 - 150 * Math.exp(-(((x - 1180) / 330) ** 2)) + 18 * Math.sin(x / 120);
  const r = random(17);
  return (
    <>
      <Sky id={id} from="#C5E1EF" to="#FDE9CC" />
      <circle className="scene-sun" cx="1310" cy="352" r="78" fill="#F7B733" />
      <path d={land(x => 470 + Math.sin(x / 150) * 40 + Math.sin(x / 61) * 15)} fill="#A5C8D6" />
      <CloudBank y={548} seed={3} size={44} color="#F3F8F8" />
      <path d={land(x => 600 - 78 * Math.exp(-(((x - 420) / 260) ** 2)) + Math.sin(x / 100) * 24 + Math.sin(x / 43) * 8)} fill="#5D9DA6" />
      <CloudBank y={668} seed={9} size={62} color="#FFFFFF" />
      <path d={land(x => 742 - 60 * Math.exp(-(((x - 700) / 200) ** 2)) + Math.sin(x / 130 + 1) * 26 + Math.sin(x / 37) * 7)} fill="#2C7A72" />
      <CloudBank y={806} seed={23} size={74} color="#FFFFFF" />
      <path d={land(front)} fill="#2F6B3C" />
      <path d={land(x => front(x) + 62 + Math.sin(x / 70) * 10)} fill="#3F7F41" />
      <path d="M1130 1020Q1010 930 1130 860Q1240 800 1180 724" fill="none" stroke="#E9C58A" strokeWidth="30" strokeLinecap="round" />
      <Cottage x={1070} y={716} s={0.92} />
      <Cottage x={1270} y={694} s={1.12} roof="#C2335B" />
      <Cottage x={1430} y={770} s={0.8} roof="#F7B733" />
      <g>
        {Array.from({ length: 54 }, (_, i) => {
          const x = r() * W;
          const onRoad = x > 990 && x < 1260;
          const y = front(x) + 34 + r() * 190 + (onRoad ? 200 : 0);
          const s = 16 + r() * 24;
          return <g key={i}><circle cx={x} cy={y} r={s} fill="#23573A" /><circle cx={x - s * 0.2} cy={y - s * 0.25} r={s * 0.7} fill="#4E8B3A" /></g>;
        })}
      </g>
      <Birds x={800} y={360} />
    </>
  );
};

/* ---------- Sundarbans: mangrove creek ---------- */
const Mangrove: React.FC<{ id: string }> = ({ id }) => {
  const r = random(41);
  const canopy = (seed: number, y: number, size: number, color: string, gap: [number, number]) => {
    const q = random(seed);
    return (
      <g fill={color}>
        {Array.from({ length: 74 }, (_, i) => {
          const x = -40 + i * 23;
          const inGap = x > gap[0] && x < gap[1];
          return inGap ? null : <circle key={i} cx={x} cy={y - q() * size} r={size * (0.6 + q() * 0.5)} />;
        })}
      </g>
    );
  };
  return (
    <>
      <Sky id={id} from="#CBE8E2" to="#FBEFC6" />
      <circle className="scene-sun" cx="1010" cy="440" r="104" fill="#EF7B45" />
      {canopy(5, 590, 44, '#79B3A2', [0, 0])}
      <rect x="-40" y="580" width={W + 80} height="60" fill="#79B3A2" />
      {canopy(11, 606, 62, '#2C7A72', [830, 1170])}
      <path d="M-40 600H810Q850 660 800 690H-40ZM1190 600H1640V690H1210Q1160 660 1190 600Z" fill="#2C7A72" />
      <rect x="-40" y="652" width={W + 80} height="400" fill="#3D9490" />
      <path d="M-40 652H820Q700 690 520 700T-40 730ZM1640 652H1180Q1260 696 1400 704T1640 730Z" fill="#1E6B68" />
      <g fill="#FAC98A">{Array.from({ length: 12 }, (_, i) => { const w = 60 + r() * 110; return <rect key={i} x={1010 - w / 2 + (r() - 0.5) * 40} y={660 + i * 14} width={w} height="6" rx="3" />; })}</g>
      <Ripples seed={77} y0={700} y1={960} n={30} color="#8CCBC2" />
      <Nouka x={960} y={806} s={0.95} shirt="#C2335B" />
      {/* right bank with stilt-rooted tree */}
      <path d="M1180 1040Q1220 900 1400 872T1640 830V1040Z" fill="#8A6A48" />
      <path d="M1230 1040Q1280 930 1420 902T1640 866V1040Z" fill="#6F5338" />
      <g fill="none" stroke="#3B2B20" strokeLinecap="round">
        <path d="M1470 700Q1462 560 1482 440" strokeWidth="26" />
        <path d="M1470 690Q1400 740 1376 896M1470 700Q1436 790 1432 906M1472 700Q1486 800 1484 890M1476 690Q1540 750 1556 880M1476 680Q1590 730 1614 860" strokeWidth="12" />
        <path d="M1474 590Q1400 540 1350 450M1476 560Q1540 500 1600 450" strokeWidth="13" />
      </g>
      <g fill="#1F5B45">{[[1340, 420, 74], [1424, 372, 88], [1520, 350, 96], [1604, 420, 82], [1470, 440, 78], [1390, 470, 50]].map(([x, y, s], i) => <circle key={i} cx={x} cy={y} r={s} />)}</g>
      <g fill="#3F8A4F">{[[1326, 396, 46], [1410, 340, 56], [1510, 312, 62], [1590, 388, 50], [1462, 416, 38]].map(([x, y, s], i) => <circle key={i} cx={x} cy={y} r={s} />)}</g>
      <g fill="#3B2B20">{Array.from({ length: 34 }, (_, i) => { const x = 1240 + r() * 360; const y = 946 + r() * 60 - (x - 1240) * 0.14; const h = 18 + r() * 26; return <path key={i} d={`M${x - 5} ${y}L${x} ${y - h}L${x + 5} ${y}Z`} />; })}</g>
      {/* left bank with nipa palm */}
      <path d="M-40 1040V884Q160 880 300 940T470 1040Z" fill="#6F5338" />
      <g fill="none" strokeLinecap="round">
        {[-62, -44, -26, -8, 12, 30, 50].map((a, i) => (
          <g key={a} transform={`translate(130 930) rotate(${a})`}>
            <path d="M0 0Q14-120 0-236" stroke="#23573A" strokeWidth="7" />
            {Array.from({ length: 9 }, (_, k) => <path key={k} d={`M4 ${-50 - k * 21}q-26-20-36-50M6 ${-50 - k * 21}q26-20 34-50`} stroke={i % 2 ? '#3F8A4F' : '#2F6B3C'} strokeWidth="11" />)}
          </g>
        ))}
      </g>
      <Birds x={650} y={360} />
    </>
  );
};

/* ---------- Old Dhaka: Ahsan Manzil and festival kites ---------- */
const Kite: React.FC<{ x: number; y: number; s: number; a: number; c1: string; c2: string }> = ({ x, y, s, a, c1, c2 }) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <g className="scene-kite" style={{ animationDelay: `${-x / 300}s` }}>
    <path d="M0 46Q-30 170 20 420" fill="none" stroke="#10333A" strokeOpacity=".35" strokeWidth="2.5" />
    <path d="M0-50 46 0 0 50-46 0Z" fill={c1} />
    <path d="M0-50 46 0H-46Z" fill={c2} />
    <path d="M0-50V50M-46 0Q0-30 46 0" stroke="#10333A" strokeWidth="3" fill="none" />
    <path d="M0 50-14 74H14Z" fill={c2} />
    </g>
  </g>
);

const City: React.FC<{ id: string }> = ({ id }) => {
  const r = random(29);
  const arches = (x0: number, n: number, gap: number, y: number, w: number, h: number) =>
    Array.from({ length: n }, (_, i) => {
      const x = x0 + i * gap;
      return <path key={`${x0}-${y}-${i}`} d={`M${x} ${y}V${y - h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y}Z`} />;
    });
  return (
    <>
      <Sky id={id} from="#FCE9BF" to="#F9BC98" />
      <g fill="#EBA48D">
        {Array.from({ length: 26 }, (_, i) => {
          const h = 60 + r() * 150;
          const x = -40 + i * 66;
          return <g key={i}><rect x={x} y={700 - h} width={58 + r() * 14} height={h + 20} />{i % 3 === 0 && <rect x={x + 14} y={700 - h - 22} width="22" height="24" />}</g>;
        })}
      </g>
      <g fill="#DB8878">
        {Array.from({ length: 18 }, (_, i) => { const h = 40 + r() * 90; return <rect key={i} x={-40 + i * 96} y={716 - h} width={70 + r() * 30} height={h + 20} />; })}
      </g>
      {/* palace */}
      <g>
        <rect x="770" y="560" width="660" height="190" fill="#D9527A" />
        <rect x="770" y="548" width="660" height="16" fill="#FFF0DC" />
        <rect x="770" y="650" width="660" height="9" fill="#FFF0DC" />
        <rect x="980" y="500" width="240" height="250" fill="#C2335B" />
        <rect x="968" y="488" width="264" height="16" fill="#FFF0DC" />
        <path d="M980 488Q1100 436 1220 488Z" fill="#D9527A" />
        <rect x="1030" y="400" width="140" height="66" fill="#D9527A" />
        <rect x="1020" y="394" width="160" height="12" fill="#FFF0DC" />
        <path d="M1028 394C1010 310 1070 282 1100 246C1130 282 1190 310 1172 394Z" fill="#C2335B" />
        <path d="M1062 394C1048 330 1080 300 1100 246C1120 300 1152 330 1138 394" fill="none" stroke="#FFF0DC" strokeOpacity=".5" strokeWidth="4" />
        <path d="M1100 250V206" stroke="#F7B733" strokeWidth="7" strokeLinecap="round" />
        <circle cx="1100" cy="220" r="9" fill="#F7B733" />
        <g fill="#5C1F38">
          {arches(792, 5, 37, 640, 23, 58)}{arches(1236, 5, 37, 640, 23, 58)}
          {arches(792, 5, 37, 738, 23, 62)}{arches(1236, 5, 37, 738, 23, 62)}
          {arches(1000, 3, 72, 610, 56, 92)}{arches(1044, 4, 30, 458, 18, 42)}
        </g>
        {[770, 1406].map(x => <g key={x}><rect x={x} y="520" width="24" height="34" fill="#C2335B" /><path d={`M${x - 3} 520Q${x + 12} 488 ${x + 27} 520Z`} fill="#F7B733" /></g>)}
        <path d="M1010 640H1190L1262 752H938Z" fill="#FFF0DC" />
        <path d="M998 660H1202M985 680H1215M972 700H1228M958 722H1242" stroke="#D9A98F" strokeWidth="5" />
      </g>
      <rect x="-40" y="746" width={W + 80} height="26" fill="#4E8B3A" />
      <g fill="#2F6B3C">{Array.from({ length: 30 }, (_, i) => { const x = -20 + i * 56; return x > 900 && x < 1290 ? null : <circle key={i} cx={x} cy={744} r={16 + r() * 16} />; })}</g>
      <rect x="-40" y="770" width={W + 80} height="280" fill="#17767D" />
      <rect x="-40" y="770" width={W + 80} height="16" fill="#10333A" opacity=".45" />
      <Ripples seed={12} y0={800} y1={980} n={34} color="#6FBDB8" />
      <Nouka x={820} y={858} s={0.62} shirt="#F7B733" />
      <Nouka x={1300} y={918} s={0.96} />
      <Nouka x={360} y={876} s={0.7} shirt="#C2335B" roof="#E9C58A" />
      <Kite x={800} y={330} s={0.85} a={18} c1="#0F5E66" c2="#F7B733" />
      <Kite x={1330} y={240} s={1.2} a={-16} c1="#D2401F" c2="#FFF6E0" />
      <Kite x={1500} y={420} s={0.7} a={12} c1="#F7B733" c2="#C2335B" />
      <Kite x={960} y={180} s={0.6} a={-10} c1="#C2335B" c2="#0F5E66" />
    </>
  );
};

/* ---------- Anywhere else: a wide river with sails ---------- */
const Sail: React.FC<{ x: number; y: number; s: number; c1: string; c2: string }> = ({ x, y, s, c1, c2 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="scene-bob">
      <path d="M0-20V-330" stroke="#4A3A2C" strokeWidth="9" />
      <path d="M-104-306Q0-338 112-306Q142-180 104-62Q0-34-94-62Q-60-190-104-306Z" fill={c1} />
      <path d="M-91-250Q0-276 124-250Q129-215 127-180Q0-206-78-180Q-80-215-91-250Z" fill={c2} />
      <path d="M-190-54Q-130-24-60-24H80Q150-24 214-70Q170 30 70 30H-54Q-160 30-190-54Z" fill="#10333A" />
      <path d="M-168-32Q-120-8-54-8H76Q136-8 188-42" fill="none" stroke="#F7B733" strokeWidth="6" />
    </g>
  </g>
);

const River: React.FC<{ id: string }> = ({ id }) => {
  const r = random(53);
  return (
    <>
      <Sky id={id} from="#CFE8EC" to="#FDEFC9" />
      <circle className="scene-sun" cx="1340" cy="360" r="84" fill="#F7B733" />
      <g fill="#fff" opacity=".85"><rect x="700" y="300" width="260" height="22" rx="11" /><rect x="780" y="278" width="150" height="26" rx="13" /><rect x="1130" y="420" width="220" height="16" rx="8" /></g>
      <g fill="#5A9C74">{Array.from({ length: 60 }, (_, i) => <circle key={i} cx={-30 + i * 28} cy={600 - r() * 18} r={16 + r() * 16} />)}</g>
      {[180, 250, 640, 1420, 1500].map((x, i) => (
        <g key={x} transform={`translate(${x} 596) scale(${0.62 + (i % 3) * 0.14})`} fill="none" stroke="#2F6B3C" strokeLinecap="round">
          <path d="M0 0Q8-90 0-170" strokeWidth="9" />
          {[-80, -46, -10, 28, 62, 98].map(a => <path key={a} d="M0-170q34-34 78-10" strokeWidth="11" transform={`rotate(${a - 10} 0 -170)`} />)}
        </g>
      ))}
      <rect x="-40" y="600" width={W + 80} height="22" fill="#8DBB55" />
      <rect x="-40" y="620" width={W + 80} height="440" fill="#2A8C92" />
      <rect x="-40" y="620" width={W + 80} height="34" fill="#17767D" />
      <Ripples seed={91} y0={660} y1={960} n={44} color="#83C9C6" />
      <Sail x={760} y={700} s={0.5} c1="#FFF6E0" c2="#F7B733" />
      <Sail x={1120} y={810} s={1.1} c1="#D2401F" c2="#F7B733" />
      <path d={land(x => 1000 - 90 * Math.exp(-(((x - 0) / 360) ** 2)) - 76 * Math.exp(-(((x - 1600) / 260) ** 2)))} fill="#4E8B3A" />
      {Array.from({ length: 40 }, (_, i) => {
        const left = i % 5 !== 0;
        const x = left ? r() * 420 : 1440 + r() * 160;
        const h = 90 + r() * 120;
        const lean = 14 + r() * 22;
        return (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={`M${x} 1010Q${x + 4} ${1000 - h * 0.6} ${x + lean} ${990 - h}`} stroke="#3F7F41" strokeWidth="4" />
            <path d="M0 14Q-15-18 5-62Q19-18 0 14Z" fill="#FFFDF5" stroke="none" transform={`translate(${x + lean} ${996 - h}) rotate(${lean * 0.9})`} />
          </g>
        );
      })}
      <Birds x={860} y={400} />
    </>
  );
};

/* ---------- Old temples, monasteries and palaces: terracotta under a late sun ---------- */
const Terrace: React.FC<{ x: number; y: number; w: number; h: number; color: string; seed: number }> = ({ x, y, w, h, color, seed }) => {
  const r = random(seed);
  const n = Math.floor(w / 34);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={color} />
      <rect x={x - 8} y={y - 10} width={w + 16} height="13" fill="#F3C08A" />
      <g fill="#8E3518" opacity=".6">
        {Array.from({ length: n }, (_, i) => <path key={i} d={r() > 0.4 ? `M${x + 9 + i * 34} ${y + h - 10}v${-h * 0.4}a8 8 0 0 1 16 0v${h * 0.4}Z` : `M${x + 17 + i * 34} ${y + h * 0.3}l9 ${h * 0.22}-9 ${h * 0.22}-9-${h * 0.22}Z`} />)}
      </g>
    </g>
  );
};
const Spire: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-34 0V-34H34V0Z" fill="#B4481F" />
    <path d="M-30-34Q-34-96 0-128Q34-96 30-34Z" fill="#CF5F2C" />
    <path d="M-16-34Q-18-90 0-128Q18-90 16-34M0-34V-128" fill="none" stroke="#8E3518" strokeWidth="4" />
    <path d="M0-126V-150" stroke="#F7B733" strokeWidth="6" strokeLinecap="round" /><circle cx="0" cy="-144" r="6" fill="#F7B733" />
    <path d="M-12 0v-16a12 12 0 0 1 24 0V0Z" fill="#6E2812" />
  </g>
);
const Heritage: React.FC<{ id: string }> = ({ id }) => {
  const r = random(41);
  const far: Curve = x => 700 - 34 * Math.sin(x / 260) - 14 * Math.sin(x / 90);
  const near: Curve = x => 812 - 16 * Math.sin(x / 310 + 1);
  return (
    <>
      <Sky id={id} from="#F9D27A" to="#FCEBC9" />
      <g className="scene-sun"><circle cx="1290" cy="420" r="120" fill="#F08A3C" /></g>
      <path d={land(far)} fill="#A9BE6C" />
      <g fill="#6F9A4C">{Array.from({ length: 34 }, (_, i) => { const x = -20 + i * 50; return <circle key={i} cx={x} cy={far(x) - 6} r={18 + r() * 22} />; })}</g>
      <path d="M560 822 700 742H1480L1610 822Z" fill="#C9B26A" />
      <Terrace x={700} y={690} w={790} h={66} color="#C4562A" seed={5} />
      <Terrace x={790} y={610} w={610} h={70} color="#CC5F2F" seed={9} />
      <Terrace x={890} y={530} w={410} h={70} color="#C4562A" seed={3} />
      <Spire x={740} y={682} s={0.62} /><Spire x={1450} y={682} s={0.62} />
      <Spire x={836} y={602} s={0.78} /><Spire x={1354} y={602} s={0.78} />
      <Spire x={940} y={522} s={0.9} /><Spire x={1250} y={522} s={0.9} />
      <Spire x={1095} y={522} s={1.85} />
      <path d="M1040 758 1060 530H1130L1150 758Z" fill="#F3C08A" />
      <path d="M1056 580H1134M1052 620H1138M1049 660H1141M1045 700H1145M1041 738H1149" stroke="#B9743C" strokeWidth="6" />
      <path d={land(near)} fill="#7FA24C" />
      <path d="M1000 1040Q1060 900 1092 800L1106 800Q1190 900 1290 1040Z" fill="#F0D9A0" />
      <g stroke="#5E8A3C" strokeWidth="5" strokeLinecap="round" fill="none">{Array.from({ length: 60 }, (_, i) => { const x = r() * 1600; const y = 850 + r() * 140; return x > 980 && x < 1300 ? null : <path key={i} d={`M${x} ${y}q4-14 0-24M${x + 8} ${y}q8-12 10-20`} />; })}</g>
      <ShadeTree x={600} y={830} s={1.5} /><ShadeTree x={1530} y={840} s={1.3} />
      <Birds x={820} y={330} />
    </>
  );
};

const SCENES: Record<SceneKey, React.FC<{ id: string }>> = {
  coast: Coast, tea: Tea, hills: Hills, mangrove: Mangrove, city: City, river: River, heritage: Heritage,
};

/** Left edge of the crop used when the picture is shown tall instead of wide. */
const TALL_X: Record<SceneKey, number> = { coast: 800, tea: 880, hills: 900, mangrove: 880, city: 790, river: 830, heritage: 790 };

interface SceneProps {
  name: SceneKey;
  tall?: boolean;
  className?: string;
  /** Which part of the picture stays visible when it is cropped. */
  align?: 'xMidYMax' | 'xMidYMid' | 'xMaxYMax' | 'xMaxYMid';
}

const Scene: React.FC<SceneProps> = ({ name, tall = false, className = '', align = 'xMidYMax' }) => {
  const id = useId();
  const Drawing = SCENES[name];
  return (
    <svg
      className={`scene ${className}`}
      viewBox={tall ? `${TALL_X[name]} 0 620 1000` : `0 0 ${W} ${H}`}
      preserveAspectRatio={`${align} slice`}
      aria-hidden="true"
      focusable="false"
    >
      <Drawing id={id} />
    </svg>
  );
};

export default React.memo(Scene);
