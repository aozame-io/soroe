/** The zoom of the toolbar: a viewport starts as large as fits, and the zoom goes on from there. */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { flush, pick, setupDom, toolSelectOf } from '../../support/dom';
import { $, bootManager, entry, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript());

/** The room inside the canvas, as the tests lay it out: happy-dom has no layout. */
const room = { w: 800, h: 437 };
let resized: () => void = () => undefined;

const tool = (name: string): HTMLElement => $(`.soroe-toolbar button[title^="${name}"]`);
const shown = (): string => tool('Zoom out').nextElementSibling?.textContent ?? '';
const colored = (): string[] =>
  ['Zoom in', 'Zoom out'].filter((name) => 'on' in tool(name).dataset);
const wrap = (): string => {
  const { width, height } = $('.soroe-frame-wrap').style;
  return `${width} ${height}`;
};

beforeAll(async () => {
  globalThis.ResizeObserver = class {
    readonly #tell: () => void;
    constructor(onResize: ResizeObserverCallback) {
      this.#tell = () => onResize([], this);
    }
    observe(el: Element): void {
      if (el === $('.soroe-canvas')) resized = this.#tell;
    }
    unobserve = (): void => undefined;
    disconnect = (): void => undefined;
  };
  await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary')],
  });
  Object.defineProperties($('.soroe-canvas'), {
    offsetWidth: { get: () => room.w },
    offsetHeight: { get: () => room.h },
  });
});

beforeEach(async () => {
  Object.assign(room, { w: 800, h: 437 });
  pick(toolSelectOf('Viewport'), '');
  tool('Reset zoom').click();
  await flush();
});

test('a device without its frame starts at the scale at which it is seen whole', () => {
  expect(shown()).toBe('100%');
  expect(colored()).toEqual([]);
  pick(toolSelectOf('Viewport'), 'iphone17');
  // 437 of 874
  expect(wrap()).toBe('201px 437px');
  expect($('.soroe-iframe').style.width).toBe('402px');
  expect(shown()).toBe('50%');
  expect(colored()).toEqual(['Zoom out']);
  // Never larger than life
  Object.assign(room, { w: 4000, h: 4000 });
  resized();
  expect(shown()).toBe('100%');
  expect(wrap()).toBe('402px 874px');
});

test('the zoom goes on from the fitted scale, stops at 100%, and stays when the canvas changes', () => {
  pick(toolSelectOf('Viewport'), 'iphone17');
  const steps = ['63%', '79%', '99%', '100%', '125%'].map((expected) => {
    tool('Zoom in').click();
    return [shown(), expected];
  });
  expect(steps.map(([got]) => got)).toEqual(steps.map(([, expected]) => expected));
  expect(colored()).toEqual(['Zoom in']);
  room.h = 300;
  resized();
  expect(shown()).toBe('125%');
  tool('Fit into the canvas').click();
  expect(shown()).toBe('34%');
});

test('another viewport fits again; the same one as a custom size keeps the zoom', () => {
  pick(toolSelectOf('Viewport'), 'iphone17');
  tool('Zoom in').click();
  pick(toolSelectOf('Viewport'), 'free');
  expect(shown()).toBe('63%');
  pick(toolSelectOf('Viewport'), 'ipadpro11m4');
  expect(shown()).toBe('36%');
  tool('Zoom in').click();
  pick(toolSelectOf('Viewport'), '');
  expect(shown()).toBe('100%');
  expect(tool('Reset zoom').getAttribute('aria-label')).toBe('Reset zoom: 100%');
});

test('zooming out of a screen that is already tiny does not make it larger', () => {
  room.h = 87.4;
  pick(toolSelectOf('Viewport'), 'iphone17');
  expect(shown()).toBe('10%');
  tool('Zoom out').click();
  expect(shown()).toBe('10%');
});
