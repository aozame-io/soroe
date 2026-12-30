/** The descriptions and the subtitle of a docs page, from parameters, JSDoc or docgen. */
import { docgenDescription } from '../../../shared/docgen/argTypes';
import { isRecord, stringOr } from '../../../shared/guards';
import type { IndexEntry } from '../../../shared/types';
import { markdownish, rendered } from '../docsParts';
import { componentIdOf, type Translate } from '../docsTranslate';
import { setLang } from '../dom';

export type DocsParams = {
  description?: unknown;
  lang?: unknown;
  source?: unknown;
  disable?: unknown;
  subtitle?: unknown;
  canvas?: unknown;
  story?: unknown;
};

export function docsParams(parameters: Record<string, unknown>): DocsParams {
  const { docs } = parameters;
  return isRecord(docs) ? docs : {};
}

function descriptionOf(params: DocsParams, key: 'component' | 'story'): string | undefined {
  return isRecord(params.description) ? stringOr(params.description[key]) : undefined;
}

/** `text` is Markdown and wins over `html`, which was made from a comment. */
function description(
  text: string | undefined,
  html: string | undefined,
  translate: (text: string) => string | undefined,
  lang: unknown,
): HTMLElement | null {
  const own = text ?? html;
  if (own === undefined) return null;
  const markdown = translate(own) ?? text;
  const el = markdown === undefined ? rendered(own) : markdownish(markdown);
  setLang(el, lang);
  return el;
}

/** The component's description: `docs.description.component`, the meta's JSDoc, else docgen's. */
export function componentDescription(
  parameters: Record<string, unknown>,
  component: unknown,
  entry: IndexEntry,
  translate: Translate,
): HTMLElement | null {
  const jsdoc = entry.description;
  return description(
    descriptionOf(docsParams(parameters), 'component') ??
      (jsdoc === undefined ? docgenDescription(component) : undefined),
    jsdoc,
    (text) => translate({ kind: 'component', id: componentIdOf(entry.id), text }),
    docsParams(parameters).lang,
  );
}

/** A story's description: `docs.description.story`, else its JSDoc. */
export const storyDescription = (
  parameters: Record<string, unknown>,
  { id, description: jsdoc }: IndexEntry,
  translate: Translate,
): HTMLElement | null =>
  description(
    descriptionOf(docsParams(parameters), 'story'),
    jsdoc,
    (text) => translate({ kind: 'story', id, text }),
    docsParams(parameters).lang,
  );

/** Storybook's `<Subtitle />`: `parameters.componentSubtitle`, else `docs.subtitle`. */
export const subtitleOf = (parameters: Record<string, unknown>): string | undefined =>
  stringOr(parameters['componentSubtitle']) ?? stringOr(docsParams(parameters).subtitle);
