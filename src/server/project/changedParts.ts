/**
 * Which parts of a file a change touches (src/server/project/usage.ts), found by comparing the file with how
 * it was: another component in the same file, a comment or a type changes nothing for a story.
 */
import { isScript, isStyles } from './graph';
import { cachedModuleNames, moduleNames, ownStyles, WHOLE } from './moduleNames';
import { EFFECTS, type ModuleNames } from './moduleTree';
import { LOAD, partOf, starPart } from './usage';

const COMMENTS = /\/\*[\s\S]*?\*\//gu;

/** Each part with what it says: its text, and where the names in it come from. */
function said(names: ModuleNames): Map<string, string> {
  const from = (local: string): string => {
    const binding = names.imports.get(local);
    return binding === undefined ? '' : `${local} = ${binding.name} of ${binding.spec}`;
  };
  const styles = ownStyles(names);
  const onLoad = names.bare.filter((spec) => !styles.includes(spec));
  const units = [...names.units].map(([name, unit]): [string, string] => {
    const imported = [...unit.refs].filter((ref) => !names.owner.has(ref)).map(from);
    return [name, [unit.text, ...styles, ...imported.toSorted()].join('\n')];
  });
  const exports = [...names.exports].map(([name, e]): [string, string] => [
    `export ${name}`,
    'from' in e ? `${e.from.name} of ${e.from.spec}` : `${e.local}\n${from(e.local)}`,
  ]);
  const stars = names.stars.map((spec): [string, string] => [starPart(spec), '']);
  const effects = [...onLoad, names.units.get(EFFECTS)?.text ?? ''].join('\n');
  return new Map([
    ...units,
    ...exports,
    ...stars,
    ...(effects === '' ? [] : [[LOAD, effects] as const]),
  ]);
}

/** `before` is undefined for a new file: all of it changed. */
export async function changedParts(
  file: string,
  before: string | undefined,
  after: string,
): Promise<string[]> {
  if (!isScript(file)) {
    const text = (s: string): string => (isStyles(file) ? s.replace(COMMENTS, '').trim() : s);
    return before !== undefined && text(before) === text(after) ? [] : [partOf(file, WHOLE)];
  }
  const [old, now] = await Promise.all([
    before === undefined ? undefined : moduleNames(file, before),
    cachedModuleNames(file, after),
  ]);
  const was = old === undefined ? new Map<string, string>() : said(old);
  const is = said(now);
  const parts = [...is.keys()].filter((part) => was.get(part) !== is.get(part));
  // Nothing asks for an export that is gone; what ran on loading is missed all the same
  if (was.has(LOAD) && !is.has(LOAD)) parts.push(LOAD);
  return parts.map((part) => partOf(file, part));
}
