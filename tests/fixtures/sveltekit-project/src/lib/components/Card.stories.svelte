<script module lang="ts">
  import { defineMeta } from '@soroe/soroe/svelte';
  import { expect } from '@soroe/soroe/test';

  import Card from './Card.svelte';

  const { Story } = defineMeta({ title: 'Rich/Card', component: Card, args: { title: 'Hello' } });
</script>

<Story name="Plain" />

<Story
  name="With children"
  args={{ title: 'Kids' }}
  play={async ({ canvas }) => {
    await expect(canvas.getByText('inside')).toBeVisible();
    await expect(canvas.getByRole('heading')).toHaveTextContent('Kids');
  }}
>
  <em>inside</em>
</Story>
