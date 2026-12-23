/** An engine that reads no PDF: pages of given sizes, and a record of what the viewer asked of it. */
import type { PdfEngine, PdfFile, PdfLink, PdfPage, PdfSource, PdfTask } from '../src/engine';
import type { PageSize } from '../src/layout';

export type Fake = {
  engine: PdfEngine;
  /** Every page that was painted, by its number, in order. */
  drawn: number[];
  /** The page and the scale of each painting. */
  scales: [page: number, scale: number][];
  released: number[];
  cancelled: number[];
  opened: PdfSource[];
  closed: number;
  /** Lets the file arrive, for an engine made with `held`. */
  arrive: () => void;
};

type Options = {
  /** The file does not arrive until `arrive()`. */
  held?: boolean;
  /** Opening fails with this. */
  fails?: unknown;
  /** Painting these pages fails. */
  broken?: readonly number[];
  /** Painting never ends: the pages stay as they are. */
  slow?: boolean;
  bytes?: Uint8Array;
  /** What a page says, by its number. Left out, `Text of page 3`. */
  words?: (page: number) => string;
  /** The links of a page, by its number. */
  links?: (page: number) => PdfLink[];
};

/** Painting that never ends. */
const NEVER = new Promise<void>(() => {
  // Nothing calls back
});

/** Work that is done a moment later, as an engine's is. */
async function soon(work: () => void): Promise<void> {
  await Promise.resolve();
  work();
}

export function fakeEngine(sizes: readonly PageSize[], options: Options = {}): Fake {
  const { promise: gate, resolve: arrive } = Promise.withResolvers<undefined>();
  if (options.held !== true) arrive(undefined);
  const fake: Fake = {
    engine: { open: () => ({ promise: Promise.reject(new Error('not set up')), cancel() {} }) },
    drawn: [],
    scales: [],
    released: [],
    cancelled: [],
    opened: [],
    closed: 0,
    arrive: () => {
      arrive(undefined);
    },
  };
  const task = (number: number, work: () => void): PdfTask => ({
    promise: options.slow === true ? NEVER : soon(work),
    cancel() {
      fake.cancelled.push(number);
    },
  });
  const wordsOf = (number: number): string => options.words?.(number) ?? `Text of page ${number}`;
  const pageOf = (number: number, size: PageSize): PdfPage => ({
    ...size,
    draw(canvas, { scale, pixelRatio }) {
      return task(number, () => {
        if (options.broken?.includes(number) === true) throw new Error('cannot paint');
        canvas.width = Math.floor(size.width * scale * pixelRatio);
        canvas.height = Math.floor(size.height * scale * pixelRatio);
        fake.drawn.push(number);
        fake.scales.push([number, scale]);
      });
    },
    text(container) {
      return task(number, () => {
        const span = container.ownerDocument.createElement('span');
        span.textContent = wordsOf(number);
        container.append(span);
      });
    },
    links: () => Promise.resolve(options.links?.(number) ?? []),
    release() {
      fake.released.push(number);
    },
  });
  const file: PdfFile = {
    pages: sizes.length,
    page: (number) => Promise.resolve(pageOf(number, sizes[number - 1] ?? { width: 0, height: 0 })),
    text: (number) => Promise.resolve(wordsOf(number)),
    data: () => Promise.resolve(options.bytes ?? new Uint8Array([37, 80, 68, 70])),
    close() {
      fake.closed += 1;
    },
  };
  fake.engine = {
    open(source, { onProgress }) {
      fake.opened.push(source);
      return {
        promise: (async () => {
          await gate;
          // oxlint-disable-next-line typescript/only-throw-error -- an engine throws what it likes: the viewer has to take it
          if (options.fails !== undefined) throw options.fails;
          onProgress?.(0.5);
          return file;
        })(),
        cancel() {
          fake.cancelled.push(0);
        },
      };
    },
  };
  return fake;
}

/** `count` sheets of A4 at 100%: 794 × 1123 CSS pixels. */
export const a4 = (count: number): PageSize[] =>
  Array.from({ length: count }, () => ({ width: 794, height: 1123 }));
