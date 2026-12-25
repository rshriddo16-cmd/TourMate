import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import JourneyMap from './JourneyMap';
import Scene from './Scenes';
import TicketCard from './TicketCard';
import { cancelBooking, loadBookings, showDate } from '../lib/booking';
import { bdt, count, planTrip } from '../lib/planner';
import { loadTrips, removeTrip } from '../lib/savedTrips';
import { DHAKA_PLACE } from '../lib/places';
import { TripSpec } from '../types';

interface MyTripsProps {
  onOpen: (spec: TripSpec) => void;
  onPlan: () => void;
  onCount: (count: number) => void;
}

const MyTrips: React.FC<MyTripsProps> = ({ onOpen, onPlan, onCount }) => {
  const [saved, setSaved] = useState(loadTrips);
  const [bookings, setBookings] = useState(loadBookings);
  const [open, setOpen] = useState(bookings[0]?.id ?? '');
  const trips = saved.flatMap(s => {
    const trip = planTrip(s.spec);
    return trip ? [{ id: s.id, trip }] : [];
  });

  const remove = (id: string) => {
    removeTrip(id);
    const next = loadTrips();
    setSaved(next);
    onCount(next.length);
  };

  if (!trips.length && !bookings.length) {
    return (
      <div className="empty">
        <JourneyMap from={DHAKA_PLACE} />
        <div className="wrap">
          <h1>No trips yet</h1>
          <p className="lead">Plan one and press Save, and it will wait for you here.</p>
          <button type="button" className="btn btn-primary" onClick={onPlan}>Plan a trip</button>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap trips-page">
      <div className="trips-head">
        <h1>My trips</h1>
        <button type="button" className="btn btn-primary" onClick={onPlan}>Plan another trip</button>
      </div>
      {bookings.length > 0 && (
        <section className="bookings">
          <h2>Bookings</h2>
          {bookings.map(b => (
            <div key={b.id} className="booking">
              <button type="button" className="booking-head" aria-expanded={open === b.id} onClick={() => setOpen(open === b.id ? '' : b.id)}>
                <strong>{b.place}<span lang="bn">{b.bangla}</span></strong>
                <span>{showDate(b.items[0].date)}, {count(b.items.length, 'ticket', 'tickets')}, {bdt(b.total)}</span>
                <em>Demo booking</em>
              </button>
              {open === b.id && (
                <>
                  <ul>{b.items.map(item => <li key={item.id}><TicketCard item={item} code={b.id} /></li>)}</ul>
                  <button type="button" className="text-button" onClick={() => { cancelBooking(b.id); setBookings([...loadBookings()]); }}>Cancel this demo booking</button>
                </>
              )}
            </div>
          ))}
        </section>
      )}
      {trips.length > 0 && (
        <section>
          {bookings.length > 0 && <h2>Saved plans</h2>}
          <ul className="trips">
            {trips.map(({ id, trip }) => (
              <li key={id}>
                <button type="button" className="trip-open" onClick={() => onOpen(trip.spec)}>
                  <Scene name={trip.destination.scene} align="xMidYMid" />
                  <span className="trip-name">{trip.destination.name}<span lang="bn">{trip.destination.bangla}</span></span>
                  <span>{count(trip.spec.days, 'day', 'days')}, {count(trip.spec.people, 'person', 'people')}</span>
                  <span><strong>{bdt(trip.perPerson)}</strong> each</span>
                </button>
                <button type="button" className="trip-remove" onClick={() => remove(id)} aria-label={`Delete the ${trip.destination.name} trip`} title="Delete"><Trash2 /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default MyTrips;
