/** The diagram of what a component's play functions do, at the end of its docs page. */
import { walkPlay } from '@soroe/soroe/preview-api';

import { watchActions } from './actions';
import { h } from './dom';
import type { ScreenSize } from './flow';
import { lookOf } from './look';
import { diagram } from './page';
import { flowOfPlays, type Play, type Stop } from './plays';
import { t, uiLanguage } from './texts';

import css from './interactions.module.css';

type Story = { id: string; name: string };

const PHONE: ScreenSize = { width: 390, height: 720 };
const LOWEST = 120;
/** Around the story in its window. */
const SPACE = 32;

/** `parameters.flow`: `{ disable: true }`, or the window of the screens (`{ screen: { width, height } }`). */
type Settings = { disable: boolean; width: number; height: number | undefined };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const pixels = (v: unknown): number | undefined => (typeof v === 'number' && v > 0 ? v : undefined);

function settingsOf(parameter: unknown): Settings {
  const { disable, screen }: Record<string, unknown> = isRecord(parameter) ? parameter : {};
  const { width, height }: Record<string, unknown> = isRecord(screen) ? screen : {};
  return {
    disable: disable === true,
    width: pixels(width) ?? PHONE.width,
    height: pixels(height),
  };
}

/** How high the page is, without the empty rest of the window. Something over the page needs all of it. */
function heightOf({ body }: Document): number {
  const [root, ...others] = [...body.children]
    .filter((el) => el.id === 'storybook-root' || el.getClientRects().length > 0)
    .toSorted((a, b) => Number(b.id === 'storybook-root') - Number(a.id === 'storybook-root'));
  if (root === undefined || others.length > 0) return PHONE.height;
  const boxes = [...root.children].map((el) => el.getBoundingClientRect());
  const top = Math.min(...boxes.map((b) => b.top));
  const bottom = Math.max(...boxes.map((b) => b.bottom));
  const height = Math.ceil(bottom - top) + SPACE;
  return Math.min(PHONE.height, Math.max(LOWEST, Number.isFinite(height) ? height : 0));
}

/** Plays a story out of sight and notes the page at every stop. */
async function playOne(
  place: HTMLElement,
  { id, name }: Story,
  settings: Settings,
): Promise<{ play: Play; height: number; error: string | undefined }> {
  const frame = h('iframe', { class: css['walk'] ?? '', tabindex: '-1', 'aria-hidden': 'true' });
  frame.width = String(settings.width);
  frame.height = String(settings.height ?? PHONE.height);
  place.append(frame);
  const stops: Stop[] = [];
  let height = LOWEST;
  let actions: ReturnType<typeof watchActions> | undefined;
  const end = await walkPlay(frame, id, ({ done, document: page }) => {
    actions ??= watchActions(page);
    const [label, words] = [done.at(-1) ?? '', actions.take()];
    stops.push({ until: done.length, label, look: lookOf(page), words });
    height = Math.max(height, heightOf(page));
  });
  frame.remove();
  const error = end.status === 'passed' ? undefined : end.error;
  return { play: { id, name, stops }, height, error };
}

/** The first line says what failed; Testing Library puts the whole page below it. */
const problem = (story: string, error: string): HTMLElement =>
  h(
    'p',
    { class: css['problem'] ?? '', lang: uiLanguage() },
    t('“{story}” did not play to its end: {error}', {
      story,
      error: error.split('\n', 1)[0] ?? '',
    }),
  );

async function draw(section: HTMLElement, stories: Story[], settings: Settings): Promise<void> {
  // They wait for each other: two at once would take each other's focus
  const played = await Promise.all(stories.map((story) => playOne(section, story, settings)));
  const height = settings.height ?? Math.max(...played.map((p) => p.height));
  const plays = played.map((p) => p.play);
  const flow = flowOfPlays(
    plays,
    { width: settings.width, height },
    {
      title: t('Interaction flow'),
      start: t('Start'),
      screen: (n) => t('Screen {n}', { n: String(n) }),
    },
  );
  // What comes after the failure is missing from the diagram
  const problems = played.flatMap(({ play, error }) =>
    error === undefined ? [] : [problem(play.name, error)],
  );
  if (flow === undefined && problems.length === 0) section.remove();
  else
    section
      .querySelector('[role="status"]')
      ?.replaceWith(...problems, ...(flow === undefined ? [] : diagram(flow)));
}

/** Plays and draws once the reader gets there. */
export function addInteractionFlow(stories: Story[], parameter: unknown): void {
  const settings = settingsOf(parameter);
  const page = document.querySelector('#docs-root article');
  if (settings.disable || page === null) return;
  const section = h(
    'section',
    { class: css['section'] ?? '' },
    h('h2', { id: 'interaction-flow', lang: uiLanguage() }, t('Interaction flow')),
    h(
      'p',
      { role: 'status', class: css['status'] ?? '', lang: uiLanguage() },
      t('Playing the interactions…'),
    ),
  );
  page.append(section);
  const seen = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    seen.disconnect();
    void draw(section, stories, settings);
  });
  seen.observe(section);
}
