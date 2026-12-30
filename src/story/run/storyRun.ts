/**
 * The steps of running a story as a test, shared by the story tests (./storyTest.ts) and
 * `Story.run()` of portable stories (./portable.ts): spies for action args, `play` with its whole
 * context, and the accessibility check.
 */
import { isRecord } from '../../shared/guards';
import type { Args, PlayContext, RendererModule, StoryContext } from '../../shared/types';
import { playExtras } from '../testing/instrument';
import { fn } from '../testing/spy';
import { a11yMode, checkA11y } from './a11y';
import type { PreparedStory } from './compose';
import { mountNotDestructured, type Mount } from './mountUtils';

function isFunction(v: unknown): v is (...args: never[]) => unknown {
  return typeof v === 'function';
}

/** A renderer comes in as a module namespace; check it instead of trusting it. */
export function toRenderer(value: unknown): RendererModule {
  const mod = isRecord(value) && isRecord(value['default']) ? value['default'] : value;
  if (!isRecord(mod) || !isFunction(mod['render']) || !isFunction(mod['unmount']))
    throw new TypeError('soroe: the renderer module must export render() and unmount()');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- render と unmount が関数であることは上で確かめた。引数の形はレンダラーの約束（RendererModule）に任せる
  return mod as RendererModule;
}

/** Action args without a value get a `fn()` spy, so `play` can assert that they were called. */
export function withSpies(prepared: PreparedStory): Args {
  const spies = Object.entries(prepared.argTypes).flatMap(([key, at]) =>
    at.action !== undefined && at.action !== false && prepared.initialArgs[key] === undefined
      ? [[key, fn().mockName(typeof at.action === 'string' ? at.action : key)] as const]
      : [],
  );
  return { ...prepared.initialArgs, ...Object.fromEntries(spies) };
}

class StepError extends Error {
  override name = 'StepError';
}

/** Runs `play`. `over` replaces parts of its context (what `Story.run()` / `play()` was given). */
export async function runPlayFunction(
  prepared: PreparedStory,
  context: StoryContext,
  mount: Mount,
  over: Partial<PlayContext> = {},
): Promise<void> {
  if (prepared.play === undefined) return;
  const steps: string[] = [];
  await prepared.play({
    ...context,
    ...(await playExtras(context.canvasElement)),
    mount: prepared.usesMount ? mount : mountNotDestructured,
    step: async (label, run) => {
      steps.push(label);
      try {
        await run();
      } catch (error) {
        // Only the innermost step names the failure; outer steps let it through as is.
        if (error instanceof StepError) throw error;
        const message = error instanceof Error ? error.message : String(error);
        throw new StepError(`play step "${steps.join(' › ')}" failed: ${message}`, {
          cause: error,
        });
      } finally {
        steps.pop();
      }
    },
    ...over,
  });
}

export async function checkAccessibility(
  prepared: PreparedStory,
  root: HTMLElement,
): Promise<void> {
  if (a11yMode(prepared.parameters) !== 'error') return;
  const { violations } = await checkA11y(root, prepared.parameters);
  if (violations.length === 0) return;
  const lines = violations.map(
    (v) => `  ${v.impact}: ${v.help} (${v.id}) at ${v.nodes.map((n) => n.target).join(', ')}`,
  );
  throw new Error(`accessibility violations:\n${lines.join('\n')}`);
}
