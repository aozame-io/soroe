/** Rune module (`.svelte.ts`): state shared by a component, compiled by the Svelte plugin. */
export function createRating(initial: number, max: number) {
  let value = $state(initial);
  let hovered = $state<number | undefined>(undefined);
  return {
    get value() {
      return value;
    },
    get shown() {
      return hovered ?? value;
    },
    set(next: number) {
      value = Math.min(max, Math.max(0, next));
    },
    hover(next: number | undefined) {
      hovered = next;
    },
  };
}
