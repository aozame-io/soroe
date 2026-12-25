/**
 * Keeps marks at their places on the model while it turns: the elements are moved here, after each picture,
 * so that nothing is drawn anew for it. `useModelComments.ts` says which marks there are.
 */
import type { ModelPoint, ModelScene } from './engine';

export type Pin = {
  /** Stands at the top left of the picture until it is moved. */
  element: HTMLElement;
  point: ModelPoint;
};

/** How long the picture has to stand still before it is worked out what is behind the model, in ms. */
const STILL = 120;

export type Pins = {
  /** The answer: whether there is one to move. */
  set: (pins: readonly Pin[]) => boolean;
  /** After each picture of the model. */
  follow: (scene: ModelScene) => void;
  stop: () => void;
};

export function createPins(): Pins {
  let pins: readonly Pin[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** One at a time: in a large model each takes a while, and hands come first. */
  const look = (scene: ModelScene, at: number): void => {
    const pin = pins[at];
    if (pin === undefined) return;
    pin.element.toggleAttribute('data-behind', scene.isCovered(pin.point));
    timer = setTimeout(look, 0, scene, at + 1);
  };

  return {
    set(next) {
      pins = next;
      return pins.length > 0;
    },
    follow(scene) {
      clearTimeout(timer);
      pins.forEach(({ element, point }) => {
        const { left, top, isOutside } = scene.onScreen(point);
        element.style.setProperty('translate', `${left}px ${top}px`);
        element.dataset['at'] = isOutside ? 'outside' : 'picture';
      });
      timer = setTimeout(look, STILL, scene, 0);
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
