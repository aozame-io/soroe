/**
 * Accessibility checks with axe-core, run on the story's root after it rendered (and after `play`).
 * axe-core is imported on first use, so the catalog loads it only when the Accessibility panel is
 * open or a test checks a story.
 *
 * `parameters.a11y`, as in Storybook's a11y addon:
 * - `config` (`axe.configure()`), `options` (`axe.run()`, e.g. `runOnly`) and `context` (what to
 *   check: the page minus soroe's own elements by default)
 * - `rules`: `{ 'color-contrast': { enabled: false } }` to switch individual axe rules off
 *
 * (`test` and `disable` are read by soroe, which decides whether to call this.)
 */
import type { ContextProp, ContextSpec, Result, RunOptions, Spec } from 'axe-core';

import { loadAxe } from './axe';

/** One axe-core rule with the elements it was about, trimmed to what soroe's Accessibility panel shows. */
export type A11yViolation = {
  id: string;
  /** `''` for a rule that passed. */
  impact: string;
  help: string;
  helpUrl: string;
  nodes: { target: string; html: string }[];
};

/** The three tabs of the panel. `incomplete`: axe could not decide, so a person has to look. */
export type A11yResults = {
  violations: A11yViolation[];
  passes: A11yViolation[];
  incomplete: A11yViolation[];
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function settings(parameters: Record<string, unknown>): Record<string, unknown> {
  const { a11y } = parameters;
  return isRecord(a11y) ? a11y : {};
}

/** Rules Storybook's a11y addon turns off: a story is not a whole page. */
const DISABLED_RULES: NonNullable<Spec['rules']> = [{ id: 'region', enabled: false }];
/** soroe's own elements, which Storybook leaves out of the check too. */
const OWN_ELEMENTS = ['#docs-root', '#error-display', '#storybook-highlights-root'];

/** `rules: { id: { enabled } }` (soroe's shorthand) as axe run options. */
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

const trimmed = (results: Result[], impact: string): A11yViolation[] =>
  results.map((r) => ({
    id: r.id,
    impact: r.impact ?? impact,
    help: r.help,
    helpUrl: r.helpUrl,
    nodes: r.nodes.map((n) => ({ target: n.target.join(' '), html: n.html })),
  }));

/** Runs axe on the page of `root` with the story's `parameters.a11y`. One run at a time (soroe queues them). */
export async function runAxe(
  root: HTMLElement,
  parameters: Record<string, unknown>,
): Promise<A11yResults> {
  const axe = await loadAxe();
  const { config, options, context } = axeSettings(root.ownerDocument, parameters);
  axe.reset();
  axe.configure(config);
  const results = await axe.run(context, options);
  return {
    violations: trimmed(results.violations, 'minor'),
    passes: trimmed(results.passes, ''),
    incomplete: trimmed(results.incomplete, 'minor'),
  };
}
