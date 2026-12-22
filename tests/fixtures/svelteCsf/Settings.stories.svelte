<script module lang="ts">
  import { defineMeta } from '@soroe/soroe/svelte';

  import Box from './Box.svelte';

  /** What the file says. */
  const { Story } = defineMeta({
    component: Box,
    parameters: { layout: 'fullscreen', docs: { toc: true } },
  });
</script>

<script lang="ts">
  let open = $state(false);
</script>

<!-- What the story says. -->
<Story
  name="Named by hand"
  exportName="Named"
  args={{ title: 'Own' }}
  parameters={{ backgrounds: { value: 'dark' }, docs: { source: { language: 'svelte' } } }}
/>
<!-- Not shown: the story has its own. -->
<Story name="Described" parameters={{ docs: { description: { story: 'Its own.' } } }} />
<Story name="Toggle" args={{ title: open ? 'on' : 'off' }}>
  <button type="button" onclick={() => (open = !open)}>toggle</button>
</Story>
