/** The manager's copy of the test widget's state, which the dev server holds (src/server/testWidget/). */
import {
  INITIAL_STATE,
  type TestCommand,
  type TestWidgetState,
} from '../../../shared/status/testWidgetState';
import { sendTestCommand } from '../devServer';
import { config } from '../state';

let current: TestWidgetState = INITIAL_STATE;
const listeners = new Set<(state: TestWidgetState, previous: TestWidgetState) => void>();

export const testState = (): TestWidgetState => current;

/** Tests can only be run where this page may talk to the dev server. */
export const canRunTests = (): boolean => config.dev && config.wsToken !== undefined;

export const command = (cmd: TestCommand): void => {
  sendTestCommand(cmd);
};

export function onTestState(
  listener: (state: TestWidgetState, previous: TestWidgetState) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The dev server told its state. */
export function onTestsMessage(state: TestWidgetState): void {
  const previous = current;
  current = state;
  listeners.forEach((listener) => {
    listener(current, previous);
  });
}
