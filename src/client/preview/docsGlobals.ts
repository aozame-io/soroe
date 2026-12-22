import { readAnnotations } from '../../annotations';
import { deepMerge } from '../../compose';
import type { Globals, Parameters } from '../../types';
import { serializeArgs } from '../serialize';
import { applyDocsTheme, applyGlobals } from './dom';

/**
 * Applies the globals and the docs theme to a docs page. Returns the parameters that count for the page as a whole, such
 * as the backgrounds to choose from, for the manager.
 */
export function applyToDocs(
  root: HTMLElement,
  globals: Globals,
  preview: unknown,
  meta?: unknown,
): Parameters {
  const layers = [preview, meta].map((from) => readAnnotations(from).parameters);
  const parameters = deepMerge(...layers);
  applyDocsTheme(root, preview, meta);
  applyGlobals(globals, parameters);
  return serializeArgs(parameters);
}
