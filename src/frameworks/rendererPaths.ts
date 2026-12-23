/** The module of each renderer: a built-in one by name, or one of the project's. */
import { isAbsolute } from 'node:path';

import type { RendererName } from '../options/define';
import { ownPath } from '../ownPaths';

const BUILTIN_RENDERERS: Record<RendererName, string> = {
  react: ownPath('#internal/renderers/react'),
  vanilla: ownPath('#internal/renderers/vanilla'),
  hono: ownPath('#internal/renderers/hono'),
  preact: ownPath('#internal/renderers/preact'),
  vue: ownPath('#internal/renderers/vue'),
  svelte: ownPath('#internal/renderers/svelte'),
  lit: ownPath('#internal/renderers/lit'),
  angular: ownPath('#internal/renderers/angular'),
};

export function isBuiltinRenderer(name: string): name is RendererName {
  return Object.hasOwn(BUILTIN_RENDERERS, name);
}

export function resolveRenderer(name: string, abs: (p: string) => string): string {
  if (isBuiltinRenderer(name)) return BUILTIN_RENDERERS[name];
  return name.startsWith('.') || isAbsolute(name) ? abs(name) : name;
}
