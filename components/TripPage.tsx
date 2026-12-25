import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Bookmark, Check, Pencil, Plus, RefreshCw, Share2, Sparkles, TriangleAlert, Undo2, X } from 'lucide-react';
import RouteMap, { tripSteps } from './RouteMap';
import Scene from './Scenes';
import { BudgetField, Stepper } from './Fields';
import { bdt, count, MAX_PEOPLE, nextSwap, planTrip, savings } from '../lib/planner';
import { bake, storePlan } from '../lib/plans';
import { addDay } from '../lib/starter';
import { Place, searchPlaces, sightsNear } from '../lib/places';
import { kmBetween } from '../lib/geo';
import { composeAsk } from '../lib/compose';
import { makePlan } from '../lib/makePlan';
import { shareUrl, tripText } from '../lib/share';
import { saveTrip } from '../lib/savedTrips';
import { AI_MESSAGES, AiError, AiKind, insideClaude } from '../services/ai';
import { Costs, Destination, Stop, TripSpec } from '../types';
import { MAX_DAYS } from './Hero';

interface TripPageProps {
  spec: TripSpec;
  ai: AiKind | null;
  onChange: (spec: TripSpec) => void;
  onNotice: (message: string) => void;
  onSaved: () => void;
  onBook: () => void;
  onConnect: () => void;
}

type Tab = 'plan' | 'choices' | 'cost';
const TABS: { id: Tab; label: string }[] = [
  { id: 'plan', label: 'Day by day' },
  { id: 'choices', label: 'Travel and stay' },
  { id: 'cost', label: 'Cost' },
];
const COST_ROWS: { key: keyof Costs; label: string }[] = [
  { key: 'travel', label: 'Travel' }, { key: 'stay', label: 'Stay' }, { key: 'food', label: 'Food' }, { key: 'activities', label: 'Activities' },
];
const IDEAS = ['Slower mornings', 'Make it cheaper', 'More for children', 'Add a boat ride', 'More local food'];
const DHAKA = { name: 'Dhaka', bangla: 'ঢাকা', at: [23.75, 90.41] as [number, number] };

const TripPage: React.FC<TripPageProps> = ({ spec, ai, onChange, onNotice, onSaved, onBook, onConnect }) => {
  const trip = useMemo(() => planTrip(spec)!, [spec]);
  const steps = useMemo(() => tripSteps(trip), [trip]);
  const { destination: d } = trip;
  const from = d.from ?? DHAKA;
  const [tab, setTab] = useState<Tab>('plan');
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [past, setPast] = useState<TripSpec[]>([]);
  const [wish, setWish] = useState('');
  const [work, setWork] = useState<{ control: AbortController; found: number } | null>(null);
  const [problem, setProblem] = useState('');
  const [editing, setEditing] = useState('');
  const [adding, setAdding] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => () => work?.control.abort(), [work]);

  // A shorter plan can leave the map pointing past the end.
  const current = Math.max(0, Math.min(active, steps.length - 1));
  const over = spec.budget ? trip.total - spec.budget : 0;
  const ideas = over > 0 ? savings(trip) : [];

  const change = (part: Partial<TripSpec>) => {
    setPlaying(false);
    setPast(p => [...p.slice(-19), trip.spec]);
    onChange({ ...trip.spec, ...part });
  };
  const undo = () => {
    const last = past[past.length - 1];
    setPast(past.slice(0, -1));
    setPlaying(false);
    onChange(last);
  };

  /** Edits the days themselves. A guide becomes this person's own plan the first time. */
  const edit = (how: (plan: Destination) => Destination, part: Partial<TripSpec> = {}) => {
    const plan = bake(d, trip.spec);
    const next = storePlan(how({ ...plan, source: d.source ?? 'starter', family: d.family ?? d.id, minDays: 1 }));
    change({ to: next.id, swaps: {}, go: trip.travel?.id, stay: trip.stay?.id, ...part });
  };

  const setDays = (days: number) => {
    if (days <= d.days.length) change({ days });
    else edit(plan => { let p = plan; while (p.days.length < days) p = addDay(p); return p; }, { days });
  };

  const move = (day: number, index: number, by: number) => {
    const days = bake(d, trip.spec).days.map(x => [...x]);
    const list = days[day];
    if (index + by >= 0 && index + by < list.length) {
      // Trade places but keep the clock in order.
      const [a, b] = [list[index], list[index + by]];
      list[index] = [b[0], a[1]];
      list[index + by] = [a[0], b[1]];
    } else {
      const to = days[day + by];
      const [item] = list.splice(index, 1);
      if (by > 0) to.unshift([item[0], to[0]?.[1] ?? '9:00 AM']); else to.push([item[0], to.at(-1)?.[1] ?? '8:00 PM']);
    }
    edit(plan => ({ ...plan, days }));
  };

  const saveStop = (id: string, stop: Partial<Stop>, time: string) => {
    setEditing('');
    // Edited stops get their own copy, because a guide's stop belongs to everyone.
    const copy = `${id.replace(/e\d+$/, '')}e${d.stops.length}`;
    edit(plan => ({
      ...plan,
      stops: [...plan.stops.filter(s => s.id !== id || plan.days.flat().filter(([x]) => x === id).length > 1), { ...plan.stops.find(s => s.id === id)!, ...stop, id: copy }],
      days: plan.days.map(day => day.map(([x, t]) => (x === id ? [copy, time] : [x, t]) as [string, string])),
    }));
  };

  const addStop = (day: number, stop: Omit<Stop, 'id'>) => {
    setAdding(0);
    const id = `n${Date.now().toString(36)}`;
    edit(plan => ({ ...plan, stops: [...plan.stops, { ...stop, id }], days: plan.days.map((x, i) => (i === day - 1 ? [...x, [id, x.length ? x[x.length - 1][1] : '10:00 AM'] as [string, string]] : x)) }));
    onNotice(`${stop.name} added to day ${day}.`);
  };

  const askFor = async (words: string) => {
    if (!words.trim() || work) return;
    const control = new AbortController();
    setProblem('');
    setPlaying(false);
    setWork({ control, found: 0 });
    try {
      const place: Place = { name: d.name, bangla: d.bangla, at: d.hub, kind: 'town', stop: 'nature', district: d.district ?? '', weight: 5 };
      const ask = composeAsk({ text: words, to: place, toText: d.name, days: trip.spec.days, people: trip.spec.people, budget: trip.spec.budget }, from, { plan: { ...bake(d, trip.spec), days: bake(d, trip.spec).days.slice(0, trip.spec.days) }, text: words });
      const longer = words.match(/(\d+)\s*(?:days|দিন|din)/i);
      const days = longer ? Math.min(MAX_DAYS, Math.max(1, Number(longer[1]))) : trip.spec.days;
      const plan = await makePlan({ ...ask, days }, { place, name: d.name, from, days, family: d.family ?? d.id }, x => setWork(w => w && { ...w, found: x.stops.length }), control.signal);
      const next = storePlan(plan);
      setWish('');
      setActive(0);
      change({ to: next.id, days, swaps: {}, go: undefined, stay: undefined });
      onNotice('Plan changed. Press Undo to go back.');
    } catch (error) {
      setProblem(AI_MESSAGES[(error as AiError).problem] ?? AI_MESSAGES.failed);
    } finally {
      setWork(null);
    }
  };

  const show = useCallback((slot: string) => {
    setPlaying(false);
    setActive(Math.max(0, steps.findIndex(s => s.slot === slot)));
  }, [steps]);

  // While the trip plays, keep the current stop in view inside its own list.
  const activeSlot = steps[current]?.slot;
  useEffect(() => {
    const box = list.current;
    if (!playing || tab !== 'plan' || !box || box.scrollHeight <= box.clientHeight + 4) return;
    const item = activeSlot ? box.querySelector<HTMLElement>(`[data-slot="${activeSlot}"]`) : null;
    box.scrollTo({ top: item ? item.offsetTop - box.clientHeight / 3 : 0, behavior: 'smooth' });
  }, [activeSlot, playing, tab]);

  const swap = (slot: string) => {
    const next = nextSwap(trip, slot);
    if (next === null) return;
    const swaps = { ...trip.spec.swaps };
    if (next === slot) delete swaps[slot];
    else swaps[slot] = next;
    change({ swaps });
  };

  const share = async () => {
    const text = tripText(trip);
    try {
      const url = insideClaude ? '' : await shareUrl(trip);
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches && !insideClaude) await navigator.share({ title: `Trip to ${d.name}`, text, url });
      else {
        await navigator.clipboard.writeText(url ? `${text}\n\n${url}` : text);
        onNotice('Copied. Paste it in your group chat.');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') onNotice('Your browser blocked copying.');
    }
  };
  const save = () => {
    if (saveTrip(trip.spec)) { onSaved(); onNotice('Saved in My trips.'); } else onNotice('This browser doesn’t allow saving. Use Share to keep the trip.');
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    const next = TABS[(TABS.findIndex(t => t.id === tab) + by + TABS.length) % TABS.length].id;
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const travelTotal = (id: string) => planTrip({ ...trip.spec, go: id, stay: trip.stay?.id })!.total;
  const stayTotal = (id: string) => planTrip({ ...trip.spec, stay: id, go: trip.travel?.id })!.total;
  const difference = (total: number) => {
    const diff = total - trip.total;
    return diff === 0 ? 'In your plan' : `${bdt(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`;
  };
  const longWay = kmBetween(from.at, d.hub) > 130;

  return (
    <div className="trip">
      <div className="trip-panel">
        <div className="trip-banner">
          <Scene name={d.scene} align="xMidYMid" />
          <div>
            <h1>{d.name}</h1>
            <p><span lang="bn">{d.bangla}</span>{d.district && d.district !== d.name ? `${d.district} district` : ''}</p>
          </div>
          <div className="trip-tools">
            {past.length > 0 && <button type="button" onClick={undo}><Undo2 aria-hidden="true" />Undo</button>}
            <button type="button" onClick={save}><Bookmark aria-hidden="true" />Save</button>
            <button type="button" onClick={share}><Share2 aria-hidden="true" />Share</button>
          </div>
        </div>
        <div className="trip-head">
          <div className="trip-fields">
            <Stepper label="Days" value={trip.spec.days} min={d.minDays} max={MAX_DAYS} onChange={setDays} />
            <Stepper label="People" value={trip.spec.people} min={1} max={MAX_PEOPLE} onChange={people => change({ people })} />
            <BudgetField id="trip-budget" label="Group budget" value={trip.spec.budget} onChange={budget => { if (budget !== trip.spec.budget) change({ budget, stay: undefined, go: undefined }); }} />
          </div>
          {over > 0 && (
            <div className="over">
              <p><strong>{bdt(over)} over your budget.</strong> {ideas.length ? 'You could:' : 'This is the lowest price we can plan for this trip.'}</p>
              {ideas.map(idea => (
                <button key={idea.label} type="button" onClick={() => change(idea.change)}>{idea.label}, {bdt(idea.total)}</button>
              ))}
            </div>
          )}
        </div>

        <div className="tabs" role="tablist" aria-label="Trip details" onKeyDown={onTabKey}>
          {TABS.map(t => (
            <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="trip-tab" tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>

        <div className="trip-body" id="trip-tab" role="tabpanel" aria-labelledby={`tab-${tab}`} ref={list} tabIndex={0}>
          {tab === 'plan' && (
            <>
              {ai ? (
                <form className={`wish ${work ? 'is-working' : ''}`} onSubmit={e => { e.preventDefault(); askFor(wish); }}>
                  <label htmlFor="wish">What should AI change?</label>
                  <div>
                    <input id="wish" type="text" autoComplete="off" maxLength={300} value={wish} disabled={Boolean(work)} onChange={e => setWish(e.target.value)} placeholder="Add a boat ride on day 2" />
                    {work ? <button type="button" onClick={() => work.control.abort()}>Stop</button> : <button type="submit" disabled={!wish.trim()}><Sparkles aria-hidden="true" />Change it</button>}
                  </div>
                  {work ? <p role="status">{work.found ? `${count(work.found, 'stop', 'stops')} written so far` : 'Thinking about your change'}</p>
                    : problem ? <p role="alert">{problem}</p>
                    : <ul>{IDEAS.map(idea => <li key={idea}><button type="button" onClick={() => askFor(idea)}>{idea}</button></li>)}</ul>}
                </form>
              ) : d.source === 'starter' && (
                <p className="starter-note">This is a starter plan from places on the map. <button type="button" className="text-button" onClick={onConnect}>Connect AI</button> to plan and change trips by asking.</p>
              )}
              {d.warning && (
                <div className="warning">
                  <TriangleAlert aria-hidden="true" />
                  <p>{d.warning.text} <span>{d.warning.checked ? `Checked ${d.warning.checked}.` : 'Check this locally before you go.'}</span></p>
                </div>
              )}
              {trip.travel && d.route.length > 0 && (
                <button type="button" className={`way ${steps[current]?.chapter === 0 ? 'is-active' : ''}`} onClick={() => { setActive(0); setPlaying(false); }}>
                  <strong>Leave {from.name}{trip.travel.mode === 'plane' || !longWay ? ' early on day 1' : ' the night before'}</strong>
                  <span>{trip.travel.name}, {trip.travel.hours}</span>
                </button>
              )}
              {trip.days.map((day, di) => (
                <section key={day.day} className="day">
                  <div className="day-head"><h2>Day {day.day}</h2><p>{day.cost ? bdt(day.cost) : 'No extra cost'}</p></div>
                  <ol className="stops">
                    {day.stops.map((s, i) => {
                      const on = activeSlot === s.slot;
                      const first = di === 0 && i === 0;
                      const last = di === trip.days.length - 1 && i === day.stops.length - 1;
                      return (
                        <li key={s.slot} data-slot={s.slot} className={`stop stop-${s.stop.kind} ${on ? 'is-active' : ''}`}>
                          <button type="button" className="stop-main" onClick={() => show(s.slot)} aria-current={on ? 'true' : undefined}>
                            <span className="stop-number">{i + 1}</span>
                            <span className="stop-copy">
                              <span className="stop-time">{s.time}{s.cost > 0 && <em>{bdt(s.cost)}</em>}</span>
                              <strong key={s.stop.id}>{s.stop.name}</strong>
                              <span className="stop-note">{s.stop.note}</span>
                            </span>
                          </button>
                          {on && !playing && editing !== s.slot && (
                            <div className="stop-actions">
                              {nextSwap(trip, s.slot) !== null && <button type="button" onClick={() => swap(s.slot)}><RefreshCw aria-hidden="true" />Swap</button>}
                              <button type="button" onClick={() => setEditing(s.slot)}><Pencil aria-hidden="true" />Edit</button>
                              <button type="button" disabled={first} onClick={() => move(di, i, -1)}><ArrowUp aria-hidden="true" />Earlier</button>
                              <button type="button" disabled={last} onClick={() => move(di, i, 1)}><ArrowDown aria-hidden="true" />Later</button>
                              <button type="button" onClick={() => change({ swaps: { ...trip.spec.swaps, [s.slot]: '' } })}><X aria-hidden="true" />Remove</button>
                            </div>
                          )}
                          {editing === s.slot && <StopForm stop={s.stop} time={s.time} onCancel={() => setEditing('')} onSave={(stop, time) => saveStop(s.stop.id, stop, time)} />}
                        </li>
                      );
                    })}
                  </ol>
                  {adding === day.day
                    ? <AddStop trip={d} used={trip.days.flatMap(x => x.stops.map(s => s.stop.name))} onAdd={stop => addStop(day.day, stop)} onCancel={() => setAdding(0)} />
                    : <button type="button" className="add-stop" onClick={() => { setAdding(day.day); setPlaying(false); }}><Plus aria-hidden="true" />Add a stop</button>}
                </section>
              ))}
              <section className="tips">
                <h2>Before you go</h2>
                <ul>{d.tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
              </section>
            </>
          )}

          {tab === 'choices' && (
            <>
              {d.travel.length > 0 && (
                <section className="choice-group">
                  <h2>From {from.name} and back</h2>
                  {d.travel.map(o => (
                    <button key={o.id} type="button" className="choice" aria-pressed={trip.travel?.id === o.id} onClick={() => { change({ go: o.id, stay: trip.stay?.id }); setActive(0); }}>
                      <i><Check aria-hidden="true" /></i>
                      <span><strong>{o.name}</strong>{o.hours}, {bdt(o.fare)} each way</span>
                      <em>{difference(travelTotal(o.id))}</em>
                    </button>
                  ))}
                </section>
              )}
              <section className="choice-group">
                <h2>{trip.stay?.package ? 'Your boat' : 'Where you sleep'}</h2>
                {trip.stay ? d.stays.map(o => (
                  <button key={o.id} type="button" className="choice" aria-pressed={trip.stay?.id === o.id} onClick={() => change({ stay: o.id, go: trip.travel?.id })}>
                    <i><Check aria-hidden="true" /></i>
                    <span><strong>{o.name}</strong>{o.note}. {o.package ? `${bdt(o.package)} each` : `${bdt(o.room ?? 0)} a room, sleeps ${o.sleeps}`}</span>
                    <em>{difference(stayTotal(o.id))}</em>
                  </button>
                )) : <p>This is a one-day trip, so you don’t need a room.</p>}
              </section>
            </>
          )}

          {tab === 'cost' && (
            <section className="cost">
              <p className="cost-each"><span>Each person pays about</span><strong key={trip.perPerson}>{bdt(trip.perPerson)}</strong></p>
              <div className="cost-bar" aria-hidden="true">
                {COST_ROWS.map(r => <span key={r.key} className={`tone-${r.key}`} style={{ flexGrow: trip.costs[r.key] }} />)}
              </div>
              <dl>
                {COST_ROWS.map(r => (
                  <div key={r.key}>
                    <dt><i className={`tone-${r.key}`} />{r.label}</dt>
                    <dd>{trip.costs[r.key] ? bdt(trip.costs[r.key]) : trip.stay?.package ? 'In the package' : bdt(0)}</dd>
                  </div>
                ))}
                <div className="cost-total"><dt>Whole group</dt><dd>{bdt(trip.total)}</dd></div>
              </dl>
              <ul className="cost-notes">
                {trip.rooms > 0 && <li>{count(trip.rooms, 'room', 'rooms')} for {count(trip.nights, 'night', 'nights')}</li>}
                {d.transfer && <li>{d.transfer.name} is included in travel</li>}
                {d.around.perDay > 0 && <li>{d.around.name}: about {bdt(d.around.perDay)} a day for up to {d.around.seats} people</li>}
                <li>Keep about {bdt(trip.total * 0.05)} spare for surprises</li>
              </ul>
              <p className="small">These are estimates. Fares and room rates change, most of all in December and at Eid.</p>
            </section>
          )}
        </div>

        <div className="trip-foot">
          <p><strong key={trip.total}>{bdt(trip.total)}</strong><span>{bdt(trip.perPerson)} each</span></p>
          <button type="button" className="btn btn-primary" onClick={onBook} disabled={Boolean(work)}>Book this trip</button>
        </div>
      </div>

      <div className={`trip-map ${work ? 'is-working' : ''}`}>
        <RouteMap trip={trip} steps={steps} active={current} playing={playing} onActive={setActive} onPlaying={setPlaying} />
      </div>
    </div>
  );
};

const toClock = (time: string) => { const m = time.match(/(\d+):(\d+) ([AP])M/); return m ? `${String((Number(m[1]) % 12) + (m[3] === 'P' ? 12 : 0)).padStart(2, '0')}:${m[2]}` : '10:00'; };
const fromClock = (clock: string) => { const [h, m] = clock.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

const StopForm: React.FC<{ stop: Stop; time: string; onSave: (stop: Partial<Stop>, time: string) => void; onCancel: () => void }> = ({ stop, time, onSave, onCancel }) => {
  const [name, setName] = useState(stop.name);
  const [clock, setClock] = useState(toClock(time));
  const [each, setEach] = useState(String(stop.each ?? 0));
  return (
    <form className="stop-form" onSubmit={e => { e.preventDefault(); onSave({ name: name.trim() || stop.name, each: Number(each.replace(/\D/g, '')) || undefined }, clock ? fromClock(clock) : time); }}>
      <label>Name<input type="text" value={name} maxLength={70} onChange={e => setName(e.target.value)} /></label>
      <label>Time<input type="time" value={clock} onChange={e => setClock(e.target.value)} /></label>
      <label>BDT each<input inputMode="numeric" value={each} onChange={e => setEach(e.target.value)} /></label>
      <div><button type="submit" className="btn btn-primary btn-small">Save stop</button><button type="button" className="text-button" onClick={onCancel}>Cancel</button></div>
    </form>
  );
};

/** Suggests real sights nearby, or takes any name. */
const AddStop: React.FC<{ trip: Destination; used: string[]; onAdd: (stop: Omit<Stop, 'id'>) => void; onCancel: () => void }> = ({ trip, used, onAdd, onCancel }) => {
  const [text, setText] = useState('');
  const spare = trip.stops.filter(s => !used.includes(s.name));
  const near = sightsNear(trip.hub, 50, 30).filter(p => !p.guide && !used.includes(p.name) && !spare.some(s => s.name === p.name));
  const found: Omit<Stop, 'id'>[] = text.trim().length > 1
    ? searchPlaces(text, 20).filter(p => kmBetween(p.at, trip.hub) < 120).slice(0, 5).map(p => ({ name: p.name, note: `In ${p.district}`, at: p.at, kind: p.stop }))
    : [...spare.slice(0, 3), ...near.slice(0, 4).map(p => ({ name: p.name, note: `${Math.round(kmBetween(p.at, trip.hub))} km from ${trip.name}`, at: p.at, kind: p.stop }))];
  return (
    <div className="add-panel">
      <label htmlFor="add-stop">Search, or type your own</label>
      <input id="add-stop" type="text" autoFocus autoComplete="off" maxLength={70} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') onCancel(); }} />
      <ul>
        {found.map(s => <li key={s.name}><button type="button" onClick={() => onAdd({ name: s.name, note: s.note, at: s.at, kind: s.kind, each: s.each, shared: s.shared })}><Plus aria-hidden="true" /><span><strong>{s.name}</strong>{s.note}</span></button></li>)}
        {text.trim().length > 1 && <li><button type="button" onClick={() => onAdd({ name: text.trim(), note: 'Your own stop. Its spot on the map is approximate.', at: [trip.hub[0] + 0.008, trip.hub[1] - 0.007], kind: 'nature' })}><Plus aria-hidden="true" /><span><strong>Add “{text.trim()}”</strong>Your own stop</span></button></li>}
      </ul>
      <button type="button" className="text-button" onClick={onCancel}>Cancel</button>
    </div>
  );
};

export default TripPage;
