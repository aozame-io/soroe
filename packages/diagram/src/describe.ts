/** What is chosen, in words: said to a screen reader as the choice changes. */
import type { Editor } from './editor/editor';
import { targetOf } from './file/address';
import { plain, type Thing } from './model';
import type { DiagramWords } from './words';

function nameOf(thing: Thing, words: DiagramWords): string {
  if (thing.kind !== 'shape') return words.connector;
  return words.shapeNames[thing.shape] ?? words.otherShape;
}

export function describe(editor: Editor, words: DiagramWords): string {
  const chosen = editor.chosen();
  const [only] = chosen;
  if (only === undefined) return words.nothingChosen;
  if (chosen.length > 1) return words.chosenMany(chosen.length);
  const all = editor.page().things.filter((thing) => thing.kind !== 'layer');
  const said = words.chosen({
    name: nameOf(only, words),
    text: plain(only.text).replaceAll('\n', ' '),
    at: all.findIndex((thing) => thing.id === only.id) + 1,
    count: all.length,
  });
  return targetOf(only.link) === undefined ? said : `${said}, ${words.hasLink}`;
}
