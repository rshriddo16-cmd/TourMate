import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { Place, placeHint, searchPlaces } from '../lib/places';

interface PlaceFieldProps {
  id: string;
  label: string;
  value?: Place;
  /** Shown when the place is one we do not list. */
  text?: string;
  /** Allows a name that is not in the list. */
  onText?: (text: string) => void;
  onChange: (place: Place) => void;
}

/** Type a district, town, village or sight, in English or Bangla. */
const PlaceField: React.FC<PlaceFieldProps> = ({ id, label, value, text = '', onText, onChange }) => {
  const list = useId();
  const box = useRef<HTMLDivElement>(null);
  const shown = value?.name ?? text;
  const [query, setQuery] = useState(shown);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  useEffect(() => setQuery(shown), [shown]);

  const found = open ? searchPlaces(query === shown && value ? '' : query, 7) : [];
  const offerText = open && onText && query.trim().length > 2 && query !== shown && !found.some(p => p.name.toLowerCase() === query.trim().toLowerCase());
  const total = found.length + (offerText ? 1 : 0);

  const choose = (i: number) => {
    if (found[i]) { setQuery(found[i].name); onChange(found[i]); }
    else if (offerText) onText!(query.trim());
    setOpen(false);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (total) setAt((at + (e.key === 'ArrowDown' ? 1 : total - 1)) % total);
    } else if (e.key === 'Enter' && open && total) { e.preventDefault(); choose(at); }
    else if (e.key === 'Escape') { setOpen(false); setQuery(shown); }
  };

  return (
    <div className="field place" ref={box} onBlur={e => { if (!box.current?.contains(e.relatedTarget as Node)) { if (open && query.trim() && query !== shown && total) choose(at); else { setOpen(false); setQuery(shown); } } }}>
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="place-box">
        <input
          id={id} type="text" role="combobox" autoComplete="off" spellCheck={false} placeholder="Any place"
          aria-expanded={open && total > 0} aria-controls={list} aria-autocomplete="list" aria-activedescendant={open && total ? `${list}-${at}` : undefined}
          value={query}
          onFocus={e => { e.target.select(); setOpen(true); setAt(0); }}
          onChange={e => { setQuery(e.target.value); setOpen(true); setAt(0); }}
          onKeyDown={onKey}
        />
        {value?.bangla && !open && <span lang="bn">{value.bangla}</span>}
      </div>
      {open && total > 0 && (
        <ul className="place-list" id={list} role="listbox" aria-label={label}>
          {found.map((p, i) => (
            <li key={`${p.name}${p.at}`} id={`${list}-${i}`} role="option" aria-selected={i === at} className={i === at ? 'is-at' : ''} onPointerDown={e => { e.preventDefault(); choose(i); }} onPointerEnter={() => setAt(i)}>
              <MapPin aria-hidden="true" /><strong>{p.name}<span lang="bn">{p.bangla}</span></strong><em>{placeHint(p)}</em>
            </li>
          ))}
          {offerText && (
            <li id={`${list}-${found.length}`} role="option" aria-selected={at === found.length} className={at === found.length ? 'is-at' : ''} onPointerDown={e => { e.preventDefault(); choose(found.length); }} onPointerEnter={() => setAt(found.length)}>
              <MapPin aria-hidden="true" /><strong>Use “{query.trim()}”</strong><em>AI will find it</em>
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export default PlaceField;
