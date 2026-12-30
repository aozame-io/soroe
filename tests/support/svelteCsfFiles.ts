/** Sources of small Svelte stories files, and Svelte's parser for them. */
import { parse as svelteParse } from 'svelte/compiler';

import type { Parse } from '../../src/compile/svelteCsf/parse';

// oxlint-disable-next-line typescript/no-deprecated -- 使う側は modern: true で呼ぶ
export const parse: Parse = svelteParse;

/** A stories file with `meta` and `markup`. */
export const file = (markup: string, meta = '{ component: Button }'): string => `<script module>
  import { defineMeta } from '@soroe/soroe/svelte';
  import Button from './Button.svelte';
  const { Story } = defineMeta(${meta});
</script>

${markup}`;

/** The same with `preview.meta()`. */
export const factory = (markup: string): string => `<script module lang="ts">
  import preview from '#.storybook/preview';
  import Button from './Button.svelte';
  const meta = preview.type<{ args: { a: 1 } }>().meta({ component: Button });
  const { Story: S } = meta;
</script>

${markup}`;
