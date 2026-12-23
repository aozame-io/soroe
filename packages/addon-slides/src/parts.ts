/**
 * What a deck's page says about its slides: which elements are speaker notes, which come step by step,
 * and the theme of each slide. All of it is read from `data-slide-*` attributes of the page's elements.
 */
import { slidesOf, themeName } from './slides';

/** The value of `data-<key>` on an element; `undefined` when it has no such attribute. */
function data(el: Element, key: string): string | undefined {
  return el instanceof HTMLElement ? el.dataset[key] : undefined;
}

/** A speaker's note is on no slide. */
const isNote = (el: Element): boolean => data(el, 'slideNotes') !== undefined;

/** An element that names the theme or the layout of its slide. */
const isMark = (el: Element): boolean =>
  data(el, 'slideTheme') !== undefined || data(el, 'slideLayout') !== undefined;

/** The parts of a slide that come one by one: the items of the lists in an element with `data-slide-steps`. */
function stepsOf(slide: readonly Element[]): Element[] {
  const steps: Element[] = [];
  for (const el of slide) {
    if (data(el, 'slideSteps') === undefined) continue;
    const items = el.querySelectorAll(
      /^(?:UL|OL)$/iu.test(el.tagName) ? ':scope > li' : ':scope > ul > li, :scope > ol > li',
    );
    steps.push(...(items.length > 0 ? items : el.children));
  }
  return steps;
}

/** The title of a slide: its first heading, or else the start of its text. */
export function titleOf(slide: readonly Element[]): string {
  const shown = slide.filter((el) => !isNote(el));
  const heading = shown.find((el) => /^H[1-6]$/iu.test(el.tagName)) ?? shown[0];
  return (heading?.textContent ?? '').trim().replaceAll(/\s+/gu, ' ').slice(0, 80);
}

export type DeckParts = {
  slides: Element[][];
  /** The notes of each slide. */
  notes: Element[][];
  /** Every note of the page, also those that are on no slide: none of them shows. */
  hidden: Element[];
  /** The elements of each slide that come one by one. */
  steps: Element[][];
  themes: (string | undefined)[];
  /** What each slide is for (`data-slide-layout`): a name the style sheet knows, or one of the project's. */
  layouts: (string | undefined)[];
  /** The first thing of each slide that shows: on paper it starts the sheet. */
  leads: (Element | undefined)[];
};

export function readDeck(article: Element, deckTheme: string | undefined): DeckParts {
  const all = slidesOf([...article.children]);
  // A part with nothing but notes is no slide
  const slides = all.filter((slide) => !slide.every((el) => isNote(el)));
  return {
    slides,
    notes: slides.map((slide) => slide.filter((el) => isNote(el))),
    hidden: all.flat().filter((el) => isNote(el)),
    steps: slides.map((slide) => stepsOf(slide)),
    themes: slides.map(
      (slide) =>
        themeName(slide.map((el) => data(el, 'slideTheme')).find((v) => v !== undefined)) ??
        deckTheme,
    ),
    layouts: slides.map((slide) =>
      themeName(slide.map((el) => data(el, 'slideLayout')).find((v) => v !== undefined)),
    ),
    leads: slides.map((slide) =>
      slide.find((el) => !isNote(el) && !(isMark(el) && el.childNodes.length === 0)),
    ),
  };
}
