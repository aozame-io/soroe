import { serializeArgs } from '../../shared/channel/serialize';
import { readAnnotations } from '../../shared/csf/annotations';
import type { Globals, Parameters } from '../../shared/types';
import { deepMerge } from '../../story/run/compose';
import { docsTheme } from './docsTheme';
import { applyDocsGlobals } from './dom';

/**
 * Applies the globals and the docs theme to a docs page. Returns the parameters that count for the page as a whole, such
 * as the backgrounds to choose from, for the manager.
 */
export function applyToDocs(globals: Globals, preview: unknown, meta?: unknown): Parameters {
  const layers = [preview, meta].map((from) => readAnnotations(from).parameters);
  const parameters = deepMerge(...layers);
  docsTheme.apply(preview, meta);
  applyDocsGlobals(globals);
  return serializeArgs(parameters);
}
