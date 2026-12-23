/** What the tests of the drawn viewer share: the viewer on a file of a few sheets, and its parts by name. */
import { flush as wait, setupDom } from '../../../tests/dom';
import { all, draw, named } from '../../../tests/stage';
import type { PdfViewerProps } from '../src/pdfViewer';
import { a4, fakeEngine } from './fakeEngine';

setupDom();
export const { PdfViewer, PdfStyles } = await import('../src/index');

/** Preact runs effects a frame after a draw, and the file opens after that. */
export const flush = (): Promise<void> => wait(80);

export const SRC = 'files/report.pdf';

/** Draws a viewer on a file of `pages` sheets and waits until it is open. */
export async function show(props: Partial<PdfViewerProps> = {}, pages = 12): Promise<void> {
  draw(PdfViewer, {
    src: SRC,
    label: 'Quarterly report',
    engine: fakeEngine(a4(pages)).engine,
    zoom: 1,
    ...props,
  });
  await flush();
}

export const field = (): HTMLInputElement => named('Page') as HTMLInputElement;
export const list = (): HTMLSelectElement => named('Zoom') as HTMLSelectElement;
export const scroller = (): HTMLElement => named('Pages of the PDF');
export const disabled = (name: string): boolean => (named(name) as HTMLButtonElement).disabled;
export const options = (): string[] => all('option').map((option) => option.textContent);
