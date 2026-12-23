/** The docs page of a flow: the diagram, with the real stories in its boxes. Plain DOM, for every renderer. */
import { indexEntries, navigate, storyFrame } from '@soroe/soroe/preview-api';

import { h, svg } from './dom';
import { type Flow, onPath, readFlow, type Screen, type ScreenStory } from './flow';
import { type Box, DIAMOND, layoutFlow, scaleOf } from './layout';
import { t, uiLanguage } from './texts';

import css from './page.module.css';

const cls = (...names: string[]): string => names.map((n) => css[n] ?? '').join(' ');

function button(text: string, onClick: () => void, label = text): HTMLButtonElement {
  const el = h('button', { type: 'button', class: cls('button'), 'aria-label': label }, text);
  el.addEventListener('click', onClick);
  return el;
}

/** Shows the story in the catalog; with a modifier key, or without the catalog, it is a plain link. */
function openStory(link: HTMLAnchorElement, id: () => string): void {
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || globalThis.parent === globalThis.window) return;
    e.preventDefault();
    navigate({ storyId: id() });
  });
}

function place(el: HTMLElement, { x, y, width, height }: Box): HTMLElement {
  Object.assign(el.style, {
    left: `${String(x)}px`,
    top: `${String(y)}px`,
    width: `${String(width)}px`,
    height: `${String(height)}px`,
  });
  return el;
}

const emptyFrame = (text: string): HTMLElement =>
  h('div', { class: cls('frame', 'is-empty') }, h('p', {}, text));

/** The story of a screen in a window of its own size, made smaller. A click opens the story. */
function smallScreen({ label, size }: Screen, { id, until }: ScreenStory): HTMLElement {
  const frame = storyFrame(id, { until });
  frame.title = label;
  frame.tabIndex = -1;
  Object.assign(frame.style, {
    width: `${String(size.width)}px`,
    height: `${String(size.height)}px`,
    transform: `scale(${String(scaleOf(size))})`,
  });
  const cover = h('a', {
    class: cls('cover'),
    href: `./?path=/story/${id}`,
    target: '_top',
    tabindex: '-1',
    'aria-hidden': 'true',
  });
  openStory(cover, () => id);
  return h('div', { class: cls('frame') }, frame, cover);
}

function decisionBox(label: string): HTMLElement {
  const { width, height } = DIAMOND;
  const shape = svg('path', {
    class: cls('diamond'),
    d: `M0 ${String(height / 2)}l${String(width / 2)} -${String(height / 2)} ${String(width / 2)} ${String(height / 2)} -${String(width / 2)} ${String(height / 2)}z`,
  });
  const back = svg(
    'svg',
    { width: String(width), height: String(height), 'aria-hidden': 'true' },
    shape,
  );
  return h('div', { class: cls('box', 'decision') }, back, h('p', {}, label));
}

function screenBox(screen: Screen, names: ReadonlyMap<string, string>): HTMLElement {
  if (screen.decision) return decisionBox(screen.label);
  const [first] = screen.stories;
  if (first === undefined)
    return h(
      'div',
      { class: cls('box') },
      h('div', { class: cls('head') }, h('span', { class: cls('name') }, screen.label)),
      emptyFrame(screen.noStoryReason ?? t('No story yet')),
    );

  const link = h('a', { class: cls('name'), target: '_top' }, screen.label);
  const body = h('div', { class: cls('body') });
  let shown = first.id;
  const show = (story: ScreenStory): void => {
    const { id } = story;
    shown = id;
    link.href = `./?path=/story/${id}`;
    body.replaceChildren(
      names.has(id)
        ? smallScreen(screen, story)
        : emptyFrame(t('There is no story "{id}"', { id })),
    );
  };
  openStory(link, () => shown);
  show(first);

  let pick: HTMLSelectElement | undefined;
  if (screen.stories.length > 1) {
    const options = screen.stories.map((s) =>
      h('option', { value: s.id }, s.label ?? names.get(s.id) ?? s.id),
    );
    pick = h(
      'select',
      { class: cls('pick'), 'aria-label': t('Story of {screen}', { screen: screen.label }) },
      ...options,
    );
    pick.addEventListener('change', (e) => {
      if (!(e.currentTarget instanceof HTMLSelectElement)) return;
      show(screen.stories[e.currentTarget.selectedIndex] ?? first);
    });
  }
  return h('div', { class: cls('box') }, h('div', { class: cls('head') }, link, pick), body);
}

/** Every arrow in words: for screen readers, and for a flow too large to follow with the eyes. */
function moveList(flow: Flow): HTMLElement {
  const label = new Map(flow.screens.map((s) => [s.id, s.label]));
  const items = flow.moves.map((m) => {
    const ends = { from: label.get(m.source) ?? '', to: label.get(m.target) ?? '' };
    return h(
      'li',
      {},
      m.label === ''
        ? t('{from} to {to}', ends)
        : t('{from} to {to}: {label}', { ...ends, label: m.label }),
    );
  });
  return h(
    'details',
    { class: cls('list'), lang: uiLanguage() },
    h('summary', {}, t('Moves as a list')),
    h('ul', {}, ...items),
  );
}

const ARROW = 'soroe-flow-arrow';
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2;
const READABLE = 0.75;

/** The map in its scrolling window, and the buttons that zoom it. */
function zoomable(map: HTMLElement, size: { width: number; height: number }) {
  const sized = h('div', { class: cls('sized') }, map);
  const view = h(
    'div',
    { class: cls('view'), tabindex: '0', role: 'region', 'aria-label': t('Screen flow') },
    sized,
  );
  let zoom = 1;
  // Until a zoom is chosen: as much of the width as leaves the words readable
  let fits = true;
  const percent = h('span', { class: cls('percent') });
  const draw = (next: number): void => {
    zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    map.style.transform = `scale(${String(zoom)})`;
    sized.style.width = `${String(size.width * zoom)}px`;
    sized.style.height = `${String(size.height * zoom)}px`;
    percent.textContent = `${String(Math.round(zoom * 100))}%`;
  };
  const whole = (): number => Math.min(1, view.clientWidth / size.width);
  const fit = (): void => {
    fits = false;
    draw(whole());
  };
  const by = (factor: number) => (): void => {
    fits = false;
    draw(zoom * factor);
  };
  draw(1);
  new ResizeObserver(() => {
    if (fits && view.clientWidth > 0) draw(Math.max(READABLE, whole()));
  }).observe(view);
  const buttons = h(
    'div',
    { class: cls('group'), role: 'group', 'aria-label': t('Zoom') },
    button('−', by(1 / 1.25), t('Zoom out')),
    percent,
    button('+', by(1.25), t('Zoom in')),
    button(t('Fit'), fit),
  );
  return { view, buttons };
}

/** The picture of a flow with its buttons, and the list of its moves. */
export function diagram(flow: Flow): HTMLElement[] {
  const names = new Map(
    indexEntries()
      .filter((e) => e.type === 'story')
      .map((e) => [e.id, e.name]),
  );
  const { width, height, boxes, lines } = layoutFlow(flow);
  const hasStory = new Set(
    flow.screens
      .filter((s) => s.decision || s.stories.some((story) => names.has(story.id)))
      .map((s) => s.id),
  );

  const screens = new Map<string, HTMLElement>();
  for (const s of flow.screens) {
    const box = boxes.get(s.id);
    if (box !== undefined) screens.set(s.id, place(screenBox(s, names), box));
  }
  const moves = new Map<string, Element[]>();
  for (const m of flow.moves) {
    const line = lines.get(m.id);
    if (line === undefined) continue;
    const planned = !hasStory.has(m.source) || !hasStory.has(m.target);
    const path = svg('path', {
      d: line.path,
      class: planned ? cls('line', 'is-planned') : cls('line'),
      'marker-end': `url(#${ARROW})`,
    });
    const label = h('span', { class: cls('label') }, m.label);
    label.style.left = `${String(line.label.x)}px`;
    label.style.top = `${String(line.label.y)}px`;
    moves.set(m.id, m.label === '' ? [path] : [path, label]);
  }
  const drawn = [...moves.values()].flat();
  const lineLayer = svg(
    'svg',
    { class: cls('lines'), width: String(width), height: String(height), 'aria-hidden': 'true' },
    svg(
      'marker',
      {
        id: ARROW,
        viewBox: '0 0 8 8',
        refX: '7',
        refY: '4',
        markerWidth: '7',
        markerHeight: '7',
        orient: 'auto',
      },
      svg('path', { d: 'M0 0L8 4L0 8z', class: cls('arrow') }),
    ),
    ...drawn.filter((el) => el instanceof SVGElement),
  );
  const labels = drawn.filter((el) => el instanceof HTMLElement);
  for (const el of labels) el.setAttribute('aria-hidden', 'true'); // the list has them in words
  const map = h('div', { class: cls('map') }, lineLayer, ...screens.values(), ...labels);
  Object.assign(map.style, { width: `${String(width)}px`, height: `${String(height)}px` });

  const { view, buttons } = zoomable(map, { width, height });
  const bar = h('div', { class: cls('bar'), lang: uiLanguage() }, buttons);
  if (flow.scenarios.length > 0) bar.prepend(scenarioButtons(flow, screens, moves));
  return [bar, view, moveList(flow)];
}

/** Picks a scenario: what it does not pass is dimmed. */
function scenarioButtons(
  flow: Flow,
  screens: ReadonlyMap<string, Element>,
  moves: ReadonlyMap<string, Element[]>,
): HTMLElement {
  const dim = (el: Element, off: boolean): void => {
    el.classList.toggle(cls('is-off'), off);
  };
  const choices: { el: HTMLButtonElement; id: string | undefined }[] = [];
  const choose = (scenario: string | undefined): void => {
    for (const { el, id } of choices) el.setAttribute('aria-pressed', String(id === scenario));
    const path = scenario === undefined ? undefined : onPath(flow, scenario);
    for (const [id, el] of screens) dim(el, path !== undefined && !path.screens.has(id));
    for (const [id, els] of moves)
      for (const el of els) dim(el, path !== undefined && !path.moves.has(id));
  };
  const choice = (id: string | undefined, text: string): HTMLButtonElement => {
    const el = button(text, () => {
      choose(id);
    });
    choices.push({ el, id });
    return el;
  };
  const group = h(
    'div',
    { class: cls('group'), role: 'group', 'aria-label': t('Scenario') },
    choice(undefined, t('All')),
    ...flow.scenarios.map((s) => choice(s.id, s.label)),
  );
  choose(undefined);
  return group;
}

/** The page of a `*.flow.json` file (its content), as `parameters.docs.page` wants it. */
export function flowPage(file: unknown): HTMLElement {
  const flow = readFlow(file);
  return h(
    'div',
    { class: `sb-unstyled ${cls('flow')}` },
    h('h1', { class: cls('title') }, flow.title.split('/').findLast((p) => p !== '') ?? ''),
    ...(flow.screens.length === 0
      ? [h('p', { lang: uiLanguage() }, t('This flow has no screens yet.'))]
      : diagram(flow)),
  );
}
