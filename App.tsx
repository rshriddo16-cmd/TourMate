import React, { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Header from './components/Header';
import Hero from './components/Hero';
import Planning from './components/Planning';
import TripPage from './components/TripPage';
import BookPage from './components/BookPage';
import MyTrips from './components/MyTrips';
import ConnectAi from './components/ConnectAi';
import Logo from './components/Logo';
import { planTrip } from './lib/planner';
import { storePlan } from './lib/plans';
import { fromQuery, toQuery } from './lib/tripLink';
import { loadTrips } from './lib/savedTrips';
import { openShared } from './lib/share';
import { DHAKA_PLACE } from './lib/places';
import { originOf, starterPlan } from './lib/starter';
import { TripRequest } from './lib/compose';
import { AiKind, findAi } from './services/ai';
import { Destination, TripSpec, ViewState } from './types';

interface Route { view: ViewState; spec: TripSpec | null }

const pathNow = () => window.location.hash.replace(/^#\/?/, '');

// The address bar holds the trip, so refresh and Back work.
const readRoute = (): Route => {
  const [path, query = ''] = pathNow().split('?');
  if (path === 'trip' || path === 'book') {
    const trip = planTrip(fromQuery(query));
    if (trip) return { view: path, spec: trip.spec };
  }
  return { view: path === 'trips' ? 'trips' : 'landing', spec: null };
};

const App: React.FC = () => {
  const [route, setRoute] = useState<Route>(readRoute);
  const [job, setJob] = useState<TripRequest | null>(null);
  const [ai, setAi] = useState<AiKind | null>(null);
  const [savedCount, setSavedCount] = useState(() => loadTrips().length);
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef<number | undefined>(undefined);
  const main = useRef<HTMLElement>(null);
  const connect = useRef<HTMLDialogElement>(null);
  const jobNow = useRef<TripRequest | null>(null);
  jobNow.current = job;

  useEffect(() => { findAi().then(setAi); }, []);

  const showNotice = useCallback((message: string) => {
    window.clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = window.setTimeout(() => setNotice(''), 4500);
  }, []);

  useEffect(() => {
    const show = (next: Route) => {
      const apply = () => {
        flushSync(() => { setRoute(next); setSavedCount(loadTrips().length); });
        window.scrollTo({ top: 0, behavior: 'instant' });
        main.current?.focus({ preventScroll: true });
      };
      if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply);
      else apply();
    };
    const onChange = async () => {
      const [path, query = ''] = pathNow().split('?');
      if (path === 'shared') {
        const spec = await openShared(query);
        if (spec) window.location.replace(`#/trip?${toQuery(spec)}`);
        else { showNotice('That link is broken or incomplete. Ask for it again.'); window.location.replace('#/'); }
      } else if (path === 'planning' && jobNow.current) show({ view: 'planning', spec: null });
      else show(readRoute());
    };
    if (pathNow().startsWith('shared')) onChange();
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, [showNotice]);

  const go = useCallback((view: ViewState) => { window.location.hash = view === 'trips' ? '/trips' : '/'; }, []);
  const openTrip = useCallback((spec: TripSpec) => { window.location.hash = `/trip?${toQuery(spec)}`; }, []);
  const changeTrip = useCallback((spec: TripSpec) => {
    window.history.replaceState(null, '', `#/trip?${toQuery(spec)}`);
    setRoute({ view: 'trip', spec });
  }, []);

  const specFor = (r: TripRequest, to: string): TripSpec => ({ to, days: r.days, people: r.people, budget: r.budget, swaps: {} });
  /** Plans without AI: a hand-written guide when there is one, or a starter plan from the map. */
  const planWithoutAi = useCallback((r: TripRequest) => {
    if (!r.to) return;
    const guide = r.to.guide && r.from === DHAKA_PLACE ? planTrip(specFor(r, r.to.guide)) : null;
    if (guide && guide.spec.days === r.days) openTrip(guide.spec);
    else openTrip(specFor(r, storePlan(starterPlan(r.to, originOf(r.from), r.days)).id));
  }, [openTrip]);

  const plan = useCallback(async (r: TripRequest) => {
    if (await findAi()) {
      jobNow.current = r;
      setJob(r);
      window.location.hash = '/planning';
    } else planWithoutAi(r);
  }, [planWithoutAi]);

  const planned = useCallback((plan: Destination) => {
    const r = jobNow.current;
    // Replace the planning step, so Back returns to the home page.
    if (r) window.location.replace(`#/trip?${toQuery(specFor(r, storePlan(plan).id))}`);
  }, []);

  const { view, spec } = route;
  return (
    <div className={`app app-${view}`}>
      <Header view={view} savedCount={savedCount} onNavigate={go} onConnect={ai === 'claude' || ai === 'server' ? undefined : () => connect.current?.showModal()} connected={ai === 'gemini'} />
      <main ref={main} tabIndex={-1}>
        {view === 'trip' && spec ? (
          <TripPage
            spec={spec} ai={ai} onChange={changeTrip} onNotice={showNotice}
            onSaved={() => setSavedCount(loadTrips().length)}
            onBook={() => { window.location.hash = `/book?${toQuery(planTrip(spec)!.spec)}`; }}
            onConnect={() => connect.current?.showModal()}
          />
        ) : view === 'book' && spec ? (
          <BookPage spec={spec} onBack={() => openTrip(spec)} onBooked={() => setSavedCount(loadTrips().length)} onOpenTrips={() => go('trips')} />
        ) : view === 'planning' && job ? (
          <Planning request={job} onDone={planned} onStarter={() => planWithoutAi(job)} onBack={() => go('landing')} />
        ) : view === 'trips' ? (
          <MyTrips onOpen={openTrip} onPlan={() => go('landing')} onCount={setSavedCount} />
        ) : (
          <Hero ai={ai} onPlan={plan} onConnect={() => connect.current?.showModal()} />
        )}
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <div>
            <Logo />
            <p>Your travel partner, tailored for how Bangladesh actually travels.</p>
          </div>
          <div>
            <p>Prices are estimates in BDT, and booking is a demo. Check fares, rooms and road conditions before you pay anyone.</p>
            <p className="credits">Place data from <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a>, Wikipedia and <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. District map from <a href="https://www.geoboundaries.org" target="_blank" rel="noreferrer">geoBoundaries</a>, CC BY 3.0 IGO, simplified.</p>
          </div>
        </div>
      </footer>

      <ConnectAi ref={connect} onChange={message => { findAi().then(setAi); showNotice(message); }} />
      <div className={`notice ${notice ? 'is-shown' : ''}`} role="status">{notice}</div>
    </div>
  );
};

export default App;
