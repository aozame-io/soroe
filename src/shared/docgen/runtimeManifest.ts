/**
 * Storybook's `setCustomElementsManifest()` (web components): a Custom Elements Manifest the
 * preview file hands over in the browser. Storybook 11 deprecates it for the framework's
 * `customElementsManifest` option, and so does Soroe; it is here so that a preview file that still
 * calls it keeps working. The manifest is kept where Storybook keeps it, for code that reads it.
 */
import type { ComponentDocInfo } from '../../compile/docgen/types';
import { read } from '../model/read';
import { manifestDeclaration } from './cem';
import { cemArgTypes } from './cemArgTypes';
import { Manifest } from './cemModel';

const KEY = '__STORYBOOK_CUSTOM_ELEMENTS_MANIFEST__';

/** Documents custom elements from `manifest`; it comes before what the build found. */
export function setCustomElementsManifest(manifest: unknown): void {
  Reflect.set(globalThis, KEY, manifest);
}

/** The manifest given to {@link setCustomElementsManifest}, if any. */
export function getCustomElementsManifest(): unknown {
  return Reflect.get(globalThis, KEY);
}

let checked: { given: unknown; manifest: Manifest | undefined } | undefined;

/** The same as its model gives it: checked once, though each element asks for it. */
function checkedManifest(): Manifest | undefined {
  const given = getCustomElementsManifest();
  if (checked?.given !== given || checked === undefined)
    checked = { given, manifest: read(Manifest, given) };
  return checked.manifest;
}

/** The docs of `tag` in that manifest, or undefined when there is none or it lacks the tag. */
export function runtimeElement(tag: string): ComponentDocInfo | undefined {
  const manifest = checkedManifest();
  const found = manifest === undefined ? undefined : manifestDeclaration(manifest, tag);
  if (found === undefined) return undefined;
  return {
    displayName: tag,
    description: found.description ?? found.summary ?? '',
    argTypes: cemArgTypes(found),
  };
}
