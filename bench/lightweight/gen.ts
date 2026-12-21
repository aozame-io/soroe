/**
 * Writes one project per tool into WORK, all holding the same catalog (examples/apps/<framework>,
 * play functions removed). Also lists every story in WORK/stories-<framework>.json for the checks.
 *
 * Then installs each project with bun (soroe from WORK/soroe.tgz, which run.ts packs from this
 * checkout the way npm would get it).
 *
 * usage: bun gen.ts <work-dir> [tool...]
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { TOOLS, type Framework, type StoryRef, type Tool } from './tools';

const here = import.meta.dir;
const repo = path.resolve(here, '../..');
const apps = path.join(repo, 'examples/apps');

const [workArg, ...only] = process.argv.slice(2);
if (workArg === undefined) throw new Error('usage: bun gen.ts <work-dir> [tool...]');
const work = path.resolve(workArg);

const write = (file: string, text: string): void => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};

/** The story file without its play functions (and without the import that brings them in). */
export function stripPlays(src: string): string {
  return (
    src
      .replaceAll(/^import \{[^}]*\} from '\.\.\/\.\.\/\.\.\/shared\/plays';\n/gmu, '')
      .replaceAll(/,\s*play: \w+,?(?=\s*\})/gu, '')
      .replaceAll(/\{\s*play: \w+\s*\}/gu, '{}')
      // shared/ is copied into each project (bare imports such as msw resolve from there)
      .replaceAll("'../../../shared/", "'../../shared/")
  );
}

type StoryFile = {
  readonly base: string;
  readonly title: string;
  readonly exports: readonly string[];
  readonly csf: string;
};

function storyFiles(framework: Framework): StoryFile[] {
  const dir = path.join(apps, framework, 'src/components');
  return readdirSync(dir)
    .filter((f) => /\.stories\.tsx?$/u.test(f))
    .toSorted()
    .map((f) => {
      const csf = stripPlays(readFileSync(path.join(dir, f), 'utf8'));
      if (csf.includes('play:')) throw new Error(`${f}: a play function was left in`);
      const title = /title: '([^']+)'/u.exec(csf)?.[1];
      if (title === undefined) throw new Error(`${f}: no title`);
      const exports = [...csf.matchAll(/^export const (\w+)/gmu)].map((m) => m[1] ?? '');
      return { base: f.replace(/\.stories\.tsx?$/u, ''), title, exports, csf };
    });
}

function wrapper(tool: Tool, file: StoryFile, csfImport: string): string {
  const fn = tool.form === 'ladle' ? 'ladle' : 'storylite';
  const lines = [
    `import { ${fn} } from '../../adapters/react';`,
    `import * as csf from '${csfImport}';`,
    '',
    // StoryLite picks the renderer per story file from parameters.renderer.
    tool.form === 'storylite'
      ? `export default { title: '${file.title}', parameters: { renderer: 'react' } };`
      : `export default { title: '${file.title}' };`,
    '',
    ...file.exports.map((e) => `export const ${e} = ${fn}(csf, '${e}');`),
  ];
  return `${lines.join('\n')}\n`;
}

function histoireStory(file: StoryFile): string {
  const variants = file.exports
    .map((e) => `    <Variant title="${e}"><component :is="s.${e}" /></Variant>`)
    .join('\n');
  const table = file.exports.map((e) => `  ${e}: histoire(csf, '${e}'),`).join('\n');
  return `<script setup lang="ts">
import { histoire } from '../../adapters/vue';
import * as csf from './${file.base}.csf';

const s = {
${table}
};
</script>

<template>
  <Story title="${file.title}">
${variants}
  </Story>
</template>
`;
}

function generate(tool: Tool): void {
  const root = path.join(work, tool.name);
  // Keep node_modules (installs are slow); replace everything else.
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.name !== 'node_modules' && entry.name !== 'bun.lock')
      rmSync(path.join(root, entry.name), { recursive: true, force: true });
  }
  const src = path.join(apps, tool.framework, 'src');
  const isSoroe = tool.name.startsWith('soroe');
  const isStorybook = tool.name.startsWith('storybook');
  const deps: Record<string, string> = { ...tool.deps };
  // soroe is this checkout, packed by run.ts as npm would get it; the others get a stub for @soroe/soroe/test.
  if (isSoroe) deps['@soroe/soroe'] = 'file:../soroe.tgz';
  else if (!isStorybook) deps['@soroe/soroe'] = 'file:../stub-soroe';
  write(
    path.join(root, 'package.json'),
    `${JSON.stringify({ name: `lw-${tool.name}`, private: true, type: 'module', devDependencies: deps }, null, 2)}\n`,
  );
  const ext = tool.framework === 'react' ? '.tsx' : '.ts';
  write(
    path.join(root, `src/preview${ext}`),
    readFileSync(path.join(src, `preview${ext}`), 'utf8').replaceAll(
      "'../../shared/",
      "'../shared/",
    ) + (tool.appendToPreview ?? ''),
  );
  cpSync(path.join(apps, 'shared'), path.join(root, 'shared'), { recursive: true });
  if (tool.form !== 'csf')
    cpSync(path.join(here, 'templates/adapters'), path.join(root, 'adapters'), { recursive: true });
  write(
    path.join(root, 'tsconfig.json'),
    `${JSON.stringify({ compilerOptions: { jsx: 'react-jsx', module: 'esnext', moduleResolution: 'bundler', target: 'es2022', skipLibCheck: true } }, null, 2)}\n`,
  );
  const compDir = path.join(src, 'components');
  for (const f of readdirSync(compDir)) {
    if (/\.stories\.tsx?$/u.test(f)) continue;
    const text = readFileSync(path.join(compDir, f), 'utf8').replaceAll(
      "'../../../shared/",
      "'../../shared/",
    );
    write(path.join(root, 'src/components', f), text);
  }
  for (const file of storyFiles(tool.framework)) {
    const out = path.join(root, 'src/components');
    if (tool.form === 'csf') write(path.join(out, `${file.base}.stories${ext}`), file.csf);
    else {
      write(path.join(out, `${file.base}.csf${ext}`), file.csf);
      if (tool.form === 'histoire')
        write(path.join(out, `${file.base}.story.vue`), histoireStory(file));
      else
        write(
          path.join(out, `${file.base}.stories.tsx`),
          wrapper(tool, file, `./${file.base}.csf`),
        );
    }
  }
  for (const [rel, text] of Object.entries(tool.files)) write(path.join(root, rel), text);
}

mkdirSync(work, { recursive: true });
cpSync(path.join(here, 'templates/stub-soroe'), path.join(work, 'stub-soroe'), { recursive: true });
for (const fw of ['react', 'vue'] as const) {
  const stories: StoryRef[] = storyFiles(fw).flatMap((f) =>
    f.exports.map((name, index) => ({ title: f.title, name, file: f.base, index })),
  );
  write(path.join(work, `stories-${fw}.json`), `${JSON.stringify(stories, null, 2)}\n`);
}
for (const tool of TOOLS) {
  if (only.length > 0 && !only.includes(tool.name)) continue;
  mkdirSync(path.join(work, tool.name), { recursive: true });
  generate(tool);
  const root = path.join(work, tool.name);
  // The tarball keeps its name across checkouts: drop the installed copy so it is unpacked again.
  rmSync(path.join(root, 'node_modules/@soroe/soroe'), { recursive: true, force: true });
  const r = Bun.spawnSync(['bun', 'install'], { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  if (r.exitCode !== 0) throw new Error(`bun install failed in ${root}:\n${r.stderr.toString()}`);
  console.log(`  set up ${tool.name}`);
}
