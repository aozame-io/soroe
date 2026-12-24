/** What the viewer is given, what it reports and what it can be asked to do. */
import type { PdfEngine, PdfError, PdfErrorKind, PdfFile, PdfSource } from './engine';
import type { Found } from './finder';
import type { PageSize, PdfZoom } from './layout';

export type ViewerState = {
  status: 'loading' | 'ready' | 'error';
  /** How much of the file has arrived, from 0 to 1, where that is known. */
  progress: number | undefined;
  error: PdfErrorKind | undefined;
  pages: number;
  /** The page that fills most of the window, from 1. */
  page: number;
  zoom: PdfZoom;
  /** The scale the zoom comes to: 1 is 100%. */
  scale: number;
  /** What the search found. */
  found: Found;
};

/** The class names of what the viewer adds to the page. */
export type ViewerClasses = {
  list: string;
  page: string;
  canvas: string;
  text: string;
  /** After the text of a page: what the pointer is over where a page has no text. */
  end: string;
  /** On the list, while text is being selected with the pointer. */
  selecting: string;
  failed: string;
  /** Over the text of a page: the links, and each of them. */
  links: string;
  link: string;
};

/** The words of what the viewer adds to the page. */
export type ViewerLabels = {
  /** The name of a page for screen readers: `Page 3`. */
  page: (number: number) => string;
  /** In place of a page that could not be painted. */
  failed: string;
  /** The button under it, which paints that page once more. */
  retry: string;
  /** The name of a link to a page of the file: `Go to page 3`. */
  link: (page: number) => string;
};

export type ViewerOptions = {
  engine: PdfEngine;
  source: PdfSource;
  password?: string | undefined;
  withCredentials?: boolean | undefined;
  page: number;
  zoom: PdfZoom;
  classes: ViewerClasses;
  labels: ViewerLabels;
  /** `false` leaves the links of the pages out. */
  links?: boolean | undefined;
  /** The text of a page is on the page, in this element; and what a page showed is gone. */
  onText?: (index: number, text: HTMLElement) => void;
  onGone?: (index: number) => void;
  onState: (state: ViewerState) => void;
  onError?: (error: PdfError) => void;
};

export type Viewer = {
  goTo: (page: number) => void;
  setZoom: (zoom: PdfZoom) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setLabels: (labels: ViewerLabels) => void;
  /** Searches the file for a text; an empty one ends the search. */
  find: (query: string) => void;
  /** To the next place the text was found, or with -1 to the one before. */
  findStep: (by: 1 | -1) => void;
  /** The open file and the size of its first page, for the small pictures of the pages. */
  opened: () => { file: PdfFile; first: PageSize } | undefined;
  /** Opens the file again, after a failure. */
  retry: () => void;
  /** The bytes of the file, to save it. */
  data: () => Promise<Uint8Array>;
  destroy: () => void;
};
