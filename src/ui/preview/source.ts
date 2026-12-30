/**
 * The snippet shown in the Code panel and under each story of a docs page.
 *
 * `parameters.docs.source` (same keys as Storybook):
 * - `code`: show this text as-is
 * - `type`: `'code'` = the story's source as written, `'dynamic'` = generated from the current
 *   args (renderers with `sourceSnippet`), `'auto'` (default) = dynamic unless the story has its own `render`
 * - `transform(code, context)`: rewrite the snippet (may be async)
 * - `language`: for highlighting and the label (default `tsx`)
 * - `format: false`: keep the original indentation
 * - `dark`: the code in the dark theme (`false`: the light one) whatever the page's is
 *
 * The props of `<Source>` are the same keys and win over the parameters.
 */
import { isRecord, stringOr } from '../../shared/guards';
import type { Args, IndexEntry, RendererModule } from '../../shared/types';
import type { PreparedStory } from '../../story/run/compose';
import { dedent } from '../common/highlight';
import { originalSource } from './storySources';

export type SourceInfo = { code: string; language: string; dark?: boolean | undefined };
/** `parameters.docs.source`, or the same keys as props of `<Source>`. */
export type SourceSettings = Record<string, unknown>;

type SourceParams = {
  code?: string | undefined;
  type: 'auto' | 'code' | 'dynamic';
  transform?: ((code: string, context: unknown) => unknown) | undefined;
  language?: string | undefined;
  format: boolean;
  dark?: boolean | undefined;
};

const given = (settings: SourceSettings): SourceSettings =>
  Object.fromEntries(Object.entries(settings).filter(([, v]) => v !== undefined));

function sourceParams(parameters: Record<string, unknown>, props: SourceSettings): SourceParams {
  const docs = isRecord(parameters['docs']) ? parameters['docs'] : {};
  const src = { ...(isRecord(docs['source']) ? docs['source'] : {}), ...given(props) };
  const { type, transform } = src;
  return {
    code: stringOr(src['code']),
    type: type === 'code' || type === 'dynamic' ? type : 'auto',
    transform:
      typeof transform === 'function'
        ? (code, context): unknown => {
            const out: unknown = Reflect.apply(transform, undefined, [code, context]);
            return out;
          }
        : undefined,
    language: stringOr(src['language']),
    format: src['format'] !== false,
    dark: typeof src['dark'] === 'boolean' ? src['dark'] : undefined,
  };
}

const CUSTOM_RENDER = /\brender\s*[:(]/u;

function pick(
  p: SourceParams,
  original: string | undefined,
  generated: string | undefined,
): string | undefined {
  if (p.code !== undefined) return p.code;
  if (p.type === 'code') return original ?? generated;
  if (p.type === 'dynamic') return generated ?? original;
  const hasCustomRender = original !== undefined && CUSTOM_RENDER.test(original);
  return hasCustomRender || generated === undefined ? original : generated;
}

export async function sourceFor(
  prepared: PreparedStory,
  entry: IndexEntry | undefined,
  args: Args,
  renderer: RendererModule,
  props: SourceSettings = {},
): Promise<SourceInfo | undefined> {
  const p = sourceParams(prepared.parameters, props);
  const generated = renderer.sourceSnippet?.(
    prepared.component,
    args,
    prepared.name,
    prepared.parameters,
  );
  let code = pick(p, originalSource(entry), generated);
  if (code === undefined) return undefined;
  if (p.transform !== undefined) {
    const context = {
      id: prepared.id,
      name: prepared.name,
      title: prepared.title,
      args,
      parameters: prepared.parameters,
    };
    try {
      const out: unknown = await p.transform(code, context);
      if (typeof out === 'string') code = out;
    } catch (error) {
      // A throwing `transform` must not keep the story from rendering: show the untransformed code.
      console.error(error);
    }
  }
  return { code: p.format ? dedent(code) : code, language: p.language ?? 'tsx', dark: p.dark };
}
