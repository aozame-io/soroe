/** Runs a story's `play` function step by step and reports progress to the Interactions panel. */
import type { PlayFunction, StoryContext } from '../../types';
import type { PlayStatus, PlayStep } from '../channel';

export type PlayReporter = (status: PlayStatus, steps: PlayStep[], error?: string) => void;

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function runPlay(
  play: PlayFunction,
  context: StoryContext,
  report: PlayReporter,
): Promise<void> {
  const steps: PlayStep[] = [];
  const snapshot = () => steps.map((s) => ({ ...s }));
  const step = async (label: string, fn: () => unknown) => {
    const s: PlayStep = { label, status: 'running' };
    steps.push(s);
    report('running', snapshot());
    const t0 = performance.now();
    try {
      await fn();
      s.status = 'passed';
    } catch (error) {
      s.status = 'failed';
      s.error = message(error);
      throw error;
    } finally {
      s.ms = Math.round(performance.now() - t0);
    }
  };
  report('running', snapshot());
  try {
    await play({ ...context, step });
    report('passed', snapshot());
  } catch (error) {
    report('failed', snapshot(), message(error));
  }
}
