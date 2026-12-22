<!--
@component
Shows a list of items.

@summary A list
@deprecated Use Table
-->
<script lang="ts" module>
  export const version = 1;
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { Base, Item, Tone } from './types';

  const FALLBACK = 'none';
  function make() { return 1; }

  interface Props extends Base, Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
    /** The title. */
    title: string;
    /**
     * The tone.
     * @since 2.0
     */
    tone?: Tone;
    items: Item[];
    value?: string;
    /** @default 3 */
    count?: number;
    ratio?: number | null;
    open?: boolean;
    level: 1 | 2 | 3;
    mixed?: string | number;
    literalOrText?: 'a' | number;
    onselect?: (item: Item, index: number) => void;
    formatter?: (n: number) => string;
    children?: Snippet;
    row?: Snippet<[Item]>;
    config?: { a: number; b?: string };
    data: Record<string, number>;
    date?: Date;
    empty?: string;
    anything?: any;
    fallback?: string;
    computed?: number;
    list?: string[];
    'aria-label'?: string;
    renamed?: string;
  }

  let {
    title,
    tone = 'info',
    items,
    value = $bindable('x'),
    count,
    ratio = null,
    open = false,
    level,
    mixed,
    literalOrText,
    onselect = () => {},
    formatter,
    children,
    row,
    config = { a: 1 },
    data,
    date = new Date(0),
    empty = undefined,
    anything,
    fallback = FALLBACK,
    computed = make(),
    list = ['a', 'b'],
    'aria-label': ariaLabel = 'List',
    renamed: other = "it's",
    ...rest
  }: Props = $props();
</script>

<div {...rest}>{title}{@render children?.()}</div>
