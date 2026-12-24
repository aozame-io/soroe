/**
 * Formulas drawn by MathJax (`mathjax-full`, Apache-2.0), which the app installs. An entry of its own,
 * `@soroe/diagram/math`: an app without formulas needs neither. It is loaded with the first page that has some.
 */
import type { Formulas } from '../draw/formulas';

export type { Formula, FormulaKind, Formulas } from '../draw/formulas';

/** Loads MathJax, once. Give it to the editor as `formulas`, and what it gives to `drawSvg`. */
export async function mathjax(): Promise<Formulas> {
  const { formulas } = await import('./mathjaxFormulas');
  return formulas;
}
