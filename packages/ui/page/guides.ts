/**
 * Guide lines: dragged out of a ruler, or added by clicking it (Enter adds one in the middle). They
 * keep their place on the page, also while other stories are shown.
 */
import type { Point } from './geometry';
import { THICKNESS } from './rulerSize';
import type { Say } from './say';
import { rulerElement as el, type Axis, type Scales } from './scales';

type Guide = { axis: Axis; at: number; el: HTMLElement; label: HTMLElement };

export type Guides = {
  layer: HTMLElement;
  corner: HTMLButtonElement;
  /** Puts every guide in its place, after scrolling. */
  draw: () => void;
};

type GuideOptions = {
  scales: Scales;
  /** The canvas's scale. */
  scale: () => number;
  /** The nearest edge of the element there, in the window's pixels. */
  snap: (at: Point) => Point;
  onAdd: () => void;
  say: Say;
};

const scrolled = (axis: Axis): number => (axis === 'x' ? scrollX : scrollY);

export function createGuides({ scales, scale, snap, onAdd, say }: GuideOptions): Guides {
  const guides = new Set<Guide>();
  const layer = el('div', 'guides');
  const corner = el('button', 'corner', document.createTextNode('×'));
  corner.type = 'button';
  corner.hidden = true;

  const place = (guide: Guide): void => {
    const { axis, at } = guide;
    guide.el.style.setProperty(axis === 'x' ? 'left' : 'top', `${String(at - scrolled(axis))}px`);
    guide.el.setAttribute('aria-valuenow', String(at));
    guide.label.textContent = String(at);
  };
  const move = (guide: Guide, at: number): void => {
    guide.at = Math.max(0, Math.round(at));
    place(guide);
  };
  const remove = (guide: Guide): void => {
    guide.el.remove();
    guides.delete(guide);
    corner.hidden = guides.size === 0;
  };

  function add(axis: Axis, at: number): Guide {
    const label = el('span', 'label');
    const node = el('div', `guide ${axis}`, label);
    const guide: Guide = { axis, at, el: node, label };
    node.tabIndex = 0;
    node.role = 'slider';
    node.ariaLabel = axis === 'x' ? say('Vertical guide') : say('Horizontal guide');
    node.title = say('Drag or use the arrow keys. Delete removes the guide.');
    // It moves along the axis that it is a position on
    node.ariaOrientation = axis === 'x' ? 'horizontal' : 'vertical';
    node.ariaValueMin = '0';
    node.ariaValueMax = String(
      axis === 'x' ? document.documentElement.scrollWidth : document.documentElement.scrollHeight,
    );
    node.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      node.focus();
      drag(guide, node, e.pointerId);
    });
    node.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(guide, guide.at - step);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(guide, guide.at + step);
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        remove(guide);
        (axis === 'x' ? scales.top : scales.left).focus();
      } else return;
      e.preventDefault();
      e.stopPropagation(); // no shortcut of the catalog
    });
    guides.add(guide);
    layer.append(node);
    corner.hidden = false;
    move(guide, at);
    onAdd();
    return guide;
  }

  /** Follows the pointer until it is let go; back on the ruler, the guide is removed. */
  function drag(guide: Guide, on: HTMLElement, pointerId: number): void {
    const { axis } = guide;
    let last: number | undefined;
    const stop = new AbortController();
    const { signal } = stop;
    on.setPointerCapture(pointerId);
    on.addEventListener(
      'pointermove',
      (e) => {
        last = axis === 'x' ? e.clientX : e.clientY;
        move(guide, snap({ x: e.clientX, y: e.clientY })[axis] + scrolled(axis));
      },
      { signal },
    );
    const end = (): void => {
      stop.abort();
      if (last !== undefined && last < THICKNESS / scale()) remove(guide);
    };
    on.addEventListener('pointerup', end, { signal });
    on.addEventListener('pointercancel', end, { signal });
  }

  /** `along` is the axis the ruler shows: a click marks that place, a drag pulls the other line out. */
  function serve(ruler: HTMLButtonElement, along: Axis): void {
    let dragged = false;
    ruler.addEventListener('pointerdown', (down) => {
      dragged = false;
      if (down.button !== 0) return;
      const stop = new AbortController();
      const { signal } = stop;
      ruler.setPointerCapture(down.pointerId);
      const across = along === 'x' ? 'y' : 'x';
      ruler.addEventListener(
        'pointermove',
        (e) => {
          const at = across === 'x' ? e.clientX : e.clientY;
          if (at < THICKNESS / scale()) return;
          dragged = true;
          stop.abort();
          drag(add(across, at + scrolled(across)), ruler, e.pointerId);
        },
        { signal },
      );
      ruler.addEventListener('pointerup', () => stop.abort(), { signal });
      ruler.addEventListener('pointercancel', () => stop.abort(), { signal });
    });
    ruler.addEventListener('click', (e) => {
      if (dragged) {
        dragged = false;
        return;
      }
      // `detail` is 0 for a click by the keyboard, which has no place
      const byKey = e.detail === 0;
      const point = byKey
        ? { x: innerWidth / 2, y: innerHeight / 2 }
        : { x: e.clientX, y: e.clientY };
      const guide = add(along, point[along] + scrolled(along));
      if (byKey) guide.el.focus();
    });
  }
  serve(scales.top, 'x');
  serve(scales.left, 'y');
  corner.addEventListener('click', () => {
    guides.forEach((guide) => {
      remove(guide);
    });
    scales.top.focus({ preventScroll: true });
  });
  return {
    layer,
    corner,
    draw: () => {
      guides.forEach((guide) => {
        place(guide);
      });
    },
  };
}
