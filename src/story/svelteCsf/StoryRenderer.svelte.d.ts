import type { Component } from 'svelte';

import type { Rendering } from './context';

declare const StoryRenderer: Component<Rendering & { Stories: Component }>;
export default StoryRenderer;
