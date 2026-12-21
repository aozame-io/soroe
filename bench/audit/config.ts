// Storybook config variants for the audit runs (were two shell scripts).
//   bun config.ts lean  <fixture-dir>   writes .storybook-lean = the fixture's .storybook with the work soroe
//                                       does not do switched off (react-docgen / vue-docgen / svelte docgen,
//                                       component manifests). Same addons.
//   bun config.ts match <fixture-dir>   writes .storybook-match = the fixture's .storybook doing the same work as
//                                       soroe: docgen ON (Storybook 11's docgen server, which feeds Controls and the
//                                       args table), autodocs, a11y, the same addons; switched off only the component
//                                       manifests, which soroe has no counterpart for. (Turning docgenServer off as
//                                       well makes Storybook fall back to the react-docgen package instead.)
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function writeConfig(kind: 'lean' | 'match', d: string): void {
  const out = join(d, `.storybook-${kind}`);
  rmSync(out, { recursive: true, force: true });
  cpSync(join(d, '.storybook'), out, { recursive: true });
  const m = join(out, 'main.ts');
  let text = readFileSync(m, 'utf8');
  if (kind === 'lean') {
    text = text.replace('options: {}', 'options: { docgen: false } as never');
    text = text.replace(
      /^ {2}core: /mu,
      '  typescript: { reactDocgen: false },\n  features: { componentsManifest: false, experimentalComponentsManifest: false, docgenServer: false } as never,\n  core: ',
    );
  } else {
    text = text.replace(
      /^ {2}core: /mu,
      '  features: { componentsManifest: false, experimentalComponentsManifest: false } as never,\n  core: ',
    );
  }
  writeFileSync(m, text);
}

if (import.meta.main) {
  const [kind, dir] = process.argv.slice(2);
  if ((kind !== 'lean' && kind !== 'match') || !dir)
    throw new Error('usage: config.ts <lean|match> <fixture-dir>');
  writeConfig(kind, dir);
}
