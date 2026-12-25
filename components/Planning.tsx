import React, { useEffect, useMemo, useRef, useState } from 'react';
import JourneyMap, { Pin } from './JourneyMap';
import { composeAsk, TripRequest } from '../lib/compose';
import { makePlan } from '../lib/makePlan';
import { Draft } from '../lib/readPlan';
import { sightsNear } from '../lib/places';
import { originOf } from '../lib/starter';
import { count } from '../lib/planner';
import { AI_MESSAGES, AiError } from '../services/ai';
import { Destination } from '../types';

interface PlanningProps {
  request: TripRequest;
  onDone: (plan: Destination) => void;
  onStarter: () => void;
  onBack: () => void;
}

const DOING: Record<Draft['doing'], string> = {
  thinking: 'Looking at the map', route: 'Working out the way there', days: 'Choosing your stops', prices: 'Adding up rooms and fares',
};

/** The plan takes shape on the map while the AI writes it. */
const Planning: React.FC<PlanningProps> = ({ request, onDone, onStarter, onBack }) => {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [moving, setMoving] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const control = new AbortController();
    setDraft(null);
    setProblem('');
    const from = originOf(request.from);
    makePlan(composeAsk(request, from), { place: request.to, name: request.toText, from, days: request.days }, setDraft, control.signal)
      .then(plan => done.current(plan))
      .catch(error => { if (!control.signal.aborted) setProblem(AI_MESSAGES[(error as AiError).problem] ?? AI_MESSAGES.failed); });
    // Let the thread reach the place before the camera moves in.
    const timer = setTimeout(() => setMoving(true), 3400);
    return () => { control.abort(); clearTimeout(timer); };
  }, [request, attempt]);

  const at = request.to?.at ?? draft?.hub;
  const near = useMemo(() => (request.to ? sightsNear(request.to.at, 40, 14) : []), [request.to]);
  const stops = draft?.stops ?? [];
  const pins: Pin[] = stops.length
    ? stops.map((s, i) => ({ key: s.stop.id, at: s.stop.at, kind: s.stop.kind, label: i === stops.length - 1 ? s.stop.name : undefined }))
    : moving ? near.map(p => ({ key: p.name, at: p.at })) : [];
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [stops.length]);

  const name = draft?.name || request.to?.name || request.toText;
  const doing = draft?.doing ?? 'thinking';
  return (
    <div className="planning">
      <div className="planning-map">
        <JourneyMap from={{ name: request.from.name, at: request.from.at }} to={at && { name, at }} pins={pins} close={moving && Boolean(at)} />
      </div>
      <div className="planning-card">
        <h1>{name}{(draft?.bangla || request.to?.bangla) && <span lang="bn">{draft?.bangla || request.to?.bangla}</span>}</h1>
        {problem ? (
          <div className="planning-problem" role="alert">
            <p>{problem}</p>
            <button type="button" className="btn btn-primary" onClick={() => setAttempt(attempt + 1)}>Try again</button>
            {request.to && <button type="button" className="btn btn-outline" onClick={onStarter}>Use a starter plan</button>}
            <button type="button" className="text-button" onClick={onBack}>Change the request</button>
          </div>
        ) : (
          <>
            <p className="planning-now" role="status"><i aria-hidden="true" />{DOING[doing]}{doing === 'thinking' && near.length > 0 ? `, ${near.length} sights nearby` : ''}</p>
            {draft?.blurb && <p className="planning-blurb">{draft.blurb}</p>}
            <ol ref={list}>
              {stops.map((s, i) => (
                <React.Fragment key={s.stop.id}>
                  {s.day !== stops[i - 1]?.day && <li className="planning-day">Day {s.day}</li>}
                  <li className={`stop-${s.stop.kind}`}><b aria-hidden="true" /><span>{s.time}</span>{s.stop.name}</li>
                </React.Fragment>
              ))}
            </ol>
            {!stops.length && <p className="planning-wait">{count(request.days, 'day', 'days')} for {count(request.people, 'person', 'people')}. A good plan usually takes under two minutes.</p>}
            <button type="button" className="text-button" onClick={onBack}>Stop</button>
          </>
        )}
      </div>
    </div>
  );
};

export default Planning;
