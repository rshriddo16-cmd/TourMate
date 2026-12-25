import React from 'react';
import { VehicleKind } from '../types';

/** Small side-on vehicles, about 60 wide, centred on 0,0 and facing right. */
const DRAWINGS: Record<VehicleKind, React.ReactNode> = {
  bus: (
    <>
      <path d="M-30-14q0-6 6-6H20q8 0 9 8l2 12v8H-30Z" fill="#D2401F" />
      <path d="M-25-14H-13v9H-25ZM-10-14H2v9H-10ZM5-14H17v9H5ZM20-14q5 0 6 5l1 4h-7Z" fill="#E6F4F2" />
      <path d="M-30 0H31" stroke="#F7B733" strokeWidth="3" />
    </>
  ),
  train: (
    <>
      <path d="M-34-16H8q20 2 26 20v4H-34Z" fill="#0F5E66" />
      <path d="M-29-11H-18v9H-29ZM-14-11H-3v9H-14ZM1-11h7q9 2 13 9H1Z" fill="#E6F4F2" />
      <path d="M-34 3H33" stroke="#F7B733" strokeWidth="3" />
    </>
  ),
  plane: (
    <>
      <path d="M-32-15l8 0 8 9H12q18 0 20 8-2 6-18 6H-22q-6 0-7-6Z" fill="#fff" stroke="#10333A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M4 2-16 18h9L18 2Z" fill="#D2401F" />
      <path d="M-32-15l8 0 8 9h-12Z" fill="#D2401F" />
      <path d="M-10-1H14" stroke="#0F5E66" strokeWidth="3" strokeDasharray="3 4" />
    </>
  ),
  jeep: (
    <>
      <path d="M-26-20H8l3 3-37 1ZM-24-17v14M-8-17v14M8-17l4 14" stroke="#10333A" strokeWidth="2.5" fill="#F7B733" />
      <path d="M-29-5H12l3-1 13 4q3 1 3 5v5H-29Z" fill="#4E8B3A" />
      <circle cx="-16" cy="-10" r="4" fill="#5B3526" /><circle cx="0" cy="-10" r="4" fill="#5B3526" />
    </>
  ),
  cng: (
    <>
      <path d="M-22-6q0-14 12-14H4q8 0 14 16l3 12H-22Z" fill="#4E8B3A" />
      <path d="M-15-6q0-8 6-8h2v9h-8ZM-2-14h5q5 0 9 9H-2Z" fill="#E6F4F2" />
    </>
  ),
  rickshaw: (
    <>
      <path d="M-26-2q-4-20 14-21l4 5q-9 3-8 16Z" fill="#C2335B" />
      <path d="M-26-2H-6l4 6H-22Z" fill="#F7B733" />
      <path d="M-6 3 16 6M8-6l8 12M4-7h9" stroke="#10333A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="6" cy="-17" r="4" fill="#5B3526" /><path d="M3-13h6l3 9H0Z" fill="#0F5E66" />
    </>
  ),
  boat: (
    <>
      <path d="M-14-3a13 13 0 0 1 26 0Z" fill="#D9A24E" />
      <path d="M-34-10Q-22-3-12-3H14q12 0 22-10-6 21-24 21H-14Q-30 8-34-10Z" fill="#10333A" />
      <path d="M-30-3Q-20 2-10 2H14q10 0 18-6" fill="none" stroke="#F7B733" strokeWidth="2.5" />
    </>
  ),
};

const WHEELS: Partial<Record<VehicleKind, number[]>> = {
  bus: [-18, 18], train: [-24, -10, 6, 20], jeep: [-17, 18], cng: [-13, 14], rickshaw: [-15, 18],
};

const Vehicle: React.FC<{ kind: VehicleKind }> = ({ kind }) => (
  <g>
    {DRAWINGS[kind]}
    {WHEELS[kind]?.map(x => (
      <g key={x}><circle cx={x} cy="9" r="6" fill="#10333A" /><circle cx={x} cy="9" r="2.2" fill="#E6F4F2" /></g>
    ))}
  </g>
);

export default React.memo(Vehicle);
