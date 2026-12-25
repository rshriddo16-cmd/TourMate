import { Destination, Origin } from '../types';
import { PlanAsk } from './aiPrompt';
import { DESTINATIONS, findDestination } from './destinations';
import { kmBetween } from './geo';
import { Place, sightsNear } from './places';
import { planLines } from './readPlan';

/** What someone asked for on the home page. */
export interface TripRequest {
  text: string;
  to?: Place;
  /** The name typed, when it is not a place we list. */
  toText: string;
  from: Place;
  days: number;
  people: number;
  budget?: number;
}

/** Puts together everything the AI should know, including the sights and warnings we already have. */
export const composeAsk = (r: Omit<TripRequest, 'from'>, from: Origin, change?: { plan: Destination; text: string }): PlanAsk => {
  const guide = r.to?.guide ? findDestination(r.to.guide) : undefined;
  const at = r.to?.at;
  const nearby: PlanAsk['nearby'] = [
    ...(guide?.stops.filter(s => s.kind !== 'food').map(s => [s.name, ...s.at] as [string, number, number]) ?? []),
    ...(at ? sightsNear(at, 45, 24).map(p => [p.name, ...p.at] as [string, number, number]) : []),
  ];
  const facts = at ? DESTINATIONS.filter(d => d.warning && kmBetween(d.hub, at) < 45).map(d => `${d.name}: ${d.warning!.text} (checked ${d.warning!.checked})`).join(' ') : '';
  return {
    text: r.text, place: r.to?.name ?? r.toText, at, district: r.to?.district, from: from.name, fromAt: from.at,
    days: r.days, people: r.people, budget: r.budget, nearby, facts,
    ...(change ? { plan: planLines(change.plan), change: change.text } : {}),
  };
};
