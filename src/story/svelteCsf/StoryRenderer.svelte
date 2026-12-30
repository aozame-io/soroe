<!-- Mounts a stories file with one of its stories showing. -->
<script lang="ts">
  import { setContext } from 'svelte';

  import { STORY_CONTEXT } from './context';

  let { Stories, content, asChild, play, args, storyContext, metaRender, onPlay, onArgs } =
    $props();

  setContext(STORY_CONTEXT, {
    get content() {
      return content;
    },
    get asChild() {
      return asChild;
    },
    get play() {
      return play;
    },
    get args() {
      return args;
    },
    get storyContext() {
      return storyContext;
    },
    get metaRender() {
      return metaRender;
    },
    get onPlay() {
      return onPlay;
    },
    get onArgs() {
      return onArgs;
    },
  });
</script>

<Stories />
