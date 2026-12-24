/** All drawings of `@soroe/icons`, for the icons that are chosen while the app runs: loaded only then. */
// oxlint-disable import/no-namespace -- 名前で引くので、全部の絵が要る
import * as line from '#icons/drawings';
import * as solid from '#icons/drawings/solid';
// oxlint-enable import/no-namespace

export const LINE: Readonly<Record<string, string>> = { ...line };
/** Only of the icons that have a drawing of their own for solid. */
export const SOLID: Readonly<Record<string, string>> = { ...solid };
