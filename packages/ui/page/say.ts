/**
 * What the tools over a page say. They are written in English in their code, and whoever uses them
 * gives the words of another language for those (`t` of Soroe's catalog, the words of Soroe UI).
 */
const TEXTS = [
  'Horizontal ruler: add a vertical guide',
  'Vertical ruler: add a horizontal guide',
  'Click to add a guide, or drag one out',
  'Remove all guides',
  'Vertical guide',
  'Horizontal guide',
  'Drag or use the arrow keys. Delete removes the guide.',
  'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.',
  'Close',
  'Contrast',
  'Click to pick a color. Esc cancels.',
  'Text color',
  'Background color',
  'Fill color',
  'Stroke color',
] as const;

export type PageText = (typeof TEXTS)[number];
/** Words for what the tools say, by the English text. What is left out stays English. */
export type PageWords = Partial<Record<PageText, string>>;
/** Says a text in the language of the page; `{key}` in it is filled in. */
export type Say = (text: PageText, values?: Readonly<Record<string, string>>) => string;

export const sayWith =
  (words: PageWords = {}): Say =>
  (text, values = {}) =>
    Object.entries(values).reduce(
      (said, [name, value]) => said.replaceAll(`{${name}}`, value),
      words[text] ?? text,
    );

export type PageToolOptions = {
  /** What the tool says in another language, by the English text. */
  words?: PageWords | undefined;
};
