// oxlint-disable-next-line typescript/triple-slash-reference -- 型だけの宣言ファイルで、import する名前が無い
/// <reference path="./pdfjsWorker.d.ts" />
/**
 * pdf.js (`pdfjs-dist`, which the app installs) as the engine of the viewer. It is loaded when the
 * first viewer opens a file, not with the app.
 *
 * Only its reading and painting are used: no form fields, no annotation layer and no scripting
 * sandbox are ever set up, so a script inside a PDF has nothing that would run it.
 */
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, PDFWorker } from 'pdfjs-dist';

import {
  PdfError,
  type PdfEngine,
  type PdfErrorKind,
  type PdfFile,
  type PdfOpenOptions,
  type PdfPage,
  type PdfSource,
  type PdfTask,
} from './engine';
import { linksOf } from './pdfjsLinks';

/** Loaded when it is first needed, so an app that shows no PDF does not carry it. */
const pdfjsModule = () => import('pdfjs-dist');
type Pdfjs = Awaited<ReturnType<typeof pdfjsModule>>;

export type PdfjsOptions = {
  /**
   * The address of pdf.js's worker script (`pdfjs-dist/build/pdf.worker.min.mjs`). Left out, the file is
   * read on the thread of the page, which stands still meanwhile for a large file.
   */
  worker?: string | undefined;
  /**
   * The address of a folder with pdf.js's data: its `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/`.
   * Japanese, Chinese and Korean text needs `cmaps/`; a file without its fonts needs `standard_fonts/`.
   */
  assets?: string | undefined;
};

const absolute = (url: string): string => new URL(url, document.baseURI).href;

/** What goes wrong when a task is given up: not a failure. */
const GIVEN_UP = new Set(['RenderingCancelledException', 'AbortException']);

const nameOf = (error: unknown): string =>
  typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : '';

/** What the viewer says about an error of pdf.js. */
export function kindOf(error: unknown): PdfErrorKind {
  const name = nameOf(error);
  if (name === 'PasswordException') return 'password';
  if (name === 'InvalidPDFException') return 'invalid';
  if (name === 'ResponseException') {
    const status =
      typeof error === 'object' && error !== null && 'status' in error ? error.status : 0;
    return status === 404 || status === 410 ? 'missing' : 'network';
  }
  // What `fetch` throws when nothing answers
  return name === 'TypeError' ? 'network' : 'unknown';
}

/** Runs to the end or is given up; only a real failure rejects. */
async function finished(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch (error) {
    if (!GIVEN_UP.has(nameOf(error))) throw error;
  }
}

function taskOf(promise: Promise<unknown>, cancel: () => void): PdfTask {
  return {
    promise: finished(promise),
    cancel,
  };
}

/** A file that is being read or was read, and the reader pdf.js made for it. */
type Reading = { task: PDFDocumentLoadingTask; worker: PDFWorker };

/**
 * Gives a file up, opened or not. In a worker the reading stops at once, and so does the download.
 * On the thread of the page (no worker, or one that could not start) the opening comes to its end
 * first: pdf.js's reading throws when its file goes away under it, to nobody, which in a worker is
 * unseen and on the page is an error that no one waits for.
 */
async function shut({ task, worker }: Reading): Promise<void> {
  const apart = typeof Worker === 'function' && worker.port instanceof Worker;
  if (!apart) {
    try {
      await task.promise;
    } catch {
      // It did not open: there is only the reading to end
    }
  }
  await task.destroy();
  worker.destroy();
}

function pageOf(pdfjs: Pdfjs, file: PDFDocumentProxy, page: PDFPageProxy): PdfPage {
  const css = pdfjs.PixelsPerInch.PDF_TO_CSS_UNITS;
  const { width, height } = page.getViewport({ scale: css });
  return {
    width,
    height,
    draw(canvas, { scale, pixelRatio }) {
      const viewport = page.getViewport({ scale: scale * css });
      canvas.width = Math.max(1, Math.floor(viewport.width * pixelRatio));
      canvas.height = Math.max(1, Math.floor(viewport.height * pixelRatio));
      const task = page.render({
        canvas,
        viewport,
        transform: [canvas.width / viewport.width, 0, 0, canvas.height / viewport.height, 0, 0],
      });
      return taskOf(task.promise, () => {
        task.cancel();
      });
    },
    text(container, { scale }) {
      const viewport = page.getViewport({ scale: scale * css });
      // What pdf.js's own viewer sets on the page: the text is placed and sized by these
      container.style.setProperty('--total-scale-factor', String(viewport.scale));
      container.style.setProperty('--scale-round-x', '1px');
      container.style.setProperty('--scale-round-y', '1px');
      const layer = new pdfjs.TextLayer({
        textContentSource: page.streamTextContent(),
        container,
        viewport,
      });
      return taskOf(layer.render(), () => {
        layer.cancel();
      });
    },
    links: () => linksOf(file, page, css),
    release() {
      page.cleanup();
    },
  };
}

function fileOf(pdfjs: Pdfjs, reading: Reading, file: PDFDocumentProxy): PdfFile {
  return {
    pages: file.numPages,
    page: async (number) => pageOf(pdfjs, file, await file.getPage(number)),
    async text(number) {
      const page = await file.getPage(number);
      const { items } = await page.getTextContent();
      // The same pieces, in the same order, as the text layer writes: marked content has no text
      return items
        .map((item) => ('str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : ''))
        .join('');
    },
    data: () => file.getData(),
    close() {
      void shut(reading);
    },
  };
}

/** pdf.js takes the bytes it is given for itself: it gets a copy, and the app keeps its own. */
async function bytesOf(source: Uint8Array | ArrayBuffer | Blob): Promise<Uint8Array> {
  // A typed array made from another is a copy; one made from a buffer would only look at it
  if (source instanceof Uint8Array) return new Uint8Array(source);
  const buffer = source instanceof Blob ? await source.arrayBuffer() : source;
  return new Uint8Array(new Uint8Array(buffer));
}

/** pdf.js, with its worker where the app serves one. */
async function load({ worker }: PdfjsOptions): Promise<Pdfjs> {
  try {
    const pdfjs = await pdfjsModule();
    const options = pdfjs.GlobalWorkerOptions;
    if (worker !== undefined) options.workerSrc = absolute(worker);
    // An app that set pdf.js up itself keeps its worker. Else pdf.js reads on this thread, with the
    // worker's script as a part of the app
    else if (options.workerSrc === '' && options.workerPort === null)
      globalThis.pdfjsWorker ??= await import('pdfjs-dist/build/pdf.worker.min.mjs');
    return pdfjs;
  } catch (error) {
    throw new PdfError('engine', error);
  }
}

async function open(
  pdfjs: Pdfjs,
  source: PdfSource,
  { assets }: PdfjsOptions,
  { password, withCredentials, onProgress }: PdfOpenOptions,
  started: (reading: Reading) => void,
): Promise<PdfFile> {
  const folder =
    assets === undefined ? undefined : absolute(assets.endsWith('/') ? assets : `${assets}/`);
  const from =
    typeof source === 'string' || source instanceof URL
      ? { url: absolute(String(source)) }
      : { data: await bytesOf(source) };
  // The reader of this file. It is made here and not by pdf.js, to see where it runs (`shut`)
  const worker = pdfjs.PDFWorker.create({
    port: pdfjs.GlobalWorkerOptions.workerPort ?? undefined,
  });
  const task = pdfjs.getDocument({
    ...from,
    worker,
    ...(password === undefined ? {} : { password }),
    ...(withCredentials === undefined ? {} : { withCredentials }),
    ...(folder === undefined
      ? {}
      : {
          cMapUrl: `${folder}cmaps/`,
          cMapPacked: true,
          standardFontDataUrl: `${folder}standard_fonts/`,
          wasmUrl: `${folder}wasm/`,
          iccUrl: `${folder}iccs/`,
        }),
    // Forms that are programs (XFA) are not drawn
    enableXfa: false,
  });
  const reading = { task, worker };
  started(reading);
  task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
    if (total > 0) onProgress?.(Math.min(1, loaded / total));
  };
  try {
    return fileOf(pdfjs, reading, await task.promise);
  } catch (error) {
    throw new PdfError(kindOf(error), error);
  }
}

/** The engine the viewer uses when it is given none. */
export function pdfjsEngine(options: PdfjsOptions = {}): PdfEngine {
  return {
    open(source, openOptions) {
      let reading: Reading | undefined;
      let cancelled = false;
      const start = async (): Promise<PdfFile> => {
        const pdfjs = await load(options);
        const file = await open(pdfjs, source, options, openOptions, (started) => {
          reading = started;
          if (cancelled) void shut(started);
        });
        if (!cancelled) return file;
        file.close();
        throw new PdfError('unknown', new Error('The file was given up while it opened'));
      };
      return {
        promise: start(),
        cancel() {
          cancelled = true;
          if (reading !== undefined) void shut(reading);
        },
      };
    },
  };
}
