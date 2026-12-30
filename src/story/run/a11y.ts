/**
 * Accessibility checks. soroe decides when to check (`parameters.a11y.test`, the open panel, the
 * test runners); the check itself is axe-core in the separate @soroe/addon-a11y package, whose
 * preview half registers its runner here. Without the addon, nothing is checked, as in Storybook
 * without its a11y addon.
 *
 * `parameters.a11y.test`: 'todo' (default) reports violations, 'error' also fails the story in
 * `soroe test`, 'off' skips the check. The addon reads the rest (`config`, `options`, `context`, `rules`).
 */
import type { A11yMode, A11yResults } from '../../shared/channel/channel';
import { isRecord } from '../../shared/guards';

const MODES: readonly A11yMode[] = ['error', 'todo', 'off'];

type A11yRunner = (root: HTMLElement, parameters: Record<string, unknown>) => Promise<A11yResults>;

export const NO_RESULTS: A11yResults = { violations: [], passes: [], incomplete: [] };

/** Where @soroe/addon-a11y's preview puts its runner (packages/addon-a11y/src/preview.ts). */
const RUNNER = Symbol.for('soroe.a11y.run');

function runner(): A11yRunner | undefined {
  const run: unknown = Reflect.get(globalThis, RUNNER);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- set only by the addon, with this signature
  return typeof run === 'function' ? (run as A11yRunner) : undefined;
}

/** Set on the page by a test run without accessibility checks (the test widget's checkbox). */
export const SKIP_A11Y_FLAG = '__SOROE_SKIP_A11Y__';

export function a11yMode(parameters: Record<string, unknown>): A11yMode {
  if (Reflect.get(globalThis, SKIP_A11Y_FLAG) === true) return 'off';
  const { a11y } = parameters;
  const { test, disable } = isRecord(a11y) ? a11y : {};
  if (disable === true || runner() === undefined) return 'off';
  return MODES.find((m) => m === test) ?? 'todo';
}

// axe refuses to run twice at the same time, so checks wait for the previous one.
let running: Promise<unknown> = Promise.resolve();

/** What axe finds on the page of `root` (nothing without the addon). */
export async function checkA11y(
  root: HTMLElement,
  parameters: Record<string, unknown>,
): Promise<A11yResults> {
  const run = runner();
  if (run === undefined) return NO_RESULTS;
  const previous = running;
  const done = Promise.withResolvers<undefined>();
  running = done.promise;
  try {
    await previous;
    return await run(root, parameters);
  } finally {
    done.resolve(undefined);
  }
}
