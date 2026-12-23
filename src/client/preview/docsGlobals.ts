import { readAnnotations } from '../../csf/annotations';
import { deepMerge } from '../../story/compose';
import type { Globals, Parameters } from '../../types';
import { serializeArgs } from '../serialize';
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
