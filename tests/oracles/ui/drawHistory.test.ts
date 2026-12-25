/**
 * Undo and redo of the draw addon: a list of all the drawings so far, and a finger on one of them.
 *
 * The expected answer is that list, kept here as an array and an index.
 */
import { describe, expect } from 'bun:test';

import { array, constant, integer, oneof, type Arbitrary } from 'fast-check';

import { change, emptyHistory, redo, undo } from '../../../packages/ui/draw/history';
import { oracle } from '../oracle';

type Step = 'undo' | 'redo' | number;

const steps: Arbitrary<Step[]> = array(
  oneof(constant('undo' as const), constant('redo' as const), integer({ min: 0, max: 9 })),
  { maxLength: 40 },
);

describe('undo and redo', () => {
  oracle<Step[]>({
    law: 'For any changes, undos and redos, undo shows the drawing before, redo the one after, and a change ends what could be redone',
    authority: 'docs/addons/bundled/draw.md, "Undo and redo"',
    inputs: steps,
    edges: [[], ['undo'], ['redo'], [1, 'undo', 'undo', 'redo', 'redo'], [1, 2, 'undo', 3, 'redo']],
    check: async (input) => {
      let states: number[][] = [[]];
      let index = 0;
      let history = emptyHistory<number>();
      for (const step of input) {
        if (step === 'undo') {
          index = Math.max(0, index - 1);
          history = undo(history);
        } else if (step === 'redo') {
          index = Math.min(states.length - 1, index + 1);
          history = redo(history);
        } else {
          const next = [...(states[index] ?? []), step];
          states = [...states.slice(0, index + 1), next];
          index += 1;
          history = change(history, next);
        }
        expect(history.now).toEqual(states[index] ?? []);
        expect(history.past).toHaveLength(index);
        expect(history.future).toHaveLength(states.length - 1 - index);
      }
    },
  });
});
