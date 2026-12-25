/** A conversation for the stories of `VoiceCall`: it follows a script, and hears and says nothing. */
import type { VoiceState } from '@soroe/ui/preact';

import { LEVELS } from './standInMic';

export type Scene = { state: VoiceState; level: number; caption: string | undefined };

type Step = { state: VoiceState; ms: number; caption?: string };

const SCRIPT: readonly Step[] = [
  { state: 'connecting', ms: 600 },
  { state: 'listening', ms: 2400, caption: 'What is the weather like tomorrow?' },
  { state: 'thinking', ms: 1200 },
  { state: 'speaking', ms: 3200, caption: 'Tomorrow is sunny, with a high of 12 degrees.' },
  { state: 'listening', ms: 2400 },
];

export const IDLE: Scene = { state: 'idle', level: 0, caption: undefined };

/**
 * Plays the script once and stays listening. It tells each scene, with a level that moves while
 * someone has the turn. What it returns ends it.
 */
export function playScript(onScene: (scene: Scene) => void): () => void {
  const started = Date.now();
  let ticks = 0;
  const timer = setInterval(() => {
    ticks += 1;
    let left = Date.now() - started;
    let step = SCRIPT.at(-1);
    // oxlint-disable-next-line no-restricted-syntax -- takes the time of each part off until one is left that is not over
    for (const next of SCRIPT) {
      if (left < next.ms) {
        step = next;
        break;
      }
      left -= next.ms;
    }
    if (step === undefined) return;
    const isHeard =
      step.state === 'speaking' || (step.state === 'listening' && step.caption !== undefined);
    onScene({
      state: step.state,
      level: isHeard ? (LEVELS[ticks % LEVELS.length] ?? 0) : 0,
      caption: step.caption,
    });
  }, 50);
  return () => clearInterval(timer);
}
