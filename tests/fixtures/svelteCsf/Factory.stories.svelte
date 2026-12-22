<script module lang="ts">
  import Box from './Box.svelte';
  import preview from './preview';

  /** Made with a factory. */
  const { Story } = preview.meta({ component: Box, args: { title: 'Meta' }, tags: ['meta'] });
</script>

<script lang="ts">
  let count = $state(1);
</script>

<Story name="Child" extend="Base story" args={{ tone: 'accent' }} tags={['kid']} />
<Story
  name="Base story"
  args={{ title: 'Base' }}
  tags={['base']}
  play={({ canvasElement }) => {
    count += 1;
    canvasElement.dataset['played'] = String(count);
  }}
>
  <p>base children</p>
</Story>
<Story name="Grandchild" extend="Child">
  {#snippet template(args, context)}<b>{context.name}: {args.title} {args.tone}</b>{/snippet}
</Story>
<div>
  <Story name="Plain" asChild><i>plain</i></Story>
</div>
<Story name="Not plain" extend="Plain" asChild={false} />
<Story name="Live" args={{ title: `n${count}`, onpick: () => count }}>
  <button type="button" onclick={() => (count += 1)}>more</button>
</Story>
