/** What code written in the Code tab can name: what the story's file names (src/compile/indexer/storyScope.ts). */
import { isRecord } from '../../../shared/guards';
import { STORY_SCOPES } from '../../../story/run/hookNames';

/** Name → value, for the file at `importPath`, once its module has run. */
export function scopeValues(importPath: string): Map<string, unknown> {
  const registry: unknown = Reflect.get(globalThis, Symbol.for(STORY_SCOPES));
  if (!(registry instanceof Map)) return new Map();
  const scope: unknown = registry.get(importPath);
  return new Map(
    Object.entries(isRecord(scope) ? scope : {}).flatMap(([name, value]) => {
      if (typeof value !== 'function') return [];
      try {
        const given: unknown = Reflect.apply(value, undefined, []);
        return [[name, given] as const];
      } catch {
        return []; // a framework's plugin gave it another name
      }
    }),
  );
}
