import { createEmulator } from './emulate';
import type { Conditions } from './mediaQuery';
import { seeAs, type Vision } from './vision';

export type PageConditions = Conditions & {
  /** How someone with another vision sees the page. */
  vision?: Vision | undefined;
};

export type PageEmulator = {
  /** Shows the page under these conditions, in place of those before. `{}` is how it was. */
  apply: (conditions: PageConditions) => void;
  /** Puts the page back, and ends. */
  stop: () => void;
};

/**
 * Shows the page under other conditions: the dark color scheme, less motion, more contrast, print
 * styles, larger text, another vision. The page itself is changed for it, so it needs no tools of the
 * browser and works on phones too.
 */
export function emulatePage(): PageEmulator {
  const emulator = createEmulator();
  let seen: Vision | undefined;
  let unsee: (() => void) | undefined;
  const see = (vision: Vision | undefined): void => {
    if (vision === seen) return;
    unsee?.();
    seen = vision;
    unsee = vision === undefined ? undefined : seeAs(vision);
  };
  return {
    apply({ vision, ...conditions }) {
      emulator.apply(conditions);
      see(vision);
    },
    stop() {
      emulator.stop();
      see(undefined);
    },
  };
}
