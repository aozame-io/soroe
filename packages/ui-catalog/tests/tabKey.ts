/** Goes through the page of a story with the Tab key, for a11y.test.ts and a11yContrast.test.ts. */

/** The focused element, and whether a 2px line shows it: on it, on the next (a switch's track), along the shape of a map, or only while focused on a field's frame or on the cell that a table says the focus is in. */
const FOCUSED = `(() => {
  let el = document.activeElement;
  // In a shadow root (a drawing), the page only names what holds it
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (el === null || el === document.body) return null;
  const lined = (x) => {
    if (x === null || x === undefined) return false;
    const { outlineStyle, outlineWidth } = getComputedStyle(x);
    return outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
  };
  const up = el.matches('textarea, [role="textbox"]') ? [el.parentElement, el.parentElement?.parentElement] : [];
  // A table keeps the focus itself, and the keys go from cell to cell
  const cell = el.matches('[role="grid"]') ? document.getElementById(el.getAttribute('aria-activedescendant') ?? '') : null;
  const frame = [...up, cell].find(lined);
  // A shape of a map: an outline would be a box around it, so a line is drawn along the shape itself
  const ring = el.ownerSVGElement?.querySelector('[data-ring="' + (el.dataset.id ?? '') + '"]') ?? null;
  const ringed = ring !== null && (() => {
    const { stroke, strokeWidth, vectorEffect } = getComputedStyle(ring);
    return stroke !== 'none' && vectorEffect === 'non-scaling-stroke' && parseFloat(strokeWidth) >= 2;
  })();
  let seen = ringed || lined(el) || lined(el.nextElementSibling);
  if (!seen && frame !== undefined) {
    el.blur();
    seen = !lined(frame);
  }
  el.focus();
  const box = el.getBoundingClientRect();
  const name = el.getAttribute('aria-label') ?? (el.textContent.trim() || el.id);
  el.dataset.seen = String(Number(el.dataset.seen ?? 0) + 1);
  return { name: el.localName + ' ' + name, seen, again: el.dataset.seen !== '1', size: box.width * box.height };
})()`;
type Focused = { name: string; seen: boolean; again: boolean; size: number } | null;

/** More than any story has, so that only a focus that is caught gets there. */
const MOST_STOPS = 400;

/**
 * The Tab key goes on from where the story had the focus, and past the end of the page to nothing. So
 * it starts from an element before all others: in the dialog when one is open, as the rest is inert.
 */
const START = `(() => {
  const start = document.createElement('span');
  start.id = 'tab-start';
  start.tabIndex = -1;
  (document.querySelector('dialog:modal') ?? document.body).prepend(start);
  start.focus();
  return document.activeElement === start;
})()`;

/** Goes through the story with the Tab key. Returns what is wrong: no focus line, or a focus that is not seen. */
export async function tabThrough(view: Bun.WebView): Promise<string[]> {
  if (!(await view.evaluate<boolean>(START))) return ['the focus cannot be put at its start'];
  try {
    return await tabOn(view);
  } finally {
    await view.evaluate(`document.querySelector('#tab-start')?.remove()`);
  }
}

async function tabOn(view: Bun.WebView): Promise<string[]> {
  const wrong: string[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ進む
  for (let i = 0; i < MOST_STOPS; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await view.press('Tab');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const at = await view.evaluate<Focused>(FOCUSED);
    if (at === null || at.again) return wrong;
    if (!at.seen) wrong.push(`no focus line on ${at.name}`);
    if (at.size === 0) wrong.push(`the focus is on ${at.name}, which is not visible`);
  }
  return [...wrong, 'the focus does not get out'];
}
