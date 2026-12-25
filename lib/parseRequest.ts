import { DESTINATIONS } from './destinations';
import { Place, placeInText, PLACES } from './places';
import { originInText } from './starter';

export interface ParsedRequest {
  to?: Place;
  from?: Place;
  /** What is left when nothing matched: probably a village or spot we do not list. */
  unknown?: string;
  days?: number;
  people?: number;
  budget?: number;
}

const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  ek: 1, dui: 2, tin: 3, char: 4, pach: 5, choy: 6, shat: 7, aat: 8,
  'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7, 'আট': 8, 'দশ': 10,
};
// \b does not know Bangla letters, so words are matched between spaces instead.
const NUM = '(\\d+(?:\\.\\d+)?)';

const normalise = (text: string) => {
  let t = ` ${text.toLowerCase().normalize('NFC')} `
    .replace(/[০-৯]/g, d => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/[-–—,;!?।()]/g, ' ')
    .replace(/\s+/g, ' ');
  for (const [word, value] of Object.entries(WORDS)) {
    t = t.replace(new RegExp(`(?<= )${word.normalize('NFC')}(?= |দিন|জন)`, 'g'), String(value));
  }
  return t;
};

const number = (t: string, unit: string) => {
  const m = t.match(new RegExp(`${NUM} ?(?:${unit})`));
  return m ? Number(m[1]) : undefined;
};

const readBudget = (t: string) => {
  const scaled = t.match(new RegExp(`${NUM} ?(k|thousand|hazar|hajar|হাজার|lakh|lac|লাখ)(?![a-z])`));
  let amount: number | undefined;
  if (scaled) {
    amount = Number(scaled[1]) * (/lakh|lac|লাখ/.test(scaled[2]) ? 100000 : 1000);
  } else {
    const plain =
      t.match(new RegExp(`(?:৳|tk\\.?|bdt|taka|budget(?: of| is)?|under|within|max|বাজেট) ?(?:৳|tk\\.?|bdt)? ?${NUM}`)) ??
      t.match(new RegExp(`${NUM} ?(?:৳|tk|bdt|taka|টাকা|budget)`)) ??
      t.match(/(?:^| )(\d{4,7})(?= |$)/);
    if (plain) amount = Number(plain[1]);
  }
  return amount && amount >= 500 ? amount : undefined;
};

const FILLER = /^(days?|nights?|din|raat|people|persons?|friends?|family|jon|jone|group|budget|taka|tk|bdt|hazar|hajar|thousand|lakh|trip|tour|plan|for|the|and|with|from|want|need|visit|going|please|weekend|week|couple|each|per|person|jabo|jete|chai|ghurte|amra|amader|make|give|solo|under|within|about|day|দিন|দিনের|রাত|জন|জনের|টাকা|হাজার|বাজেট|লাখ|থেকে|যাবো|যেতে|চাই|আমরা|ভ্রমণ|ট্যুর|বন্ধু|পরিবার|জনপ্রতি)$/iu;

/** Reads requests such as "3-day Cox's Bazar trip, 4 people, 15k budget" in English, Bangla or a mix. */
export const parseRequest = (text: string): ParsedRequest => {
  const t = normalise(text);
  const from = originInText(text);
  // "from Dhaka" is the starting point, not the destination.
  const rest = text.replace(/(from|starting (in|at))\s+[\p{L}\p{M}']+/giu, ' ').replace(/[\p{L}\p{M}']+\s+(theke|থেকে)/giu, ' ')
    .replace(/([\p{L}\p{M}']+)\s+to\s+(?=\p{L})/giu, (all, word) => (from && placeInText(word) === from ? ' ' : all));
  const guide = DESTINATIONS.find(d => d.id !== 'old-dhaka' && d.match!.test(rest))?.id;
  const exact = placeInText(rest);
  // A named spot wins over the guide of its region, so "Lawachara" is not planned as Sreemangal town.
  const to = (exact && !exact.guide && exact.weight >= 5 && exact.kind === 'sight' ? exact : undefined)
    ?? PLACES.find(p => p.guide && p.guide === guide)
    ?? exact
    ?? (DESTINATIONS.find(d => d.id === 'old-dhaka')!.match!.test(rest) ? PLACES.find(p => p.guide === 'old-dhaka') : undefined);
  const unknown = to ? undefined : rest.replace(/[\d০-৯.,!?৳]+/g, ' ').split(/\s+/).filter(w => w.length > 2 && !FILLER.test(w)).slice(0, 4).join(' ') || undefined;

  let days = number(t, 'days?|din|দিন');
  if (!days) {
    const nights = number(t, 'nights?|raat|রাত');
    if (nights) days = nights + 1;
    else if (/weekend/.test(t)) days = 2;
    else if (/day ?(trip|tour|long)/.test(t)) days = 1;
    else if (/ week /.test(t)) days = 7;
  }

  let people = number(t, 'people|persons?|person|friends?|travell?ers?|adults?|members?|pax|of us|jon|জন|বন্ধু');
  const group = t.match(new RegExp(`(?:group|family|for) of ${NUM}`));
  if (group) people = Number(group[1]);
  else if (people && /with \d+ friends?/.test(t)) people += 1;
  else if (!people) {
    if (/ solo |alone|by myself|একা/.test(t)) people = 1;
    else if (/couple|honeymoon|my (wife|husband)|দম্পতি/.test(t)) people = 2;
    else if (/family|friends|পরিবার|poribar/.test(t)) people = 4;
  }

  let budget = readBudget(t);
  if (budget && people && /(per|each) ?(person|head)?|জনপ্রতি|jonproti/.test(t) && /per (person|head)|each|জনপ্রতি|jonproti/.test(t)) budget *= people;

  return { to, from, unknown, days, people, budget };
};
