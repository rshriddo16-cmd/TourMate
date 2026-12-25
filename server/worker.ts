import { buildPrompt, PlanAsk } from '../lib/aiPrompt';

/*
 * A small server that keeps the AI key private. The site sends the trip, this builds the prompt,
 * asks Gemini and passes the answer back as it is written. See README.md for how to put it online.
 */
interface Env {
  GEMINI_API_KEY: string;
  /** Sites that may use this server, separated by commas. */
  ALLOWED_ORIGINS: string;
  GEMINI_MODEL: string;
  LIMITER?: { limit: (o: { key: string }) => Promise<{ success: boolean }> };
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const point = (v: unknown): [number, number] | undefined =>
  Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && Number.isFinite(n)) ? [v[0], v[1]] : undefined;
const whole = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number(v)) || min));

/** Accepts only the fields we know, at sizes we expect, so nobody can use the key for something else. */
const readAsk = (b: Record<string, unknown>): PlanAsk | null => {
  const place = text(b.place, 80);
  const fromAt = point(b.fromAt);
  if (!place || !fromAt) return null;
  return {
    place, fromAt, text: text(b.text, 500), at: point(b.at), district: text(b.district, 40), from: text(b.from, 60),
    days: whole(b.days, 1, 10), people: whole(b.people, 1, 40), budget: b.budget ? whole(b.budget, 500, 10_000_000) : undefined,
    nearby: (Array.isArray(b.nearby) ? b.nearby : []).slice(0, 40).flatMap(n => (Array.isArray(n) && point([n[1], n[2]]) ? [[text(n[0], 60), n[1], n[2]] as [string, number, number]] : [])),
    facts: text(b.facts, 900), plan: b.change ? text(b.plan, 14000) : undefined, change: b.change ? text(b.change, 400) : undefined,
  };
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('origin') ?? '';
    const allowed = env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).includes(origin);
    const cors = { 'access-control-allow-origin': allowed ? origin : 'null', 'access-control-allow-headers': 'content-type', vary: 'origin' };
    const say = (status: number, message: string) => new Response(message, { status, headers: cors });

    if (!allowed) return say(403, 'This site may not use the planner.');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return say(405, 'Use POST.');
    if (Number(request.headers.get('content-length') ?? 0) > 60_000) return say(413, 'Request too large.');
    if (env.LIMITER && !(await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'unknown' })).success) return say(429, 'Too many plans. Wait a minute.');

    const body = await request.json().catch(() => null);
    const ask = body && typeof body === 'object' ? readAsk(body as Record<string, unknown>) : null;
    if (!ask) return say(422, 'The trip is incomplete.');

    const answer = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: buildPrompt(ask) }] }] }),
    });
    if (!answer.ok) return say(answer.status === 429 ? 429 : 502, 'The AI did not answer.');
    return new Response(answer.body, { headers: { ...cors, 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  },
};
