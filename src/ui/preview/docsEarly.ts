/** Asks for what draws docs pages as soon as the canvas starts, when the address is one of a docs page. */
import { managerQuery, type PreviewQuery } from '../common/urlQuery';

/** The address of the canvas on its own, or of the manager around it. */
export function opensDocs({ viewMode }: PreviewQuery): boolean {
  if (viewMode !== undefined) return viewMode === 'docs';
  try {
    return managerQuery(globalThis.parent.location.search).path?.startsWith('/docs/') === true;
  } catch {
    return false; // inside a page of another origin
  }
}

/** A failure is told when the page is drawn, which asks again. */
export async function prepareDocs(): Promise<void> {
  try {
    await import('./docsPage');
  } catch {
    // `docsDrawing`
  }
}
