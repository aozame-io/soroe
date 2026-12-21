import type { PreparedStory } from '../../compose';
/** Reads the user's preview file (global decorators, parameters, toolbar globals) without trusting its shape. */
import { isRecord, stringOr } from '../../guards';
import type { Globals, GlobalType, IndexEntry, RendererModule } from '../../types';

function isGlobalType(v: unknown): v is GlobalType {
  return (
    isRecord(v) &&
    (v['toolbar'] === undefined || (isRecord(v['toolbar']) && Array.isArray(v['toolbar']['items'])))
  );
}

export function globalTypesOf(preview: unknown): Record<string, GlobalType> {
  const raw = isRecord(preview) && isRecord(preview['globalTypes']) ? preview['globalTypes'] : {};
  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, GlobalType] => isGlobalType(entry[1])),
  );
}

export function initialGlobalsOf(preview: unknown): Globals {
  const defaults = Object.fromEntries(
    Object.entries(globalTypesOf(preview))
      .filter(([, g]) => g.defaultValue !== undefined)
      .map(([k, g]): [string, unknown] => [k, g.defaultValue]),
  );
  const initial =
    isRecord(preview) && isRecord(preview['initialGlobals']) ? preview['initialGlobals'] : {};
  return { ...defaults, ...initial };
}

/**
 * The snippet shown in the Code panel: an explicit `parameters.docs.source.code`, else the
 * original story source when the story has its own `render`, else a generated JSX snippet.
 */
export function sourceFor(
  prepared: PreparedStory,
  entry: IndexEntry | undefined,
  args: Record<string, unknown>,
  renderer: RendererModule,
): string | undefined {
  const docs = isRecord(prepared.parameters['docs']) ? prepared.parameters['docs'] : {};
  const custom = isRecord(docs['source']) ? stringOr(docs['source']['code']) : undefined;
  if (custom !== undefined) return custom;
  const generated = renderer.sourceSnippet?.(prepared.component, args, prepared.name);
  const original = entry?.source;
  const hasCustomRender = original !== undefined && /\brender\s*[:(]/u.test(original);
  return hasCustomRender || generated === undefined ? original : generated;
}

export function parseJsonParam(v: string | null): Record<string, unknown> | undefined {
  if (v === null || v === '') return undefined;
  try {
    const parsed: unknown = JSON.parse(v);
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}
