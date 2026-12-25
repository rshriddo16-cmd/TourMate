import { Destination } from '../types';
import { AiError, askAi } from '../services/ai';
import { PlanAsk } from './aiPrompt';
import { Draft, PlanBase, planReader } from './readPlan';

/** Asks the AI for a plan and reports every stop as soon as it is written. */
export const makePlan = async (ask: PlanAsk, base: PlanBase, onDraft: (d: Draft) => void, signal: AbortSignal): Promise<Destination> => {
  const reader = planReader(base);
  let seen = '';
  await askAi(ask, delta => {
    reader.feed(delta);
    const d = reader.draft();
    const mark = `${d.doing}${d.stops.length}${d.name}`;
    if (mark !== seen) { seen = mark; onDraft(d); }
  }, signal);
  const plan = reader.finish();
  if (!plan) throw new AiError('failed');
  return plan;
};
