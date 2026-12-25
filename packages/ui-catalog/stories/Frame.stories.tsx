/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';
import { connectParent } from '@soroe/ui/frame';
import { Button, Frame, frameScript, Stack, useFrameLink, type FrameProps } from '@soroe/ui/preact';

import { useEffect, useMemo, useRef, useState } from '#jsx';

import { inEnglish } from './language';

import s from './frame.module.css';

/**
 * Another page inside this one: an `<iframe>` with a safe start, a size that fits, and words for when
 * the page is slow or does not come.
 *
 * - `title` says what is in it, for screen readers. It has to be given
 * - `src` is an address, `html` is HTML to show as a page of its own. HTML runs no scripts and cannot reach the page around it
 * - The page inside is in a sandbox. `sandbox` lists what it may do
 * - `fit` makes the frame as tall as the page inside; `ratio` keeps a shape; `pageWidth` shows a wide page smaller
 * - It loads when it comes near the screen. With a `poster` it loads only after a press
 * - `useFrameLink` and `connectParent` let the two pages call each other's functions
 */
const meta: Meta<FrameProps> = {
  title: 'Components/Frame',
  component: Frame,
  args: { title: 'A letter', height: 120 },
  argTypes: {
    link: { control: false },
    poster: { control: false },
    fallback: { control: false },
    onLoad: { control: false },
    onError: { control: false },
    onRetry: { control: false },
  },
};
export default meta;

const LETTER = `<!doctype html>
<body style="margin: 0; padding: 16px; font: 16px/1.6 system-ui, sans-serif; color: #1f2328; background: #fff">
  <h1 style="margin: 0 0 8px; font-size: 20px">Your order is on its way</h1>
  <p style="margin: 0 0 8px">It left our warehouse this morning and should arrive on Friday.</p>
  <p style="margin: 0">This text is a page of its own: its styles do not reach the app, and a script in it would not run.</p>
</body>`;

/** The page of the `Inside` story, which stands in for the page of another site. */
const INSIDE = './iframe.html?id=components-frame--inside&viewMode=story';
/** That page is part of this catalog and of its origin: a sandbox that lets it run as itself would not hold it. */
const OWN_PAGE = false;

/** HTML as a page of its own, as tall as it is. */
export const Default: StoryObj<FrameProps> = {
  args: { html: LETTER, fit: true },
  play: async ({ canvasElement }) => {
    const frame = canvasElement.querySelector('iframe');
    await expect(frame).toHaveAttribute('sandbox', 'allow-same-origin');
    await waitFor(() => expect(frame?.parentElement?.offsetHeight).toBeGreaterThan(130));
  },
};

/** With `ratio` the frame keeps its shape at any width, as a video or a map does. */
export const Ratio: StoryObj<FrameProps> = {
  args: { title: 'A page of this catalog', src: INSIDE, sandbox: OWN_PAGE, ratio: 16 / 9 },
  render: (args) => <Frame {...args} className={s['narrow']} />,
};

/**
 * With `fit` the frame follows the height of the page inside. A page of another origin tells its height
 * itself: it calls `connectParent` from `@soroe/ui/frame`. `minHeight` and `maxHeight` keep it in bounds.
 */
export const FitHeight: StoryObj<FrameProps> = {
  args: {
    title: 'A page that grows',
    src: INSIDE,
    sandbox: OWN_PAGE,
    fit: true,
    height: 160,
    maxHeight: 420,
  },
};

/** With `pageWidth` the page inside is laid out at that width and shown smaller where the frame is narrower. */
export const Smaller: StoryObj<FrameProps> = {
  args: {
    title: 'A wide page',
    src: INSIDE,
    sandbox: OWN_PAGE,
    pageWidth: 1280,
    ratio: 16 / 10,
  },
  render: (args) => <Frame {...args} className={s['narrow']} />,
};

/** With a `poster` nothing is loaded until the user asks for it. */
export const Poster: StoryObj<FrameProps> = {
  args: { title: 'the letter', html: LETTER, height: 180 },
  render: (args) => <Frame {...args} poster={<span className={s['poster']} />} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Load the letter' }));
    await waitFor(() => expect(canvasElement.querySelector('iframe')).toHaveFocus());
  }),
};

/**
 * A page that does not come in time (`timeout`) is said, with a new try. Here the frame waits for the
 * page inside to connect (`awaitLink`), which this HTML never does.
 */
export const Failed: StoryObj<FrameProps> = {
  args: { title: 'A page that does not answer', html: LETTER, awaitLink: true, timeout: 400 },
  play: inEnglish(async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('This page did not load.')).toBeVisible());
    await expect(canvas.getByRole('button', { name: 'Try again' })).toBeVisible();
  }),
};

/** What the page inside lets the page around call. */
type InsideMethods = { setCount: (count: number) => void };
/** What the page around lets the page inside call. */
type AroundMethods = { add: (by: number) => number };

/** A call that may stay without an answer here: a story that is left takes its frame along. */
async function quietly(call: Promise<unknown>): Promise<void> {
  try {
    await call;
  } catch {
    // An app would say that the other page did not answer
  }
}

function Linked(props: FrameProps) {
  const [count, setCount] = useState(0);
  const link = useFrameLink<InsideMethods, AroundMethods>({
    methods: {
      add: (by) => {
        setCount(count + by);
        return count + by;
      },
    },
    accepts: (name, args) => name === 'add' && typeof args[0] === 'number',
  });
  useEffect(() => {
    // Until the page inside is there, the call waits
    void quietly(link.remote.setCount(count));
  }, [link, count]);
  return (
    <Stack>
      <Stack row align="center">
        <Button onClick={() => setCount(count + 1)}>Add one out here</Button>
        <output>Out here: {count}</output>
      </Stack>
      <Frame {...props} link={link} />
    </Stack>
  );
}

/**
 * The two pages call each other's functions and get the answers. `useFrameLink` is the end of the page
 * around, `connectParent` the end of the page inside. Each end says who it listens to, and what it lets
 * the other call.
 */
export const Link: StoryObj<FrameProps> = {
  args: { title: 'A counter', src: INSIDE, sandbox: OWN_PAGE, fit: true, height: 160 },
  render: (args) => <Linked {...args} />,
  play: inEnglish(async ({ canvas, canvasElement, userEvent }) => {
    const inside = (): Document | null | undefined =>
      canvasElement.querySelector('iframe')?.contentDocument;
    await waitFor(() => expect(inside()?.body.textContent).toContain('In here: 0'), {
      timeout: 10_000,
    });
    await userEvent.click(canvas.getByRole('button', { name: 'Add one out here' }));
    await waitFor(() => expect(inside()?.body.textContent).toContain('In here: 1'));
    inside()?.querySelector<HTMLButtonElement>('[data-add]')?.click();
    await waitFor(() => expect(canvas.getByText('Out here: 3')).toBeVisible());
    await waitFor(() => expect(inside()?.body.textContent).toContain('In here: 3'));
  }),
};

/** The catalog stretches its page to the window. A page that is to be fitted is as tall as what is in it. */
function unstretch(from: HTMLElement | null): void {
  // oxlint-disable-next-line no-restricted-syntax -- walks from parent to parent up to the page
  for (let el = from; el !== null; el = el.parentElement) {
    el.style.height = 'auto';
    el.style.minHeight = '0';
  }
}

function InsidePage() {
  const [count, setCount] = useState(0);
  const [lines, setLines] = useState(1);
  const parent = useMemo(
    () =>
      connectParent<AroundMethods, InsideMethods>({
        // This catalog frames its own page. A real page names the site that may frame it
        origin: location.origin,
        methods: { setCount },
        accepts: (name, args) => name === 'setCount' && typeof args[0] === 'number',
      }),
    [],
  );
  useEffect(() => () => parent.close(), [parent]);
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => unstretch(pageRef.current), []);
  return (
    <div ref={pageRef} className={s['inside']}>
      <output>In here: {count}</output>
      <Stack row>
        <Button data-add onClick={() => void quietly(parent.remote.add(2))}>
          Add two in here
        </Button>
        <Button onClick={() => setLines(lines + 1)}>Add a line</Button>
      </Stack>
      {Array.from({ length: lines }, (_, index) => (
        <p key={index}>This page tells the page around it how tall it is.</p>
      ))}
    </div>
  );
}

/** The page inside the frames above. It is not in the sidebar. */
export const Inside: StoryObj<FrameProps> = {
  tags: ['!dev', '!autodocs', '!test'],
  render: () => <InsidePage />,
};

const NOTE = `<h1>Your order is on its way</h1>
<p>It left our warehouse this morning and should arrive on Friday.</p>`;
const NOTE_CSS = `
body { margin: 0; padding: var(--soroe-space-l); font: var(--soroe-text-m)/1.6 var(--soroe-font); color: var(--soroe-text); background: var(--soroe-surface); }
h1 { margin: 0 0 var(--soroe-space-s); font-size: var(--soroe-text-l); }
p { margin: 0; color: var(--soroe-text-muted); }`;

/**
 * `css` puts CSS into the page inside, and `theme` gives that page the colors and sizes of where the
 * frame is, as `--soroe-*` properties: this HTML has no colors of its own, and follows light and dark.
 */
export const Themed: StoryObj<FrameProps> = {
  args: { html: NOTE, css: NOTE_CSS, theme: true, fit: true },
  play: async ({ canvasElement }) => {
    const page = (): Document | null | undefined =>
      canvasElement.querySelector('iframe')?.contentDocument;
    await waitFor(() =>
      expect(page()?.querySelector('style[data-soroe-frame="theme"]')?.textContent).toContain(
        '--soroe-text:',
      ),
    );
    await expect(page()?.querySelector('style[data-soroe-frame="css"]')).not.toBeNull();
  },
};

/**
 * `scripts` runs functions in the page inside, each made by `frameScript` from a function written in
 * the app and its arguments. Here the HTML is an empty list, and a script fills it. Scripts run in
 * `html` only where `sandbox` lets them.
 */
export const Scripts: StoryObj<FrameProps> = {
  args: {
    title: 'A list filled by a script',
    html: '<ul id="drinks"></ul>',
    sandbox: ['allow-scripts'],
    css: 'body { font: 16px/1.6 system-ui, sans-serif; color: var(--soroe-text); }',
    theme: true,
    scripts: [
      frameScript(
        (drinks: string[]) => {
          drinks.forEach((drink) => {
            const item = document.createElement('li');
            item.textContent = drink;
            document.querySelector('#drinks')?.append(item);
          });
        },
        ['Tea', 'Coffee', 'Water'],
      ),
    ],
  },
};
