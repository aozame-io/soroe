/**
 * Storybook's `setCustomElementsManifest()` (web components): a Custom Elements Manifest the
 * preview file hands over in the browser. Storybook 11 deprecates it for the framework's
 * `customElementsManifest` option, and so does Soroe; it is here so that a preview file that still
 * calls it keeps working. The manifest is kept where Storybook keeps it, for code that reads it.
 */
import { manifestDeclaration } from './cem';
import { cemArgTypes } from './cemArgTypes';
import type { ComponentDocInfo } from './types';

const KEY = '__STORYBOOK_CUSTOM_ELEMENTS_MANIFEST__';

/** Documents custom elements from `manifest`; it comes before what the build found. */
export function setCustomElementsManifest(manifest: unknown): void {
  Reflect.set(globalThis, KEY, manifest);
}

/** The manifest given to {@link setCustomElementsManifest}, if any. */
export function getCustomElementsManifest(): unknown {
  return Reflect.get(globalThis, KEY);
}

/** The docs of `tag` in that manifest, or undefined when there is none or it lacks the tag. */
export function runtimeElement(tag: string): ComponentDocInfo | undefined {
  const manifest = getCustomElementsManifest();
  const found = manifest === undefined ? undefined : manifestDeclaration(manifest, tag);
  if (found === undefined) return undefined;
  return {
    displayName: tag,
    description: found.description ?? found.summary ?? '',
    argTypes: cemArgTypes(found),
  };
}
