/**
 * What the catalog itself says, in the language of the toolbar: titles, names of stories, descriptions
 * and those of the props. English is in the stories and the components; ja.md and zh.md have the
 * descriptions by the id of the component or the story.
 */
import { languageOf } from '../stories/language';
import ja from './ja.md' with { type: 'text' };
import { NAMES } from './labels';
import { TITLES } from './titles';
import { PROPS_JA } from './propsJa';
import { PROPS_ZH } from './propsZh';
import zh from './zh.md' with { type: 'text' };

/** `## id` and the Markdown below it, by id. */
export function sectionsOf(markdown: string): Readonly<Record<string, string>> {
  return Object.fromEntries(
    markdown
      .split(/^## /mu)
      .slice(1)
      .map((section) => {
        const end = section.indexOf('\n');
        return [section.slice(0, end).trim(), section.slice(end).trim()];
      }),
  );
}

export const DESCRIPTIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  ja: sectionsOf(ja),
  zh: sectionsOf(zh),
};
const PROPS: typeof DESCRIPTIONS = { ja: PROPS_JA, zh: PROPS_ZH };

type Text = { kind: string; id: string; text: string };

/** For `parameters.docs.translate`. */
export function translate(
  { kind, id, text }: Text,
  { globals }: { globals: Record<string, unknown> },
): string | undefined {
  const language = languageOf(globals);
  if (kind === 'title') return TITLES[language]?.[text];
  if (kind === 'name') return NAMES[language]?.[text];
  // A long comment has line breaks where the code had them
  if (kind === 'arg') return PROPS[language]?.[text.replaceAll(/\s+/gu, ' ')];
  return DESCRIPTIONS[language]?.[id];
}
