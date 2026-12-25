import { TripSpec } from '../types';
import { toQuery } from './tripLink';

const KEY = 'tourmate.trips';

export interface SavedTrip { id: string; savedAt: string; spec: TripSpec }

export const loadTrips = (): SavedTrip[] => {
  try {
    const trips = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(trips) ? trips : [];
  } catch {
    return [];
  }
};

const store = (trips: SavedTrip[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
    return true;
  } catch {
    return false;
  }
};

/** Returns false when the browser does not allow saving. */
export const saveTrip = (spec: TripSpec) => {
  const id = toQuery(spec);
  return store([{ id, savedAt: new Date().toISOString(), spec }, ...loadTrips().filter(t => t.id !== id)]);
};

export const removeTrip = (id: string) => store(loadTrips().filter(t => t.id !== id));
