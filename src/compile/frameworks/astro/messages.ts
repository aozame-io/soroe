/** The models of a render request of the preview, and of its answer: from the dev server or a file of the build. */
import { array, object, union } from '#vendor/valibot.js';

import { itemsOf, listOf, Table, tableOf } from '../../../shared/model/lists';
import { Path, ShownDescription, Word } from '../../../shared/model/names';
import { cutText, text } from '../../../shared/model/text';

const Markup = text('AstroMarkup', { min: 0, max: 50_000_000 });

/** The props are the component's own: they are not looked into. */
export const AstroRequestModel = object({ id: Path, props: Table, slots: tableOf(Word, Markup) });

export const AstroAnswer = union([
  object({ html: Markup, css: array(Markup) }),
  object({ error: cutText('AstroError', { max: 20_000 }) }),
]);

/** The keys of the answers that a build has. */
export const AstroKeys = itemsOf(text('AstroKey', { min: 1, max: 100 }));
export const Unread = listOf(ShownDescription);
