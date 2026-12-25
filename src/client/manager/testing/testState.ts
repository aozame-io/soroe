/** The manager's copy of the test widget's state, which the dev server holds (src/testWidget/). */
import { isRecord } from '../../../guards';
import {
  INITIAL_STATE,
  type TestCommand,
  type TestWidgetState,
} from '../../../status/testWidgetState';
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

/** Our own dev server's message, sent as it holds the state. */
const isState = (v: unknown): v is TestWidgetState =>
  isRecord(v) && typeof v['status'] === 'string' && isRecord(v['config']) && isRecord(v['run']);

/** A `tests` message of the dev server. */
export function onTestsMessage(msg: Record<string, unknown>): void {
  const { state } = msg;
  if (!isState(state)) return;
  const previous = current;
  current = state;
  listeners.forEach((listener) => {
    listener(current, previous);
  });
}
