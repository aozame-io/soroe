/** The module of each renderer: a built-in one by name, or one of the project's. */
import { isAbsolute } from 'node:path';

import type { RendererName } from '../../shared/options/define';
import { ownPath } from '../../shared/ownPaths';

const BUILTIN_RENDERERS: Record<RendererName, string> = {
  react: ownPath('#internal/story/renderers/react'),
  vanilla: ownPath('#internal/story/renderers/vanilla'),
  hono: ownPath('#internal/story/renderers/hono'),
  preact: ownPath('#internal/story/renderers/preact'),
  vue: ownPath('#internal/story/renderers/vue'),
  svelte: ownPath('#internal/story/renderers/svelte'),
  lit: ownPath('#internal/story/renderers/lit'),
  angular: ownPath('#internal/story/renderers/angular'),
};

export function isBuiltinRenderer(name: string): name is RendererName {
  return Object.hasOwn(BUILTIN_RENDERERS, name);
}

export function resolveRenderer(name: string, abs: (p: string) => string): string {
  if (isBuiltinRenderer(name)) return BUILTIN_RENDERERS[name];
  return name.startsWith('.') || isAbsolute(name) ? abs(name) : name;
}
