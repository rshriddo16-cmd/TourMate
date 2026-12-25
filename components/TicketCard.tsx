import React from 'react';
import { BedDouble } from 'lucide-react';
import Vehicle from './Vehicle';
import { BookItem, showDate } from '../lib/booking';
import { bdt } from '../lib/planner';

/** One ticket. The bars on the stub are drawn from the code, as decoration only. */
const TicketCard: React.FC<{ item: BookItem; code: string }> = ({ item, code }) => {
  const bars = [...`${code}${item.id}${item.title}`].slice(0, 26).map(c => 1 + (c.charCodeAt(0) % 4));
  return (
    <article className={`pass pass-${item.kind}`}>
      <div className="pass-main">
        {item.kind === 'travel' ? (
          <div className="pass-route">
            <strong>{item.from}</strong>
            <svg viewBox="0 0 120 40" aria-hidden="true"><path d="M4 32H116" className="pass-thread" /><g transform="translate(60 17) scale(.8)"><Vehicle kind={item.mode ?? 'bus'} /></g></svg>
            <strong>{item.to}</strong>
          </div>
        ) : (
          <div className="pass-name">{item.kind === 'stay' ? <BedDouble aria-hidden="true" /> : <svg viewBox="-36 -26 72 44" aria-hidden="true"><Vehicle kind={item.mode ?? 'cng'} /></svg>}<strong>{item.title}</strong></div>
        )}
        <p>{item.detail}</p>
        <dl>
          {item.date && <div><dt>{item.kind === 'stay' ? 'Check in' : 'Date'}</dt><dd>{showDate(item.date)}</dd></div>}
          {item.until && <div><dt>{item.kind === 'stay' ? 'Check out' : 'Until'}</dt><dd>{showDate(item.until)}</dd></div>}
          {item.time && <div><dt>Leaves</dt><dd>{item.time}</dd></div>}
          {item.seats && item.seats.length > 0 && <div><dt>Seats</dt><dd>{item.seats.join(', ')}</dd></div>}
        </dl>
      </div>
      <div className="pass-stub">
        <span>{bdt(item.total)}</span>
        <i aria-hidden="true">{bars.map((w, i) => <b key={i} style={{ width: w }} />)}</i>
        <span>{code}</span>
      </div>
    </article>
  );
};

export default TicketCard;
