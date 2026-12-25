import { buildPrompt, PlanAsk } from '../lib/aiPrompt';

/*
 * Three ways to reach an AI, tried in this order:
 *  1. claude: the page is open inside Claude, and each visitor plans with their own Claude account.
 *  2. server: the small server in /server, which keeps the key private. Set AI_URL when building.
 *  3. gemini: a visitor's own Gemini key, kept in their browser and sent only to Google.
 */
export type AiKind = 'claude' | 'server' | 'gemini';
export type AiProblem = 'refused' | 'busy' | 'key' | 'stopped' | 'failed';
export class AiError extends Error {
  constructor(public problem: AiProblem) { super(problem); }
}

type Sample = (input: string, options: { onText: (u: { delta: string }) => void; signal: AbortSignal; cache: boolean }) => Promise<unknown>;
declare global {
  interface Window { claude?: { use?: (name: string) => Promise<unknown> } }
}

const SERVER = process.env.AI_URL ?? '';
export const GEMINI_MODEL = 'gemini-3.8-flash';
const KEY = 'tourmate.gemini-key';

let sample: Sample | null = null;
const asking: Promise<void> = window.claude?.use
  ? Promise.race([window.claude.use('sample').then(s => { sample = (s as Sample) ?? null; }, () => undefined), new Promise<void>(done => setTimeout(done, 12000))])
  : Promise.resolve();

export const readKey = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const saveKey = (key: string) => { try { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); return true; } catch { return false; } };

/** Which AI this visitor can use, if any. */
export const findAi = async (): Promise<AiKind | null> => {
  await asking;
  return sample ? 'claude' : SERVER ? 'server' : readKey() ? 'gemini' : null;
};
/** True inside Claude, where links to a trip cannot be shared. */
export const insideClaude = Boolean(window.claude?.use);

const readStream = async (response: Response, onChunk: (text: string) => void) => {
  if (!response.ok || !response.body) {
    throw new AiError(response.status === 429 || response.status === 503 ? 'busy' : [400, 401, 403].includes(response.status) ? 'key' : 'failed');
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) onChunk(part.value);
};

/** Reads Gemini's event stream and passes on the text. */
export const geminiText = (onDelta: (text: string) => void) => {
  let rest = '';
  return (chunk: string) => {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      try {
        const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content?.parts ?? [];
        parts.forEach((p: { text?: string; thought?: boolean }) => { if (p.text && !p.thought) onDelta(p.text); });
      } catch { /* A keep-alive line. */ }
    }
  };
};

/** Asks for a plan and passes on the answer while it is being written. */
export const askAi = async (ask: PlanAsk, onDelta: (text: string) => void, signal: AbortSignal): Promise<void> => {
  const kind = await findAi();
  if (!kind) throw new AiError('failed');
  try {
    if (kind === 'claude') {
      await sample!(buildPrompt(ask), { onText: u => onDelta(u.delta), signal, cache: false });
    } else if (kind === 'server') {
      await readStream(await fetch(SERVER, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ask), signal }), geminiText(onDelta));
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse`;
      await readStream(await fetch(url, {
        method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': readKey() },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: buildPrompt(ask) }] }] }),
      }), geminiText(onDelta));
    }
  } catch (error) {
    if (signal.aborted) throw new AiError('stopped');
    if (error instanceof AiError) throw error;
    const code = (error as { code?: string }).code ?? '';
    console.error('AI planning failed:', code || error);
    throw new AiError(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled'].includes(code) ? 'refused' : code === 'rate_limited' ? 'busy' : 'failed');
  }
};

export const AI_MESSAGES: Record<AiProblem, string> = {
  refused: 'AI planning isn’t allowed for this page on your account.',
  busy: 'The AI is busy or you’ve reached its limit. Wait a minute, then try again.',
  key: 'Google didn’t accept that key. Check it in “Connect AI”.',
  stopped: '',
  failed: 'The AI didn’t finish the plan. Check your connection, then try again.',
};
