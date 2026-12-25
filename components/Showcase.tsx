import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import Scene from './Scenes';
import TicketCard from './TicketCard';
import { DESTINATIONS } from '../lib/destinations';
import { bdt, count, lowestPrice } from '../lib/planner';

// Ordered so that two posters with the same kind of landscape never stand side by side.
const ORDER = ['coxs-bazar', 'sreemangal', 'sajek', 'sundarbans', 'old-dhaka', 'saint-martin', 'bandarban', 'sylhet', 'kuakata', 'rangamati'];
const POSTERS = ORDER.flatMap(id => DESTINATIONS.filter(d => d.id === id)).map((d, i, all) => ({ d, price: lowestPrice(d, 4).perPerson, again: all.slice(0, i).filter(o => o.scene === d.scene).length }));

/** Travel posters of the best-known places, then what the site does. */
const Showcase: React.FC<{ onChoose: (id: string) => void }> = ({ onChoose }) => {
  const rail = useRef<HTMLUListElement>(null);
  const slide = (by: number) => rail.current?.scrollBy({ left: by * 330, behavior: 'smooth' });
  return (
    <>
      <section className="posters">
        <div className="wrap posters-head">
          <h2>Not sure where? Start here</h2>
          <div>
            <button type="button" onClick={() => slide(-1)} aria-label="Previous posters"><ArrowLeft /></button>
            <button type="button" onClick={() => slide(1)} aria-label="More posters"><ArrowRight /></button>
          </div>
        </div>
        <ul ref={rail} tabIndex={0} aria-label="Popular places">
          {POSTERS.map(({ d, price, again }) => (
            <li key={d.id}>
              <button type="button" onClick={() => onChoose(d.id)}>
                <Scene name={d.scene} tall className={again ? `is-again${again}` : ''} />
                <span className="poster-bangla" lang="bn">{d.bangla}</span>
                <span className="poster-name">{d.name}</span>
                <span className="poster-info">{d.blurb}<em>From {bdt(price)} each, {count(d.minDays, 'day', 'days')}</em></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="flow">
        <div className="wrap">
          <h2>AI plans it, you change it, then you book it</h2>
          <ol>
            <li>
              <div className="flow-art flow-ask" aria-hidden="true">
                <p lang="bn">৪ জন, ৩ দিন, টাঙ্গুয়ার হাওর, ৩০ হাজার টাকা</p>
                <div><i />Houseboat on the haor<b>Day 1</b></div>
                <div><i />Shimul Bagan at sunrise<b>Day 2</b></div>
                <div><i />Tea by the Jadukata river<b>Day 2</b></div>
              </div>
              <h3>Say it your way</h3>
              <p>Write one sentence about any place in Bangladesh. AI works out the road, the stops, the rooms and the cost.</p>
            </li>
            <li>
              <div className="flow-art flow-change" aria-hidden="true">
                <p>Make day 2 slower and add a boat ride</p>
                <div className="flow-swap"><span>Three waterfalls</span><RefreshCw /><span>One waterfall, one boat</span></div>
                <div className="flow-price"><span>7,900 BDT</span><strong>7,100 BDT</strong></div>
              </div>
              <h3>Change anything</h3>
              <p>Swap, move, add or remove a stop, or just ask. The map and the price follow every change.</p>
            </li>
            <li>
              <div className="flow-art flow-book" aria-hidden="true">
                <TicketCard item={{ id: 'x', kind: 'travel', mode: 'bus', title: 'Dhaka to Sunamganj', from: 'Dhaka', to: 'Sunamganj', date: '', time: '10:30 PM', detail: 'AC bus', seats: ['B1', 'B2', 'B3', 'B4'], total: 4200, on: true }} code="SAMPLE" />
              </div>
              <h3>Book it together</h3>
              <p>Bus, train or flight, hotel, jeep and boat in one checkout, with seats side by side. Booking is a demo for now.</p>
            </li>
          </ol>
        </div>
      </section>
    </>
  );
};

export default Showcase;
