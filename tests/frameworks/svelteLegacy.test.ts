/** Docgen of Svelte components without runes, beyond the fixtures of docgenParity.test.ts. */
import { expect, test } from 'bun:test';

import { svelteDocgen } from '../../src/compile/docgen/svelte';
import { svelteArgTypes } from '../../src/compile/docgen/svelteInfo';

const SOURCE = `<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  const send = createEventDispatcher();
  /** Its class. */
  let className = 'card';
  export { className as class, missing };
  export let tone:
    | 'info'
    | 'warning' = 'info'; // the tone
  export let size: { w: number; h: number } = { w: 1, h: 2 }
  export let label: string
  export let format: (n: number) => string = (n) => {
    return String(n);
  };
  /** Moves the focus. */
  export function focusOn(id: string): boolean { return id !== ''; }
</script>

<Icon title="a > b" on:pick />
<form on:submit|preventDefault on:keydown on:scroll>
  <button on:click={() => send('close', 1)}>{label}</button>
  <slot name="row" id="x" {tone} other={missing} />
  <slot name="row" />
</form>
`;

test('props over several lines, renamed exports, functions, events and slots', () => {
  const rows = svelteArgTypes(svelteDocgen(SOURCE, '/none/Card.svelte', 'Card'));
  const table = Object.fromEntries(
    Object.entries(rows).map(([key, row]) => [
      key,
      [row.table?.category, row.table?.type?.summary, row.table?.defaultValue?.summary],
    ]),
  );
  expect(table).toEqual({
    class: ['properties', 'string', '"card"'],
    tone: ['properties', '"info" | "warning"', '"info"'],
    size: ['properties', '{ w: number; h: number }', '{ w: 1, h: 2 }'],
    label: ['properties', 'string', undefined],
    format: ['properties', '(n: number) => string', 'function'],
    focusOn: ['properties', '(id: string) => boolean', undefined],
    event_pick: ['events', 'CustomEvent<any>', undefined],
    event_submit: ['events', 'SubmitEvent', undefined],
    event_keydown: ['events', 'KeyboardEvent', undefined],
    event_scroll: ['events', 'Event', undefined],
    event_close: ['events', 'CustomEvent<any>', undefined],
    slot_row: ['slots', '{ id: string; tone: "info" | "warning"; other: any; }', undefined],
  });
  expect(rows['class']?.description).toBe('Its class.');
  expect(rows['focusOn']?.description).toBe('Moves the focus.');
});
