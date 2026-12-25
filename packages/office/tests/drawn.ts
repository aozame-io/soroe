/** What the tests of the drawn viewers share: the page, and a wait until it has settled. */
import { setupDom, waitFor } from '../../../tests/dom';

setupDom();
export const { UiProvider } = await import('../../ui/jsx/index');
export const { DocxViewer, OfficeStyles, XlsxViewer, docxFiles, xlsxFiles } =
  await import('../src/index');
export const { StyleTag } = await import('../src/styleTag');

/** How often the page is looked at while it settles, and how many looks alike say that it has. */
const [LOOK, ALIKE, LOOKS] = [20, 4, 250];

/** Waits until no file is on its way and the page has stopped changing. */
export async function settled(): Promise<void> {
  await Bun.sleep(40);
  await waitFor(() => document.querySelector('[aria-busy="true"]') === null);
  let [before, alike] = [document.body.innerHTML, 0];
  // oxlint-disable-next-line no-restricted-syntax -- one look after the other
  for (let look = 0; look < LOOKS && alike < ALIKE; look += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(LOOK);
    const now = document.body.innerHTML;
    const isBusy = document.querySelector('[aria-busy="true"]') !== null;
    alike = now === before && !isBusy ? alike + 1 : 0;
    before = now;
  }
}
