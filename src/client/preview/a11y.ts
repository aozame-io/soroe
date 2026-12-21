/**
 * Accessibility checks with axe-core, run on the story's root after it rendered (and after `play`).
 * axe-core is loaded on first use, so catalogs that turn the check off never download it.
 *
 * `parameters.a11y`:
 * - `test`: 'todo' (default) reports violations, 'error' also fails the story in `web-catalog test`, 'off' skips the check
 * - `rules`: `{ 'color-contrast': { enabled: false } }` to switch individual axe rules off
 */
import type { RunOptions } from '#vendor/axe.js';

import { isRecord } from '../../guards';
import type { A11yMode, A11yViolation } from '../channel';

const MODES: readonly A11yMode[] = ['error', 'todo', 'off'];

function settings(parameters: Record<string, unknown>): Record<string, unknown> {
  const { a11y } = parameters;
  return isRecord(a11y) ? a11y : {};
}

export function a11yMode(parameters: Record<string, unknown>): A11yMode {
  const { test, disable } = settings(parameters);
  if (disable === true) return 'off';
  return MODES.find((m) => m === test) ?? 'todo';
}

function runOptions(parameters: Record<string, unknown>): RunOptions {
  const { rules } = settings(parameters);
  if (!isRecord(rules)) return {};
  const entries = Object.entries(rules).flatMap(([id, rule]) =>
    isRecord(rule) && typeof rule['enabled'] === 'boolean'
      ? [[id, { enabled: rule['enabled'] }] as const]
      : [],
  );
  return { rules: Object.fromEntries(entries) };
}

async function runAxe(
  root: HTMLElement,
  parameters: Record<string, unknown>,
): Promise<A11yViolation[]> {
  const { default: axe } = await import('#vendor/axe.js');
  const results = await axe.run(root, runOptions(parameters));
  return results.violations.map((v) => ({
    id: v.id,
    impact: v.impact ?? 'minor',
    help: v.help,
    helpUrl: v.helpUrl,
    nodes: v.nodes.map((n) => ({ target: n.target.join(' '), html: n.html })),
  }));
}

// axe refuses to run twice at the same time, so checks wait for the previous one.
let running: Promise<unknown> = Promise.resolve();

export async function checkA11y(
  root: HTMLElement,
  parameters: Record<string, unknown>,
): Promise<A11yViolation[]> {
  const previous = running;
  const done = Promise.withResolvers<undefined>();
  running = done.promise;
  try {
    await previous;
    return await runAxe(root, parameters);
  } finally {
    done.resolve(undefined);
  }
}
