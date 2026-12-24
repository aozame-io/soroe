import { nameOfPicked } from './guidePick';
/** What the guide editor does to the steps, without drawing. */
import type { GuideSide } from './guidePlace';
import { selectorFor } from './guideSelector';

/** A step that can be kept as JSON. A `Guide` takes it as it is. */
export type GuideDraft = {
  title: string;
  text?: string;
  /** A CSS selector. */
  target?: string;
  side?: GuideSide;
  action?: 'press' | 'fill';
};

const FIELDS = 'input, select, textarea, [contenteditable="true"]';
const PRESSED = 'button, a[href], summary, [role="button"], [role="menuitem"], [role="tab"]';
const NO_TEXT =
  'input[type="button"], input[type="submit"], input[type="reset"], input[type="image"]';

/** What people do with it, as a first guess. */
function actionFor(el: Element): Pick<GuideDraft, 'action'> {
  if (el.matches(PRESSED) || el.matches(NO_TEXT)) return { action: 'press' };
  return el.matches(FIELDS) ? { action: 'fill' } : {};
}

/** A step about something that was pressed on the page. */
export const draftFor = (el: Element): GuideDraft => ({
  title: nameOfPicked(el),
  target: selectorFor(el),
  ...actionFor(el),
});

/** What the form has a field for. */
export type DraftField = keyof GuideDraft;

/** A step with something else in one field. Nothing leaves it out, so that the JSON has only what matters. */
export function withField(draft: GuideDraft, field: DraftField, value: string): GuideDraft {
  // The one that a step cannot be without
  if (field === 'title' || value !== '') return { ...draft, [field]: value };
  const { [field]: _, ...rest } = draft;
  if (field !== 'target') return rest;
  // Without a place there is nothing to press, to fill in, or to be beside
  return { title: draft.title, ...(draft.text === undefined ? {} : { text: draft.text }) };
}

/** The other place for a step whose place was chosen again: its words stay. */
export function withPicked(draft: GuideDraft, el: Element): GuideDraft {
  const { action: _, ...rest } = draft;
  return { ...rest, target: selectorFor(el), ...actionFor(el) };
}

export const withInserted = <T>(list: readonly T[], at: number, item: T): T[] => [
  ...list.slice(0, at),
  item,
  ...list.slice(at),
];
