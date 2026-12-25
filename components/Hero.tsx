import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Sparkles } from 'lucide-react';
import JourneyMap from './JourneyMap';
import PlaceField from './PlaceField';
import Showcase from './Showcase';
import { BudgetField, Stepper } from './Fields';
import { bdt, count, MAX_PEOPLE } from '../lib/planner';
import { parseRequest } from '../lib/parseRequest';
import { DHAKA_PLACE, Place, PLACES } from '../lib/places';
import { originOf } from '../lib/starter';
import { TripRequest } from '../lib/compose';
import { District } from '../lib/geo';
import { AiKind } from '../services/ai';

export const MAX_DAYS = 10;

interface HeroProps {
  ai: AiKind | null;
  onPlan: (request: TripRequest) => void;
  onConnect: () => void;
}

const guide = (id: string) => PLACES.find(p => p.guide === id)!;
const FIRST: TripRequest = { text: '', to: guide('sreemangal'), toText: '', from: DHAKA_PLACE, days: 3, people: 4, budget: 30000 };

const sentence = (r: TripRequest) =>
  `${count(r.days, 'day', 'days')} in ${r.to?.name || r.toText || '…'}${r.from === DHAKA_PLACE ? '' : ` from ${r.from.name}`}, ${count(r.people, 'person', 'people')}${r.budget ? `, ${bdt(r.budget)}` : ''}`;

const DRAFT = 'tourmate.request';
const lastText = () => { try { return sessionStorage.getItem(DRAFT) ?? ''; } catch { return ''; } };

const Hero: React.FC<HeroProps> = ({ ai, onPlan, onConnect }) => {
  const read = (value: string, now: TripRequest): TripRequest => {
    const p = parseRequest(value);
    return {
      text: value, to: p.to, toText: p.unknown ?? '', from: p.from ?? DHAKA_PLACE,
      days: Math.min(MAX_DAYS, p.days ?? now.days), people: Math.min(MAX_PEOPLE, p.people ?? now.people), budget: p.budget ?? now.budget,
    };
  };
  const [request, setRequest] = useState<TripRequest>(() => { const old = lastText(); return old ? read(old, FIRST) : { ...FIRST, text: sentence(FIRST) }; });
  const [problem, setProblem] = useState('');
  useEffect(() => { try { sessionStorage.setItem(DRAFT, request.text); } catch { /* Not needed to plan. */ } }, [request.text]);

  /** Typing fills in the fields. */
  const type = (value: string) => { setProblem(''); setRequest(read(value, request)); };
  /** Changing a field rewrites the sentence, so the two never disagree. */
  const change = (part: Partial<TripRequest>) => {
    setProblem('');
    setRequest(now => { const next = { ...now, ...part }; return { ...next, text: sentence(next) }; });
  };
  const pickDistrict = useCallback((d: District) => {
    const place = PLACES.find(p => p.kind === 'district' && p.name === d.name) ?? PLACES.find(p => p.name === d.name);
    if (place) change({ to: place, toText: '' });
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (request.to || (request.toText && ai)) onPlan(request);
    else setProblem(request.toText ? `“${request.toText}” isn’t in our list. Choose the nearest town, or connect AI to find it.` : 'Tell us where you want to go.');
  };
  const from = originOf(request.from);

  return (
    <>
      <section className="hero">
        <div className="hero-map">
          <JourneyMap from={from} to={request.to && { name: request.to.name, at: request.to.at }} onPick={pickDistrict} />
        </div>
        <div className="wrap hero-copy">
          <h1>Just choose a destination. We do the rest.</h1>
          <form className="ask" onSubmit={submit}>
            <label htmlFor="hero-request">Tell us about your trip, in English or বাংলা</label>
            <textarea id="hero-request" className="ask-input" rows={2} autoComplete="off" value={request.text} onChange={e => type(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} placeholder="৪ জন, ৩ দিন, বিরিশিরি, ২০ হাজার টাকা" />
            <div className="ask-places">
              <PlaceField id="hero-from" label="From" value={request.from} onChange={p => change({ from: p })} />
              <button type="button" className="ask-turn" aria-label="Swap start and destination" disabled={!request.to} onClick={() => change({ from: request.to!, to: request.from })}><ArrowLeftRight /></button>
              <PlaceField id="hero-to" label="To" value={request.to} text={request.toText} onChange={p => change({ to: p, toText: '' })} onText={toText => change({ to: undefined, toText })} />
            </div>
            <div className="ask-fields">
              <Stepper label="Days" value={request.days} min={1} max={MAX_DAYS} onChange={days => change({ days })} />
              <Stepper label="People" value={request.people} min={1} max={MAX_PEOPLE} onChange={people => change({ people })} />
              <BudgetField id="hero-budget" label="Group budget" value={request.budget} onChange={budget => { if (budget !== request.budget) change({ budget }); }} />
            </div>
            <button type="submit" className="btn btn-primary ask-go">{ai && <Sparkles aria-hidden="true" />}{ai ? 'Plan it with AI' : 'Plan my trip'}</button>
            <p className="ask-note" role="status">
              {problem ? <strong>{problem}</strong>
                : ai ? 'AI picks the route, stops, rooms and prices. You can change all of it.'
                : <>You’ll get a starter plan from real places on the map. <button type="button" className="text-button" onClick={onConnect}>Connect AI</button> for a full one.</>}
            </p>
          </form>
        </div>
        <p className="hero-hint">Tap any district to go there</p>
      </section>
      <Showcase onChoose={id => { change({ to: guide(id), toText: '', from: DHAKA_PLACE }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </>
  );
};

export default Hero;
