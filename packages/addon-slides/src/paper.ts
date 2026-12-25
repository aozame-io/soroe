/**
 * A deck on paper. On the screen all slides share the article, which wears the look of the one that
 * shows. Paper shows them all at once, so for the time of printing each slide gets a box of its own (a
 * sheet) with its own theme and layout. The slide's elements are put into the box and, when the printing
 * is over, back where they were, in the same order.
 */

/** How one slide looks: what the article would wear while it shows. */
export type Look = {
  theme: string | undefined;
  layout: string | undefined;
  /** The `--slide-*` variables of a theme that comes with the addon. */
  vars: Record<string, string>;
};

export type Sheets = {
  /** The classes of a sheet: those of a slide, and one that tells it from the article. */
  sheet: string;
  /** The class of a sheet that does not show on the screen while the printing goes on. */
  away: string;
};

/**
 * Puts every slide into a sheet of its own. Returns what puts the elements back.
 * `current` is the slide that shows: its sheet stays on the screen behind the print dialog.
 */
export function toSheets(
  slides: readonly (readonly Element[])[],
  looks: readonly Look[],
  current: number,
  classes: Sheets,
): () => void {
  const sheets: HTMLElement[] = [];
  slides.forEach((slide, i) => {
    const [first] = slide;
    if (first === undefined) return;
    const sheet = document.createElement('section');
    sheet.className = classes.sheet;
    sheet.classList.toggle(classes.away, i !== current);
    const look = looks[i];
    if (look?.theme !== undefined) sheet.dataset['slideTheme'] = look.theme;
    if (look?.layout !== undefined) sheet.dataset['slideLayout'] = look.layout;
    Object.entries(look?.vars ?? {}).forEach(([name, value]) => {
      sheet.style.setProperty(name, value);
    });
    first.before(sheet);
    sheet.append(...slide);
    sheets.push(sheet);
  });
  return () => {
    sheets.forEach((sheet) => {
      sheet.replaceWith(...sheet.childNodes);
    });
  };
}
