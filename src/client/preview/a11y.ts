/**
 * Accessibility checks with axe-core, run on the story's root after it rendered (and after `play`).
 * axe-core is loaded on first use, so catalogs that turn the check off never download it.
 *
 * `parameters.a11y`:
 * - `test`: 'todo' (default) reports violations, 'error' also fails the story in `web-catalog test`, 'off' skips the check
 * - `config` (`axe.configure()`), `options` (`axe.run()`, e.g. `runOnly`) and `context` (what to
 *   check: the page minus web-catalog's own elements by default), as in Storybook's a11y addon
 * - `rules`: `{ 'color-contrast': { enabled: false } }` to switch individual axe rules off
 */
import type { ContextProp, ContextSpec, RunOptions, Spec } from '#vendor/axe.js';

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

/** Rules Storybook's a11y addon turns off: a story is not a whole page. */
const DISABLED_RULES: NonNullable<Spec['rules']> = [{ id: 'region', enabled: false }];
/** web-catalog's own elements, which Storybook leaves out of the check too. */
const OWN_ELEMENTS = ['#docs-root', '#error-display', '#storybook-highlights-root'];

/** `rules: { id: { enabled } }` (web-catalog's shorthand) as axe run options. */
function ruleSwitches(rules: unknown): NonNullable<RunOptions['rules']> {
  if (!isRecord(rules)) return {};
  return Object.fromEntries(
    Object.entries(rules).flatMap(([id, rule]) =>
      isRecord(rule) && typeof rule['enabled'] === 'boolean'
        ? [[id, { enabled: rule['enabled'] }] as const]
        : [],
    ),
  );
}

// oxlint-disable typescript/no-unsafe-type-assertion -- parameters are the user's axe objects, passed on as Storybook does
function axeSettings(
  doc: Document,
  parameters: Record<string, unknown>,
): { config: Spec; options: RunOptions; context: ContextSpec } {
  const a11y = settings(parameters);
  const config = (isRecord(a11y['config']) ? a11y['config'] : {}) as Spec;
  const options = (isRecord(a11y['options']) ? a11y['options'] : {}) as RunOptions;
  const rules = [...DISABLED_RULES, ...(config.rules ?? [])];
  // As in Storybook: with `runOnly`, rules the config turns off are turned off for the run too
  const disabled = Object.fromEntries(
    rules.flatMap((r) => (r.enabled === false ? [[r.id, { enabled: false }] as const] : [])),
  );
  const given = a11y['context'];
  const scoped = isRecord(given) && ('include' in given || 'exclude' in given);
  const include: ContextProp =
    scoped && given['include'] !== undefined
      ? (given['include'] as ContextProp)
      : !scoped && given !== undefined
        ? (given as ContextProp)
        : doc.body;
  const extra = scoped && Array.isArray(given['exclude']) ? (given['exclude'] as string[]) : [];
  const context: ContextSpec = { include, exclude: [...OWN_ELEMENTS, ...extra] };
  return {
    config: { ...config, rules },
    options: {
      ...options,
      rules: {
        ...(options.runOnly === undefined ? {} : disabled),
        ...ruleSwitches(a11y['rules']),
        ...options.rules,
      },
    },
    context,
  };
}
// oxlint-enable typescript/no-unsafe-type-assertion

async function runAxe(
  root: HTMLElement,
  parameters: Record<string, unknown>,
): Promise<A11yViolation[]> {
  const { default: axe } = await import('#vendor/axe.js');
  const { config, options, context } = axeSettings(root.ownerDocument, parameters);
  axe.reset();
  axe.configure(config);
  const results = await axe.run(context, options);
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
