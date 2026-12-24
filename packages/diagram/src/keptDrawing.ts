/** Drawings that wait to be put on the page, each with a small picture. */
import { drawSvg } from './draw/svg';
import { readDrawio } from './file/read';
import type { Diagram, Thing } from './model';

export type Read = { readonly things: readonly Thing[]; readonly picture: string };
export const NOTHING: Read = { things: [], picture: '' };
export const pictured = (diagram: Diagram): Read => ({
  things: (diagram.pages[0]?.things ?? []).filter((thing) => thing.kind !== 'layer'),
  picture: `data:image/svg+xml,${encodeURIComponent(drawSvg(diagram, { margin: 2 }))}`,
});
/** What a text of the app holds, and nothing when it is no drawing. */
export async function opened(drawing: string): Promise<Read> {
  try {
    return pictured(await readDrawio(drawing));
  } catch {
    // The app keeps the shapes, and gave a text that is no drawing
    return NOTHING;
  }
}
