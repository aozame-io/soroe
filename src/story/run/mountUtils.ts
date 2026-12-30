/**
 * Storybook's `mount` for play functions: rendering behind it, and the errors around it.
 *
 * Does a `play` function destructure `mount` from its argument? Then the story is not rendered
 * before `play`; `play` calls `mount()` itself. Ported from Storybook's `mount-utils.ts`
 * (`mountDestructured` / `getUsedProps`, itself modelled on Vitest's fixtures) so that the same
 * play functions behave the same way. See THIRD_PARTY_NOTICES.md.
 */
import type { PlayContext, RenderResult, StoryContext } from '../../shared/types';
import { playExtras } from '../testing/instrument';
import type { PreparedStory } from './compose';

/** Strips `//` and `/* *\/` comments. */
function stripComments(s: string): string {
  return s.replaceAll(/\/\/.*$/gmu, '').replaceAll(/\/\*[\s\S]*?\*\//gu, '');
}

/** Splits by top-level commas, ignoring commas nested in `{}` or `[]`. */
function splitByComma(s: string): string[] {
  const result: string[] = [];
  const stack: string[] = [];
  let start = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a comma counts only outside brackets
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    else if (ch === stack.at(-1)) stack.pop();
    else if (stack.length === 0 && ch === ',') {
      const token = s.slice(start, i).trim();
      if (token !== '') result.push(token);
      start = i + 1;
    }
  }
  const last = s.slice(start).trim();
  if (last !== '') result.push(last);
  return result;
}

const propNames = (list: string): string[] =>
  splitByComma(stripComments(list)).map((prop) => prop.replaceAll(/:.*|=.*/gu, '').trim());

const escapeRegex = (s: string): string => s.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

/**
 * Names destructured from the first argument, inline (`({ a, b }) => …`) or as the first
 * statement of the body (`(ctx) => { const { a } = ctx; … }`).
 */
export function getUsedProps(fn: (...args: never[]) => unknown): string[] {
  const match = /[^(]*\((?<args>[^)]+)\)(?:.*\{(?<body>[\s\S]+)\})?/u.exec(fn.toString());
  const args = match?.groups?.['args'];
  if (args === undefined) return [];
  const [firstArg] = splitByComma(args);
  if (firstArg === undefined) return [];
  const inline = /^\{(?<props>[\s\S]+)\}$/u.exec(firstArg)?.groups?.['props'];
  if (inline !== undefined) return propNames(inline);
  if (!/^[a-z_$][\w$]*$/iu.test(firstArg)) return [];
  const body = match?.groups?.['body']?.trim();
  const fromBody = new RegExp(
    String.raw`^(?:const|let|var)\s*\{(?<props>[^}]+)\}\s*=\s*${escapeRegex(firstArg)};`,
    'u',
  ).exec(body ?? '')?.groups?.['props'];
  return fromBody === undefined ? [] : propNames(fromBody);
}

export function mountDestructured(play?: (...args: never[]) => unknown): boolean {
  return play !== undefined && getUsedProps(play).includes('mount');
}

export type Mount = PlayContext['mount'];

/** `mount` for a `play` that does not destructure it: the story is already on screen. */
export const mountNotDestructured: Mount = () =>
  Promise.reject(
    new Error(
      'mount() can only be used when play destructures it from its first argument: `play: async ({ mount }) => { await mount(); }`',
    ),
  );

/** Thrown after a `play` that destructured `mount` but never called it. */
export class NoStoryMountedError extends Error {
  override name = 'NoStoryMountedError';
  constructor() {
    super(
      'play destructured `mount` but never called it, so the story was not rendered. Call `await mount()` in play.',
    );
  }
}

/**
 * Story rendering behind `mount`: `mount()` renders the story, `mount(ui)` renders `ui` inside the
 * story's decorators (Storybook's React renderer does the same). Remembers whether it ran.
 */
export function createMounter(
  prepared: PreparedStory,
  context: StoryContext,
  render: (storyFn: () => RenderResult, context: StoryContext) => Promise<void>,
  canvasElement: HTMLElement,
) {
  let mounted = false;
  let shown = prepared.unboundStoryFn;
  const renderStory = async (fn: (ctx: StoryContext) => RenderResult): Promise<void> => {
    shown = fn;
    await render(() => fn(context), context);
    mounted = true;
  };
  const mount: Mount = async (...ui: unknown[]) => {
    await renderStory(ui.length === 0 ? prepared.unboundStoryFn : prepared.decorate(() => ui[0]));
    const { canvas } = await playExtras(canvasElement);
    return canvas;
  };
  return {
    mount,
    /** Renders the story without building `canvas` (no `play`, or a `play` without `mount`). */
    renderStory: () => renderStory(prepared.unboundStoryFn),
    /** Renders what is mounted again, with other args or globals. */
    redraw: (next: StoryContext) => render(() => shown(next), next),
    get mounted(): boolean {
      return mounted;
    },
  };
}
