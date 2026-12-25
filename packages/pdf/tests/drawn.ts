/** What the tests of the drawn viewer share: the viewer on a file of a few sheets, and its parts by name. */
import { flush as wait, setupDom, waitFor } from '../../../tests/dom';
import { all, draw, named } from '../../../tests/stage';
import type { PdfViewerProps } from '../src/pdfViewer';
import { a4, fakeEngine } from './fakeEngine';

setupDom();
export const { PdfViewer, PdfStyles } = await import('../src/index');

/** How often the page is looked at while it settles, and how many looks alike say that it has. */
const [LOOK, ALIKE, LOOKS] = [20, 4, 250];

/**
 * Waits until the page has stopped changing. Preact runs effects a frame after a draw, the file
 * opens after that, and the pages and the small pictures are painted after that again: how long all
 * of it takes depends on what else the machine does, so no fixed wait is long enough on a busy one.
 */
export async function flush(): Promise<void> {
  await wait(80);
  let [before, alike] = [document.body.innerHTML, 0];
  // oxlint-disable-next-line no-restricted-syntax -- one look after the other
  for (let look = 0; look < LOOKS && alike < ALIKE; look += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(LOOK);
    const now = document.body.innerHTML;
    alike = now === before ? alike + 1 : 0;
    before = now;
  }
}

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
  // How long the opening takes depends on what else the machine does: the wait is for the viewer
  // itself to say that it has the file or that it failed, and then for what is drawn after that
  await waitFor(() => document.querySelector('[aria-busy="true"]') === null);
  await flush();
}

export const field = (): HTMLInputElement => named('Page') as HTMLInputElement;
export const list = (): HTMLSelectElement => named('Zoom') as HTMLSelectElement;
export const scroller = (): HTMLElement => named('Pages of the PDF');
export const disabled = (name: string): boolean => (named(name) as HTMLButtonElement).disabled;
export const options = (): string[] => all('option').map((option) => option.textContent);
