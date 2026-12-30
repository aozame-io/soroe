/** `'my story!'` → `MyStory`: the export name of a `<Story>` that has only a `name`. */
import { sanitize } from '../../shared/csf/csf';

export function storyNameToExportName(name: string): string {
  return sanitize(name.replaceAll(/(?<cap>[A-Z])/gu, ' $<cap>').trim())
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** The tag Storybook gives to every story written in Svelte. */
export const SVELTE_CSF_TAG = 'svelte-csf-v5';
