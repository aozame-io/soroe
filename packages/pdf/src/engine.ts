/**
 * What the viewer asks of what reads the PDF. The viewer itself knows nothing of PDF: `pdfjs.ts` is this
 * for pdf.js, and the tests have one that draws nothing.
 */

/** Where the PDF is: an address, or the bytes of the file. */
export type PdfSource = string | URL | Uint8Array | ArrayBuffer | Blob;

/** Why a file could not be opened. `engine`: what reads the PDF could not be loaded itself. */
export type PdfErrorKind = 'missing' | 'network' | 'invalid' | 'password' | 'engine' | 'unknown';

/** A failure with what the viewer tells about it. `cause` is the error as the engine threw it. */
export class PdfError extends Error {
  readonly kind: PdfErrorKind;

  constructor(kind: PdfErrorKind, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
    this.name = 'PdfError';
    this.kind = kind;
  }
}

/** Something under way that can be given up: a page that scrolls away is not drawn to the end. */
export type PdfTask = { promise: Promise<void>; cancel: () => void };

/** A place on a page that leads somewhere: to an address, or to a page of the file. */
export type PdfLink = {
  /** Where it is on the page at 100%, in CSS pixels from the top left of the page. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** An address outside the file, as the file names it. The viewer makes a link of `http`, `https` and `mailto` only. */
  url?: string;
  /** A page of the file, from 1. */
  page?: number;
};

export type PdfPage = {
  /** At 100%, in CSS pixels, turned as the file says. */
  width: number;
  height: number;
  /** Paints the page: the canvas gets `pixelRatio` pixels for each CSS pixel of the page at `scale`. */
  draw: (canvas: HTMLCanvasElement, at: { scale: number; pixelRatio: number }) => PdfTask;
  /** Lays the text of the page over it, invisible, to select, copy and read aloud. */
  text: (container: HTMLElement, at: { scale: number }) => PdfTask;
  /** The links on the page. Nothing a link would run: an engine tells where they lead, and no more. */
  links: () => Promise<PdfLink[]>;
  /** Gives back what drawing the page took. */
  release: () => void;
};

export type PdfFile = {
  pages: number;
  /** A page by its number, from 1. */
  page: (number: number) => Promise<PdfPage>;
  /**
   * The text of a page, to search it: its pieces one after the other as `PdfPage.text` lays them on the
   * page, with `\n` where a line ends.
   */
  text: (number: number) => Promise<string>;
  /** The bytes of the file, to save it. */
  data: () => Promise<Uint8Array>;
  close: () => void;
};

export type PdfOpenOptions = {
  password?: string | undefined;
  /** Sends the cookies of the app along to another origin. */
  withCredentials?: boolean | undefined;
  /** How much has arrived, from 0 to 1, where the server says how long the file is. */
  onProgress?: (part: number) => void;
};

export type PdfEngine = {
  open: (
    source: PdfSource,
    options: PdfOpenOptions,
  ) => { promise: Promise<PdfFile>; cancel: () => void };
};
