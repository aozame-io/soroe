/**
 * Nuxt's auto-imports, done the simple way: find the names a file uses that Nuxt would import
 * for it (Vue and Nuxt APIs, the project's `composables/` and `utils/`, components in
 * `components/`) and add the import lines. Word matching, not a full scope analysis: a
 * local variable that shadows an auto-import name is left alone only when it is declared
 * with `const` / `let` / `var` / `function` / `import` in the same file.
 */
import { existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, sep } from 'node:path';

import { ownPath } from '../../../shared/ownPaths';

const transpiler = new Bun.Transpiler({ loader: 'tsx' });

export type ImportTable = Map<string, { from: string; name: string }>;

/** Nuxt 4 puts the app in `app/`; Nuxt 3 projects use the root. */
export function srcDirOf(root: string): string {
  // oxlint-disable-next-line node/no-sync -- Bun の dev サーバーに渡すプラグインの setup / onResolve は同期で答える
  return existsSync(join(root, 'app')) ? join(root, 'app') : root;
}

function exportsOf(file: string, code: string): string[] {
  try {
    return transpiler.scan(code).exports.filter((n) => n !== 'default');
  } catch {
    throw new Error(`nuxt: cannot read the exports of ${file}`);
  }
}

/** `Chart.client.vue`, `Chart.server.vue`, `Icon.global.vue`: where Nuxt runs or registers the component. */
const MODE = /\.(?:client|server|global)$/u;

/** `components/base/BaseButton.vue` → `BaseButton`; `components/form/Input.vue` → `FormInput`. */
export function componentName(componentsDir: string, file: string): string {
  const parts = relative(componentsDir, file)
    .slice(0, -extname(file).length)
    .replace(MODE, '')
    .split(sep)
    .flatMap((p) => p.split(/[-_]/u))
    .filter((p) => p !== '' && p !== 'index')
    .map((p) => p[0]?.toUpperCase() + p.slice(1));
  // Nuxt drops a directory prefix that the file name repeats
  const out: string[] = [];
  parts.forEach((part) => {
    const joined = out.join('');
    if (part.startsWith(joined) && joined !== '') out.length = 0;
    out.push(part);
  });
  return out.join('');
}

export async function buildTable(root: string): Promise<ImportTable> {
  const table: ImportTable = new Map();
  const add = (names: string[], from: string) => {
    names.forEach((name) => {
      if (!table.has(name)) table.set(name, { from, name });
    });
  };
  const app = ownPath('#internal/compile/frameworks/nuxt/mocks/app');
  const components = ownPath('#internal/compile/frameworks/nuxt/mocks/components');
  add(exportsOf(app, await Bun.file(app).text()), app);
  add(exportsOf(components, await Bun.file(components).text()), components);

  const src = srcDirOf(root);
  const patterns = ['{composables,utils}/*.{ts,js}', '{composables,utils}/*/index.{ts,js}'];
  const found = await Promise.all(
    patterns.map((p) => Array.fromAsync(new Bun.Glob(p).scan({ cwd: src }))),
  );
  const files = found.flat().map((rel) => join(src, rel));
  const sources = await Promise.all(files.map((file) => Bun.file(file).text()));
  files.forEach((file, i) => {
    add(exportsOf(file, sources[i] ?? ''), file);
  });
  const componentsDir = join(src, 'components');
  // A project without components of its own has no such folder, and a scan of it would throw
  if (!(await isDir(componentsDir))) return table;
  const vueFiles = await Array.fromAsync(new Bun.Glob('**/*.vue').scan({ cwd: componentsDir }));
  vueFiles.forEach((rel) => {
    const file = join(componentsDir, rel);
    const name = componentName(componentsDir, file);
    // Of a `.client` / `.server` pair the browser gets the client one, whichever is found first
    if (table.get(name)?.from.endsWith('.client.vue') === true) return;
    table.set(name, { from: file, name: 'default' });
    table.set(`Lazy${name}`, { from: file, name: 'default' });
  });
  return table;
}

async function isDir(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}

const IDENT = /[$A-Z_a-z][\w$]*/gu;

/** Names declared or imported in `code`, which must not be auto-imported again. */
function declared(code: string): Set<string> {
  const names = new Set<string>(
    [...code.matchAll(/\b(?:const|let|var|function|class)\s+([$A-Z_a-z][\w$]*)/gu)].flatMap(
      (m) => m[1] ?? [],
    ),
  );
  [...code.matchAll(/import\s+([^'"]*?)\s+from\s/gu)].forEach((m) => {
    [...(m[1] ?? '').matchAll(IDENT)].forEach((id) => {
      names.add(id[0]);
    });
  });
  [...code.matchAll(/(?:const|let|var)\s*[{[]([^}\]]*)[}\]]/gu)].forEach((m) => {
    [...(m[1] ?? '').matchAll(IDENT)].forEach((id) => {
      names.add(id[0]);
    });
  });
  return names;
}

function importLines(used: Iterable<string>, table: ImportTable, self: string): string {
  const lines: string[] = [];
  [...used].forEach((name) => {
    const entry = table.get(name);
    if (entry === undefined || entry.from === self) return;
    const spec = JSON.stringify(entry.from);
    lines.push(
      entry.name === 'default'
        ? `import ${name} from ${spec};`
        : `import { ${entry.name === name ? name : `${entry.name} as ${name}`} } from ${spec};`,
    );
  });
  return lines.join('\n');
}

/** Adds the auto-imports a TS/JS module (composable, util, plugin) uses. */
export function injectIntoModule(code: string, table: ImportTable, path: string): string {
  const skip = declared(code);
  const used = new Set([...code.matchAll(IDENT)].map((m) => m[0]).filter((n) => !skip.has(n)));
  const lines = importLines(
    [...used].filter((n) => !/^(?:Lazy)?[A-Z]/u.test(n) || table.get(n)?.name !== 'default'),
    table,
    path,
  );
  return lines === '' ? code : `${lines}\n${code}`;
}

/** Tag names used in a template, as PascalCase (`<product-card>` → `ProductCard`). */
function templateTags(template: string): Set<string> {
  const tags = new Set<string>();
  [...template.matchAll(/<([A-Za-z][\w-]*)/gu)].forEach((m) => {
    const tag = m[1] ?? '';
    tags.add(
      tag.includes('-')
        ? tag
            .split('-')
            .map((p) => p[0]?.toUpperCase() + p.slice(1))
            .join('')
        : tag,
    );
  });
  return tags;
}

/** Adds the auto-imports of an SFC to its `<script setup>` (adding one when there is none). */
export function injectIntoSfc(source: string, table: ImportTable, path: string): string {
  const setup = /<script\b([^>]*\bsetup\b[^>]*)>([\s\S]*?)<\/script>/u.exec(source);
  const template = /<template\b[^>]*>([\s\S]*)<\/template>/u.exec(source)?.[1] ?? '';
  const script = setup?.[2] ?? '';
  const skip = declared(source);
  const used = new Set<string>(
    [...`${script}\n${template}`.matchAll(IDENT)].filter((m) => !skip.has(m[0])).map((m) => m[0]),
  );
  templateTags(template).forEach((tag) => {
    if (!skip.has(tag)) used.add(tag);
  });
  const lines = importLines(used, table, path);
  if (lines === '') return source;
  if (setup === null) {
    const lang = /<script\b[^>]*\blang=["']ts["']/u.test(source) ? ' lang="ts"' : '';
    return `<script setup${lang}>\n${lines}\n</script>\n${source}`;
  }
  const at = setup.index + setup[0].indexOf('>') + 1;
  return `${source.slice(0, at)}\n${lines}${source.slice(at)}`;
}

/** True for project files Nuxt would auto-import into (not node_modules, not stories). */
export function isAppModule(root: string, path: string): boolean {
  const src = srcDirOf(root);
  return (
    path.startsWith(src + sep) &&
    !path.includes(`${sep}node_modules${sep}`) &&
    !/\.(?:stories|test|spec)\.[jt]sx?$/u.test(path) &&
    basename(dirname(path)) !== '.soroe'
  );
}
