/**
 * The `$app/*` mocks are one set per document, so the inline stories of a docs page share them.
 * Ported from Storybook's `@storybook/sveltekit` (src/mocks/docs-isolation.ts, MIT): a docs page on
 * which one story sets the mocks and another one is shown stops with an error, instead of showing
 * every story with the setup of the story that ran last.
 */
import type { MockInstance } from '../../../../story/testing/spy';

type Render = { storyId: string; settingUp: boolean };

/** The stories on the docs page, by canvas (the same story can be shown twice). */
const renders = new Map<HTMLElement, Render>();
const page = { mocksSet: false, resetting: false };

/** Storybook's text, with short lines: a docs page shows it in a box that doesn't wrap. */
export class SvelteKitMocksSharedOnDocsPageError extends Error {
  constructor() {
    super(
      [
        "Inline stories can't set up SvelteKit mocks.",
        '',
        'To fix this, render the stories of this file in iframes. Add this',
        'to the meta (the default export):',
        '',
        '  parameters: { docs: { story: { inline: false } } }',
        '',
        'Inline stories render in one document, so they share the mocks of',
        '`$app/state`, `$app/navigation` and `$app/forms`. Every story would',
        'show the setup of the story that ran last, so soroe stops here.',
        'In an iframe, each story has its own mocks.',
        '',
        'A story sets up the mocks when its `beforeEach` sets `page`,',
        '`navigating` or `updated`, calls `setAfterNavigate()`, or',
        'configures a mock function such as `goto` or `formAction`.',
      ].join('\n'),
    );
    this.name = 'SvelteKitMocksSharedOnDocsPageError';
  }
}

function forget(canvas: HTMLElement): void {
  renders.delete(canvas);
  if (renders.size === 0) page.mocksSet = false;
}

function forgetRemoved(): void {
  [...renders.keys()].forEach((canvas) => {
    if (!canvas.isConnected) forget(canvas);
  });
}

const isSettingUp = (): boolean => [...renders.values()].some((r) => r.settingUp);

/**
 * A story of a docs page starts its setup (its `beforeEach` hooks run next). `mocksChanged`: a
 * value inside the mocks was written to, which the setters don't see (`page.data.user = ...`).
 * Returns what to call when the story is gone.
 */
export function beginDocsStory(
  storyId: string,
  canvas: HTMLElement,
  mocksChanged: boolean,
): () => void {
  forgetRemoved();
  const others = [...renders.values()].some((r) => r.storyId !== storyId);
  if (others && (page.mocksSet || (mocksChanged && isSettingUp())))
    throw new SvelteKitMocksSharedOnDocsPageError();
  renders.set(canvas, { storyId, settingUp: true });
  return () => {
    forget(canvas);
  };
}

/** The story is about to render: what sets the mocks from now on is the component or the reader. */
export function endDocsSetup(canvas: HTMLElement, mocksChanged: boolean): void {
  const render = renders.get(canvas);
  if (render?.settingUp !== true) return;
  if (mocksChanged) noteMockSet();
  render.settingUp = false;
}

/** Called whenever a mock is set or configured. Counts only during the setup of a docs page's story. */
export function noteMockSet(): void {
  forgetRemoved();
  if (page.resetting || !isSettingUp()) return;
  if (new Set([...renders.values()].map((r) => r.storyId)).size > 1)
    throw new SvelteKitMocksSharedOnDocsPageError();
  page.mocksSet = true;
}

/** Runs the framework's own reset, which sets the mocks too but isn't a story's setup. */
export function resetMocks(reset: () => void): void {
  page.resetting = true;
  try {
    reset();
  } finally {
    page.resetting = false;
  }
}

/** Notes when a story gives `mocks` an implementation (`mockResolvedValue` and the like included). */
export function noteConfiguration(...mocks: MockInstance[]): void {
  mocks.forEach((mock) => {
    (['mockImplementation', 'mockImplementationOnce', 'withImplementation'] as const).forEach(
      (method) => {
        const original: unknown = Reflect.get(mock, method);
        if (typeof original !== 'function') return;
        Reflect.set(mock, method, (...args: unknown[]): unknown => {
          noteMockSet();
          const result: unknown = Reflect.apply(original, mock, args);
          return result;
        });
      },
    );
  });
}
