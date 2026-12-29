import { state } from '../state';

/** Every call in the Actions log. Equal calls in a row share one line, so the lines can be fewer than the calls. */
export const actionCalls = (): number => state.actions.reduce((n, a) => n + a.count, 0);
