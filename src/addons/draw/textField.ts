/** The field in which a text is written, at its place in the drawing. */
import { t } from '../../client/i18n';
import { styleText } from './layer';
import type { Point, Text } from './shapes';

export type TextField = { el: HTMLElement; finish: () => void };

type Options = Point & { color: string; width: number; done: (text?: Text) => void };

/** Enter ends the text, Shift+Enter starts a line, Escape drops it. */
export function openTextField(into: ShadowRoot, options: Options): TextField {
  const { x, y, color, width, done } = options;
  const el = document.createElement('textarea');
  el.className = 'text';
  el.ariaLabel = t('Text');
  el.rows = 1;
  el.spellcheck = false;
  styleText(el, { x, y }, color, width);
  el.style.caretColor = color;
  el.style.boxShadow = `0 0 0 2px ${color}`;
  /** As large as its text. */
  const fit = (): void => {
    Object.assign(el.style, { width: '1ch', height: '0' });
    Object.assign(el.style, {
      width: `calc(${String(el.scrollWidth)}px + 0.5ch)`,
      height: `${String(el.scrollHeight)}px`,
    });
  };
  let open = true;
  const end = (keep: boolean): void => {
    if (!open) return;
    open = false; // removing it blurs it
    const text = el.value.trimEnd();
    const corner = { x: x + el.offsetWidth, y: y + el.offsetHeight };
    el.remove();
    done(
      keep && text !== ''
        ? { kind: 'text', points: [{ x, y }, corner], text, color, width }
        : undefined,
    );
  };
  el.addEventListener('input', fit);
  el.addEventListener('blur', () => end(true));
  el.addEventListener('keydown', (e) => {
    // These letters are no shortcuts, of the catalog or of the story
    e.stopPropagation();
    // The Enter that takes a word of an input method. Safari says so by the key code only
    if (e.isComposing || e.key === 'å') return;
    if (e.key === 'Escape') end(false);
    else if (e.key === 'Enter' && !e.shiftKey) end(true);
    else return;
    e.preventDefault();
  });
  into.append(el);
  fit();
  el.focus({ preventScroll: true });
  return { el, finish: () => end(true) };
}
