# Tourmate

Trips anywhere in Bangladesh. Write one sentence, AI plans the route, stops, rooms and cost, you change anything, then you book it in one place.

## Run it

```bash
npm install
npm run dev
```

## How the AI works

The site picks the first of these that is available:

1. **Your own server** (`/server`). Best for the public site, because the AI key stays private.
2. **A visitor's own Gemini key**, entered under "Connect AI" and kept in their browser.
3. **No AI**: a starter plan from real places on the map, or one of ten hand-written guides.

Inside Claude, the page uses the viewer's Claude account instead.

Never put an AI key in the site itself. Everyone can read the site's code.

### Put the AI server online

You need a Cloudflare account and a Gemini API key.

```bash
cd server
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Wrangler prints an address. In GitHub, open Settings, then Secrets and variables, then Actions, then Variables, and add `AI_URL` with that address. The next deploy uses it.

## Booking

Booking is a demo. Times and free seats are samples, no seat or room is held, and nothing is charged. To make it real, sign an agreement with a bus, rail, flight or hotel partner, then replace the sample times and seats (`TIMES`, `takenSeats`) and `reserve` in `lib/booking.ts` with calls to a server that talks to them.

## Data

- Places: Wikidata (CC0), Wikipedia and OpenStreetMap contributors (ODbL).
- District shapes: geoBoundaries (CC BY 3.0 IGO), simplified.
- Prices are estimates.
