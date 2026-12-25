import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import TicketCard from './TicketCard';
import Vehicle from './Vehicle';
import { BedDouble } from 'lucide-react';
import { addDays, allSeats, bestSeats, BookItem, bookItems, Booking, isoDate, reserve, showDate, takenSeats } from '../lib/booking';
import { bdt, count, planTrip } from '../lib/planner';
import { saveTrip } from '../lib/savedTrips';
import { TripSpec } from '../types';

interface BookPageProps {
  spec: TripSpec;
  onBack: () => void;
  onBooked: () => void;
  onOpenTrips: () => void;
}

const PAY = ['bKash', 'Nagad', 'Card', 'Pay on arrival'];

const Seats: React.FC<{ item: BookItem; people: number; onChange: (seats: string[]) => void }> = ({ item, people, onChange }) => {
  const taken = useMemo(() => takenSeats(item), [item.title, item.date, item.time]);
  const mine = item.seats ?? [];
  const [left, right] = item.layout!;
  const pick = (seat: string) => onChange(mine.includes(seat) ? mine.filter(s => s !== seat) : [...mine.slice(mine.length >= people ? 1 : 0), seat]);
  return (
    <div className="seats">
      <div className={`coach coach-${item.mode}`} role="group" aria-label={`Seats, ${item.title}`} style={{ gridTemplateRows: `repeat(${right}, 1fr) .5fr repeat(${left}, 1fr)` }}>
        <span className="coach-front" aria-hidden="true">{item.mode === 'bus' ? <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /><path d="M12 14.5V21M9.6 11 3.6 9M14.4 11l6-2" /></svg> : null}</span>
        {allSeats(item).map(seat => {
          const row = seat.charCodeAt(0) - 65;
          const c = Number(seat[1]);
          const line = c <= left ? right + 1 + (left - c + 1) : right - (c - left) + 1;
          return (
            <button key={seat} type="button" disabled={taken.has(seat)} aria-pressed={mine.includes(seat)} aria-label={`Seat ${seat}${taken.has(seat) ? ', taken' : ''}`} style={{ gridColumn: row + 2, gridRow: line }} onClick={() => pick(seat)}>{seat}</button>
          );
        })}
      </div>
      <p role="status">{mine.length === people ? <>Your seats: <strong>{mine.join(', ')}</strong></> : `Choose ${people - mine.length} more`}</p>
    </div>
  );
};

const BookPage: React.FC<BookPageProps> = ({ spec, onBack, onBooked, onOpenTrips }) => {
  const trip = useMemo(() => planTrip(spec)!, [spec]);
  const { destination: d } = trip;
  const today = isoDate(new Date());
  const [start, setStart] = useState(() => addDays(today, 14));
  const [items, setItems] = useState(() => bookItems(trip, start));
  const [name, setName] = useState('');
  const [pay, setPay] = useState(PAY[0]);
  const [problem, setProblem] = useState('');
  const [working, setWorking] = useState(-1);
  const [done, setDone] = useState<Booking | null>(null);
  const nameField = useRef<HTMLInputElement>(null);

  const chosen = items.filter(i => i.on);
  const total = chosen.reduce((sum, i) => sum + i.total, 0);
  const update = (id: string, part: Partial<BookItem>) => { setProblem(''); setItems(items.map(i => (i.id === id ? { ...i, ...part } : i))); };
  const setDate = (value: string) => {
    if (!value) return;
    const on = new Map(items.map(i => [i.id, i.on]));
    setStart(value);
    setItems(bookItems(trip, value).map(i => ({ ...i, on: on.get(i.id) ?? true })));
  };
  const setTime = (item: BookItem, time: string) => update(item.id, { time, seats: item.layout ? bestSeats({ ...item, time }, spec.people) : undefined });

  const book = async (e: React.FormEvent) => {
    e.preventDefault();
    const short = chosen.find(i => i.layout && (i.seats?.length ?? 0) < Math.min(spec.people, allSeats(i).length - takenSeats(i).size));
    if (!chosen.length) return setProblem('Turn on at least one item to book.');
    if (start < today) return setProblem('Choose a date from today onwards.');
    if (short) return setProblem(`Choose ${count(spec.people, 'seat', 'seats')} for ${short.title}.`);
    if (!name.trim()) { nameField.current?.focus(); return setProblem('Add a name for the booking.'); }
    setProblem('');
    const booking = await reserve({ name: name.trim(), pay, spec: trip.spec, place: d.name, bangla: d.bangla, items: chosen, total }, setWorking);
    saveTrip(trip.spec);
    setDone(booking);
    onBooked();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (done) {
    return (
      <div className="booked">
        <div className="wrap">
          <h1>Your tickets to {d.name}</h1>
          <p className="lead">Demo booking {done.id} for {done.name}. No seat or room is really held, and nothing was charged.</p>
          <ul>{done.items.map((item, i) => <li key={item.id} style={{ animationDelay: `${i * 0.14}s` }}><TicketCard item={item} code={done.id} /></li>)}</ul>
          <div className="booked-actions">
            <button type="button" className="btn btn-primary" onClick={onOpenTrips}>See my trips</button>
            <button type="button" className="btn btn-light" onClick={onBack}>Back to the plan</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="book" onSubmit={book} noValidate>
      <div className="wrap">
        <button type="button" className="book-back" onClick={onBack}><ArrowLeft aria-hidden="true" />Back to the plan</button>
        <h1>Book your trip to {d.name}</h1>
        <p className="lead">We’ve picked everything in your plan. Turn off what you’ll arrange yourself.</p>
        <p className="demo-note"><strong>This is a demo.</strong> Times and free seats are samples, and nothing is held or charged. To book for real, use the links on each item.</p>

        <div className="book-grid">
          <div className="book-items">
            <div className="book-date">
              <label htmlFor="book-start">First day of the trip</label>
              <input id="book-start" type="date" min={today} value={start} onChange={e => setDate(e.target.value)} />
              <span>{showDate(start, true)}</span>
            </div>
            {items.map(item => (
              <section key={item.id} className={`book-item ${item.on ? '' : 'is-off'}`}>
                <div className="book-top">
                  <span className="book-icon" aria-hidden="true">{item.kind === 'stay' ? <BedDouble /> : <svg viewBox="-38 -26 76 46"><Vehicle kind={item.mode ?? 'cng'} /></svg>}</span>
                  <div>
                    <h2>{item.title}</h2>
                    <p>{showDate(item.date)}{item.until ? ` to ${showDate(item.until)}` : ''}. {item.detail}{/[.!?]$/.test(item.detail) ? '' : '.'}</p>
                  </div>
                  <strong>{bdt(item.total)}</strong>
                  <label className="switch"><input type="checkbox" role="switch" checked={item.on} onChange={e => update(item.id, { on: e.target.checked })} aria-label={`Book ${item.title}`} /><i aria-hidden="true" /></label>
                </div>
                {item.on && item.times && (
                  <div className="times" role="radiogroup" aria-label={`Departure, ${item.title}`}>
                    {item.times.map(t => <label key={t}><input type="radio" name={`time-${item.id}`} checked={item.time === t} onChange={() => setTime(item, t)} /><span>{t}</span></label>)}
                  </div>
                )}
                {item.on && item.layout && <Seats item={item} people={spec.people} onChange={seats => update(item.id, { seats })} />}
                {item.link && <a href={item.link.url} target="_blank" rel="noreferrer">Book for real on {item.link.label}</a>}
              </section>
            ))}
          </div>

          <aside className="checkout">
            <h2>Your booking</h2>
            <ul>{chosen.map((i, n) => <li key={i.id} className={working > n || working === n ? 'is-done' : ''}><span>{working >= n && <Check aria-hidden="true" />}{i.title}</span><b>{bdt(i.total)}</b></li>)}</ul>
            <p className="checkout-total"><span>Total</span><strong key={total}>{bdt(total)}</strong></p>
            <p>{bdt(Math.ceil(total / spec.people))} each for {count(spec.people, 'person', 'people')}</p>
            <label className="field-label" htmlFor="book-name">Name for the booking</label>
            <input id="book-name" ref={nameField} type="text" autoComplete="name" maxLength={60} value={name} onChange={e => { setName(e.target.value); setProblem(''); }} />
            <fieldset>
              <legend>How you’d pay</legend>
              {PAY.map(p => <label key={p}><input type="radio" name="pay" checked={pay === p} onChange={() => setPay(p)} /><span>{p}</span></label>)}
            </fieldset>
            <p className="checkout-problem" role="alert">{problem}</p>
            <button type="submit" className="btn btn-primary" disabled={working >= 0}>{working >= 0 ? 'Making your tickets' : 'Make demo booking'}</button>
            <p className="small">We never ask for a wallet number, card or PIN here.</p>
          </aside>
        </div>
      </div>
    </form>
  );
};

export default BookPage;
