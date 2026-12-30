/** The styles of highlights: on the outlines themselves, and the `@keyframes` they name. */
import { cssName } from './highlightBoxes';

export function setStyles(el: HTMLElement, styles: Record<string, string>): void {
  Object.entries(styles).forEach(([k, v]) => {
    el.style.setProperty(cssName(k), v);
  });
}

/** The `@keyframes` of the highlights on screen, each in a `<style>` of its own. */
export function keyframeStyles(doc: Document): { show: (wanted: readonly string[]) => void } {
  const shown = new Map<string, HTMLStyleElement>();
  return {
    show(wanted) {
      shown.forEach((style, css) => {
        if (wanted.includes(css)) return;
        style.remove();
        shown.delete(css);
      });
      wanted.forEach((css) => {
        if (shown.has(css)) return;
        const style = doc.createElement('style');
        style.dataset['highlight'] = 'keyframes';
        style.textContent = css;
        doc.head.append(style);
        shown.set(css, style);
      });
    },
  };
}
