/** What the tests of src/viewer.ts share: an element that scrolls, a viewer in it and what it reported. */
import { afterEach, beforeEach } from 'bun:test';

import { flush } from '../../../tests/dom';
import type { PdfError } from '../src/engine';
import { createViewer, type Viewer, type ViewerOptions, type ViewerState } from '../src/viewer';
import type { Fake } from './fakeEngine';

const CLASSES = {
  list: 'list',
  page: 'page',
  canvas: 'canvas',
  text: 'text',
  end: 'end',
  selecting: 'selecting',
  failed: 'failed',
  links: 'links',
  link: 'link',
};
const LABELS = {
  page: (page: number) => `Page ${page}`,
  failed: 'Not shown',
  retry: 'Again',
  link: (page: number) => `Go to page ${page}`,
};

type Stage = {
  scroller: HTMLElement;
  /** The viewer of the test; one that the test destroyed itself is taken out. */
  viewer: Viewer | undefined;
  states: ViewerState[];
  errors: PdfError[];
};

/** A window of a size, which happy-dom does not lay out by itself. */
export function sized(element: HTMLElement, width: number, height: number): void {
  Object.defineProperty(element, 'clientWidth', { value: width, configurable: true });
  Object.defineProperty(element, 'clientHeight', { value: height, configurable: true });
}

/** Call once in a test file, after `setupDom()`: each test gets a window of 800 × 600. */
export function viewerStage(): Stage {
  let scroller: HTMLElement | undefined;
  const stage: Stage = {
    // There is no document yet when a test file is read
    get scroller() {
      if (scroller === undefined) throw new Error('outside a test');
      return scroller;
    },
    set scroller(element) {
      scroller = element;
    },
    viewer: undefined,
    states: [],
    errors: [],
  };
  beforeEach(() => {
    stage.scroller = document.createElement('div');
    sized(stage.scroller, 800, 600);
    document.body.append(stage.scroller);
    [stage.states, stage.errors] = [[], []];
  });
  afterEach(() => {
    stage.viewer?.destroy();
    stage.viewer = undefined;
    stage.scroller.remove();
  });
  return stage;
}

export function lastState(stage: Stage): ViewerState {
  const last = stage.states.at(-1);
  if (last === undefined) throw new Error('no state yet');
  return last;
}

export async function openOn(
  stage: Stage,
  fake: Fake,
  options: Partial<ViewerOptions> = {},
): Promise<Viewer> {
  const viewer = createViewer(stage.scroller, {
    engine: fake.engine,
    source: 'report.pdf',
    page: 1,
    zoom: 1,
    classes: CLASSES,
    labels: LABELS,
    onState(next) {
      stage.states.push(next);
    },
    onError(error) {
      stage.errors.push(error);
    },
    ...options,
  });
  stage.viewer = viewer;
  await flush();
  return viewer;
}

export async function scrollOn(stage: Stage, top: number): Promise<void> {
  stage.scroller.scrollTop = top;
  stage.scroller.dispatchEvent(new Event('scroll'));
  await flush(40);
}

export const boxesOf = (stage: Stage): HTMLElement[] => [
  ...stage.scroller.querySelectorAll<HTMLElement>('.page'),
];
export const paintedOf = (stage: Stage): number[] =>
  boxesOf(stage)
    .filter((box) => box.querySelector('canvas') !== null)
    .map((box) => Number(box.dataset['page']));
export const sizeOf = (box: HTMLElement | undefined): string =>
  `${box?.style.width ?? ''} × ${box?.style.height ?? ''}`;
