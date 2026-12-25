import { TripSpec } from '../types';

export const toQuery = (s: TripSpec) => {
  const q = new URLSearchParams({ to: s.to, days: String(s.days), people: String(s.people) });
  if (s.budget) q.set('budget', String(s.budget));
  if (s.stay) q.set('stay', s.stay);
  if (s.go) q.set('go', s.go);
  const swaps = Object.entries(s.swaps);
  if (swaps.length) q.set('swap', swaps.map(([a, b]) => `${a}.${b}`).join('~'));
  return q.toString();
};

export const fromQuery = (query: string): TripSpec => {
  const q = new URLSearchParams(query);
  const swaps = (q.get('swap') ?? '').split('~').filter(Boolean).map(pair => {
    const [a, b = ''] = pair.split('.');
    return [a, b];
  });
  return {
    to: q.get('to') ?? '',
    days: Number(q.get('days')) || 3,
    people: Number(q.get('people')) || 2,
    budget: Number(q.get('budget')) || undefined,
    stay: q.get('stay') ?? undefined,
    go: q.get('go') ?? undefined,
    swaps: Object.fromEntries(swaps),
  };
};
