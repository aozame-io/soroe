/**
 * `parameters.docs.translate`: the words of docs pages, and of the args in Controls, in the language
 * the reader chose. Storybook has none. Without it nothing here does anything.
 */
import { isRecord, stringOr } from '../../guards';
import type { ArgTypes, Globals, Parameters } from '../../types';

/** A text on a docs page, for `parameters.docs.translate`. */
export type DocsText = {
  /**
   * `title`: a part of the page's title. `name`: of a story. `subtitle`, `component` and `story`: the
   * subtitle and the descriptions. `arg`: the description of an arg.
   */
  kind: 'title' | 'name' | 'subtitle' | 'component' | 'story' | 'arg';
  /** Id of the story, else of the component (`components-button`), of an arg with its name (`components-button--size`). */
  id: string;
  /** What is shown without a translation. HTML when a description comes from a comment in the code. */
  text: string;
};

export type Translate = (text: DocsText) => string | undefined;

const none: Translate = () => undefined;

function translateOf({ docs }: Parameters): unknown {
  return isRecord(docs) ? docs['translate'] : undefined;
}

export const isTranslated = (parameters: Parameters): boolean =>
  typeof translateOf(parameters) === 'function';

/** The project's `docs.translate` for these globals. Its answer is Markdown for descriptions. */
export function translator(parameters: Parameters, globals: Globals): Translate {
  const translate = translateOf(parameters);
  if (typeof translate !== 'function') return none;
  return (text) => {
    try {
      return stringOr(Reflect.apply(translate, undefined, [text, { globals }]));
    } catch (error) {
      console.error('[soroe] parameters.docs.translate failed', error);
      return undefined;
    }
  };
}

/** The arg types with their descriptions translated: the same object when there is nothing to translate. */
export function translateArgTypes(
  argTypes: ArgTypes,
  storyId: string,
  translate: Translate,
): ArgTypes {
  if (translate === none) return argTypes;
  const id = componentIdOf(storyId);
  return Object.fromEntries(
    Object.entries(argTypes).map(([name, argType]) => {
      const { description: text } = argType;
      const description =
        text === undefined ? undefined : translate({ kind: 'arg', id: `${id}--${name}`, text });
      return [name, description === undefined ? argType : { ...argType, description }];
    }),
  );
}

/** The id all stories and the docs page of a component begin with. */
export const componentIdOf = (id: string): string => id.split('--')[0] ?? id;

/** What the page's language has of an MDX page: `export const translations = { ja: Ja }`. */
export function translatedContent(
  page: Record<string, unknown>,
  parameters: Parameters,
  globals: Globals,
): unknown {
  const { translations } = page;
  if (!isRecord(translations)) return page['default'];
  const i18n = isRecord(parameters['i18n']) ? parameters['i18n'] : {};
  const locale = stringOr(globals['locale']) ?? stringOr(i18n['defaultLocale'], '');
  // `ja-JP` is `ja` where the page has no words for the country
  return translations[locale] ?? translations[locale.split(/[-_]/u)[0] ?? ''] ?? page['default'];
}
