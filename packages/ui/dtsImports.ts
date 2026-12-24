/**
 * Declarations without the imports that nothing uses, for the packages beside this one. `dts-bundle-generator`
 * keeps the imports of every file it reads. A type of `@soroe/ui`, or one more file with a type of the
 * framework, brings `JSX` a second time from another place, which TypeScript refuses.
 */
export function onlyUsed(dts: string): string {
  const imports = /^import \{ (?<names>[^}]+) \} from (?<from>.+);$/gmu;
  const rest = dts.replaceAll(imports, '');
  return dts.replaceAll(imports, (_, names: string, from: string) => {
    const used = names
      .split(', ')
      .filter((name) => new RegExp(`(?<![.\\w])${name}\\b`, 'u').test(rest));
    return used.length === 0 ? '' : `import { ${used.join(', ')} } from ${from};`;
  });
}
