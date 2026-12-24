/** The signs at the title of the containers of a drawing that fold them and open them again. */
import { add, middle, turned } from '../canvas/geometry';
import { mark, type Mark } from '../canvas/marks';
import { toScreen } from '../canvas/view';
import { isLocked, textBox } from '../shapes/place';
import { grip } from './grips';
import type { OverlayOptions } from './overlay';

/** How far the middle of the sign is from the corner of the container, in pixels. */
const IN = 11;

export function foldSigns({ scene, view, touch }: OverlayOptions): Mark[] {
  return scene.order.flatMap(({ id }) => {
    const placed = scene.placed.get(id);
    if (placed === undefined) return [];
    const { shape, box, rotation } = placed;
    if (!shape.container || !shape.foldable || isLocked(scene.family, shape)) return [];
    const title = textBox(shape, box);
    const room = Math.min(title.width, title.height) * view.scale;
    // Far away there is no room for it, and the panel folds as well
    if (room < 14) return [];
    const by = Math.min(IN, room / 2) / view.scale;
    const at = toScreen(view, turned(add(box, { x: by, y: by }), middle(box), rotation));
    const [x, y] = [at.x.toFixed(1), at.y.toFixed(1)];
    const isOpen = !shape.collapsed;
    return [
      grip(
        at,
        { 'data-fold': id, 'data-open': isOpen ? '' : undefined },
        touch,
        mark('path', {
          d: `M-5 -5 H5 V5 H-5 Z M-2.5 0 H2.5${isOpen ? '' : ' M0 -2.5 V2.5'}`,
          'data-part': 'fold',
          transform: `translate(${x} ${y})`,
        }),
      ),
    ];
  });
}
