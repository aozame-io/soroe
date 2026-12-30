<!-- The `Story` component of `defineMeta()`: hands over its props, or renders the story if it is the current one. -->
<script lang="ts">
  import { getContext } from 'svelte';

  import { STORY_CONTEXT } from './context';
  import { storyNameToExportName } from './names';

  let {
    children,
    name,
    exportName: ownExportName,
    play,
    template,
    asChild,
    args,
    extend,
    ...rest
  } = $props();

  const exportName = ownExportName ?? storyNameToExportName(name);
  const context = getContext(STORY_CONTEXT);
  const collecting = context && 'collect' in context;
  if (collecting)
    context.collect(exportName, {
      ...rest,
      name,
      play,
      args,
      asChild,
      content: Boolean(children || template),
    });

  const rendering = $derived(context && !collecting ? context : undefined);
  const story = $derived(rendering?.content === exportName ? rendering : undefined);
  const Component = $derived(story?.storyContext.component);

  $effect(() => {
    if (play && rendering?.play === exportName)
      rendering.onPlay(rendering.storyContext.canvasElement, play);
  });
  $effect(() => {
    rendering?.onArgs(exportName, args, rendering.storyContext);
  });
</script>

{#if story}
  {#if template}
    {@render template(story.args, story.storyContext)}
  {:else if children}
    {#if story.asChild || !Component}
      {@render children()}
    {:else}
      <Component {...story.args} {children} />
    {/if}
  {:else if story.metaRender}
    {@render story.metaRender(story.args, story.storyContext)}
  {:else if Component}
    <Component {...story.args} />
  {:else}
    <p>
      Nothing to render: give the story children or a template, or set `component` in defineMeta().
    </p>
  {/if}
{/if}
