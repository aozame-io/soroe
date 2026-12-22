<script module lang="ts">
  import { defineMeta, type Args } from '@soroe/soroe/svelte';
  import { expect, fn } from '@soroe/soroe/test';

  import Panel from './Panel.svelte';

  /** A box that opens and closes. These stories are written in Svelte. */
  const { Story } = defineMeta({
    title: 'Components/Panel',
    component: Panel,
    tags: ['autodocs'],
    args: { title: 'Details', ontoggle: fn() },
    argTypes: { tone: { control: 'radio', options: ['plain', 'accent'] } },
  });
</script>

<script lang="ts">
  let count = $state(0);
</script>

{#snippet withFooter(args: Args<typeof Story>)}
  <Panel {...args}>
    {args.tone} tone
    {#snippet footer()}<small>Footer</small>{/snippet}
  </Panel>
{/snippet}

<Story name="Args only" args={{ tone: 'accent' }} />

<!-- The children go to the component of the meta. -->
<Story
  name="With children"
  play={async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Details' }));
    await expect(args.ontoggle).toHaveBeenCalledWith(false);
    await expect(canvas.queryByText('I am inside')).toBeNull();
  }}
>
  <p>I am inside</p>
</Story>

<Story name="Shared template" args={{ tone: 'accent' }} template={withFooter} />

<Story name="Inline template" args={{ title: 'Inline' }}>
  {#snippet template(args, context)}
    <Panel {...args}>{context.name}: {args.title}</Panel>
  {/snippet}
</Story>

<!-- `play` reads the state of the component on screen. -->
<Story
  name="State"
  exportName="OwnState"
  asChild
  tags={['!autodocs']}
  play={async ({ canvas, userEvent }) => {
    count = 0;
    await userEvent.click(canvas.getByRole('button', { name: /clicked/u }));
    await expect(count).toBe(1);
    await expect(canvas.getByRole('button')).toHaveTextContent('clicked 1');
  }}
>
  <button type="button" onclick={() => (count += 1)}>clicked {count}</button>
</Story>
