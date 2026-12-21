import { relative } from 'node:path';

import type { ResolvedConfig } from './config';
import { autoTitle, isExportStory, sanitize, storyNameFromExport, toId } from './csf';
import type { IndexEntry, StoryIndex } from './types';

const transpilers = new Map<string, Bun.Transpiler>();
function transpilerFor(file: string): Bun.Transpiler {
  const loader = file.endsWith('.tsx')
    ? 'tsx'
    : file.endsWith('.ts')
      ? 'ts'
      : file.endsWith('.jsx')
        ? 'jsx'
        : 'js';
  let t = transpilers.get(loader);
  if (!t) transpilers.set(loader, (t = new Bun.Transpiler({ loader })));
  return t;
}

export async function findStoryFiles(
  config: Pick<ResolvedConfig, 'root' | 'stories'>,
): Promise<string[]> {
  const files = new Set<string>();
  for (const pattern of config.stories) {
    const glob = new Bun.Glob(pattern);
    for await (const f of glob.scan({ cwd: config.root, absolute: true, onlyFiles: true })) {
      if (!f.includes('/node_modules/')) files.add(f);
    }
  }
  return [...files].sort();
}

export type CsfFileInfo = {
  title: string;
  metaId?: string;
  /** Markdown from the JSDoc above the meta. */
  description?: string;
  stories: { exportName: string; name: string; source?: string; description?: string }[];
  tags: string[];
};

/**
 * Statically analyse a CSF file without executing it. Uses Bun's native
 * transpiler for the export list and light-weight pattern matching for meta.
 */
export function analyzeCsf(
  code: string,
  file: string,
  relPath: string,
  titlePrefix = 'src/',
): CsfFileInfo {
  const { exports } = transpilerFor(file).scan(code);
  const metaSrc = extractMetaSource(code);
  const title = (metaSrc && matchString(metaSrc, 'title')) || autoTitle(relPath, titlePrefix);
  const metaId = metaSrc ? matchString(metaSrc, 'id') : undefined;
  const tags = metaSrc ? matchStringArray(metaSrc, 'tags') : [];
  const include = metaSrc ? matchStringArray(metaSrc, 'includeStories') : [];
  const exclude = metaSrc ? matchStringArray(metaSrc, 'excludeStories') : [];
  const metaFilter = {
    includeStories: include.length > 0 ? include : undefined,
    excludeStories: exclude.length > 0 ? exclude : undefined,
  };

  const stories = exports
    .filter((key) => isExportStory(key, metaFilter))
    .sort((a, b) => exportPosition(code, a) - exportPosition(code, b))
    .map((exportName) => ({
      exportName,
      name: findStoryName(code, exportName) ?? storyNameFromExport(exportName),
      source: extractStorySource(code, exportName),
      description: jsDocBefore(code, exportPosition(code, exportName)),
    }));

  return { title, metaId, stories, tags, description: jsDocBefore(code, metaPosition(code)) };
}

/** Markdown body of a `/** ... *\/` comment that ends right before `pos` (whitespace only in between). */
export function jsDocBefore(code: string, pos: number): string | undefined {
  if (pos <= 0 || pos >= code.length) return undefined;
  const before = code.slice(0, pos).trimEnd();
  if (!before.endsWith('*/')) return undefined;
  const start = before.lastIndexOf('/**');
  if (start === -1) return undefined;
  const body = before
    .slice(start + 3, -2)
    .split('\n')
    .map((line) => line.replace(/^\s*\* ?/u, ''))
    .join('\n')
    .trim();
  return body === '' ? undefined : body;
}

function metaPosition(code: string): number {
  const ref = /export\s+default\s+([A-Za-z_$][\w$]*)/u.exec(code);
  if (ref !== null) {
    const decl = new RegExp(`(?:const|let|var)\\s+${ref[1]}\\b`, 'u').exec(code);
    if (decl !== null) return decl.index;
  }
  return /export\s+default\b/u.exec(code)?.index ?? -1;
}

function exportPosition(code: string, name: string): number {
  const decl = new RegExp(
    `export\\s+(?:async\\s+)?(?:const|let|var|function\\*?|class)\\s+${name}\\b`,
  ).exec(code);
  if (decl) return decl.index;
  const list = new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`).exec(code);
  return list ? list.index + list[0].length : Number.MAX_SAFE_INTEGER;
}

/** Best-effort: find the object literal of `export default {...}` or `const meta = {...}`. */
function extractMetaSource(code: string): string | undefined {
  let start = -1;
  const direct = /export\s+default\s+(\{)/.exec(code);
  if (direct) start = direct.index + direct[0].length - 1;
  else {
    const ref = /export\s+default\s+([A-Za-z_$][\w$]*)/.exec(code);
    if (ref) {
      const decl = new RegExp(`(?:const|let|var)\\s+${ref[1]}\\b[^=]*=\\s*(\\{)`).exec(code);
      if (decl) start = decl.index + decl[0].length - 1;
    }
  }
  if (start < 0) return undefined;
  return balanced(code, start);
}

function balanced(code: string, start: number): string {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < code.length; i++) {
    const c = code[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return code.slice(start, i + 1);
  }
  return code.slice(start);
}

/** Split an object literal source into its top-level `key: rawValue` pairs. */
export function topLevelProps(obj: string): Map<string, string> {
  const props = new Map<string, string>();
  const body = obj.trim().replace(/^\{/, '').replace(/\}$/, '');
  let depth = 0;
  let quote: string | null = null;
  let segStart = 0;
  const segments: string[] = [];
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{' || c === '[' || c === '(') depth++;
    else if (c === '}' || c === ']' || c === ')') depth--;
    else if (c === ',' && depth === 0) {
      segments.push(body.slice(segStart, i));
      segStart = i + 1;
    }
  }
  segments.push(body.slice(segStart));
  for (const seg of segments) {
    const m =
      /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(['"]?)([A-Za-z_$][\w$]*)\1\s*:\s*([\s\S]*)$/.exec(
        seg,
      );
    if (m) props.set(m[2], m[3].trim());
  }
  return props;
}

function matchString(src: string, key: string): string | undefined {
  const raw = topLevelProps(src).get(key);
  const m = raw && /^(['"`])((?:\\.|(?!\1)[\s\S])*)\1$/.exec(raw.replace(/\s+as\s+const$/, ''));
  return m ? m[2] : undefined;
}

function matchStringArray(src: string, key: string): string[] {
  const raw = topLevelProps(src).get(key);
  if (!raw || !raw.startsWith('[')) return [];
  return [...raw.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((x) => x[2]);
}

/** Original source text of a story export, shown in the docs "Show code" panel. */
export function extractStorySource(code: string, exportName: string): string | undefined {
  const decl = new RegExp(`export\\s+(?:const|let|var|function)\\s+${exportName}\\b`).exec(code);
  if (!decl) return undefined;
  const rest = code.slice(decl.index);
  const eq = /^[^=({]*=\s*(\{)/.exec(rest);
  if (eq && !eq[0].includes('=>')) {
    const end = decl.index + eq[0].length - 1;
    return `${(code.slice(decl.index, end) + balanced(code, end)).trim()  };`;
  }
  const next = /\n(?:export|\/\*\*|\/\/)\s/.exec(rest.slice(1));
  return (next ? rest.slice(0, next.index + 1) : rest).trim();
}

/** `export const Primary = { name: 'Main', ... }` or `Primary.storyName = '...'`. */
function findStoryName(code: string, exportName: string): string | undefined {
  const assign = new RegExp(
    `\\b${exportName}\\.(?:storyName|name)\\s*=\\s*(['"\`])((?:\\\\.|(?!\\1).)*)\\1`,
  ).exec(code);
  if (assign) return assign[2];
  const decl = new RegExp(`export\\s+const\\s+${exportName}\\b[^=]*=\\s*(\\{)`).exec(code);
  if (decl) {
    const obj = balanced(code, decl.index + decl[0].length - 1);
    return matchString(obj, 'name');
  }
  return undefined;
}

export async function buildIndex(
  config: ResolvedConfig,
  files?: string[],
): Promise<{ index: StoryIndex; files: string[]; errors: string[] }> {
  files ??= await findStoryFiles(config);
  const entries: Record<string, IndexEntry> = {};
  const errors: string[] = [];
  await Promise.all(
    files.map(async (file) => {
      const rel = relative(config.root, file).replaceAll('\\', '/');
      try {
        const code = await Bun.file(file).text();
        const info = analyzeCsf(code, file, rel, config.titlePrefix);
        const kind = info.metaId ?? info.title;
        const importPath = `./${  rel}`;
        // Docs entry for every component (autodocs on by default, opt out with tags: ['!autodocs'])
        if (!info.tags.includes('!autodocs') && info.stories.length > 0) {
          const id = `${sanitize(kind)}--docs`;
          entries[id] = {
            id,
            title: info.title,
            name: 'Docs',
            exportName: '',
            importPath,
            type: 'docs',
            tags: info.tags,
            description: markdown(info.description),
          };
        }
        for (const s of info.stories) {
          const id = toId(kind, storyNameFromExport(s.exportName));
          if (entries[id])
            errors.push(`Duplicate story id "${id}" in ${rel} and ${entries[id].importPath}`);
          entries[id] = {
            id,
            title: info.title,
            name: s.name,
            exportName: s.exportName,
            importPath,
            type: 'story',
            tags: info.tags,
            source: s.source,
            description: markdown(s.description),
          };
        }
      } catch (error) {
        errors.push(`${rel}: ${(error as Error).message}`);
      }
    }),
  );
  for (const page of await indexMarkdownDocs(config)) {
    if (page.id in entries) errors.push(`Duplicate docs id "${page.id}" from ${page.importPath}`);
    entries[page.id] = page;
  }
  // stable order: by title path, then file order (docs first)
  const sorted = Object.values(entries).sort((a, b) =>
    a.title === b.title ? 0 : a.title < b.title ? -1 : 1,
  );
  const ordered: Record<string, IndexEntry> = {};
  for (const e of sorted) ordered[e.id] = e;
  return { index: { v: 1, entries: ordered }, files, errors };
}

/** Render Markdown with Bun's built-in (native) parser. Raw `<script>` etc. are neutralised by the GFM tag filter. */
export function markdown(src: string | undefined): string | undefined {
  if (src === undefined) return undefined;
  return Bun.markdown.html(src, { tagFilter: true, autolinks: true, headings: { ids: true } });
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u;

/** Standalone Markdown pages (`*.docs.md`, `docs/**\/*.md`) become docs entries in the sidebar. */
export async function indexMarkdownDocs(
  config: Pick<ResolvedConfig, 'root' | 'docs' | 'titlePrefix'>,
): Promise<IndexEntry[]> {
  const files = await findStoryFiles({ root: config.root, stories: config.docs });
  return Promise.all(
    files.map(async (file) => {
      const rel = relative(config.root, file).replaceAll('\\', '/');
      const raw = await Bun.file(file).text();
      const fm = FRONT_MATTER.exec(raw);
      const meta = Object.fromEntries(
        (fm?.[1] ?? '')
          .split('\n')
          .map((line) => /^(\w+)\s*:\s*(.*)$/u.exec(line.trim()))
          .filter((m): m is RegExpExecArray => m !== null)
          .map((m) => [m[1], (m[2] ?? '').replaceAll(/^['"]|['"]$/gu, '')]),
      ) as Record<string, string | undefined>;
      const body = fm === null ? raw : raw.slice(fm[0].length);
      const heading = /^#\s+(.+)$/mu.exec(body)?.[1]?.trim();
      const title = meta.title ?? autoTitle(rel, config.titlePrefix);
      const name = meta.name ?? heading ?? 'Docs';
      return {
        id: toId(title, name),
        title,
        name,
        exportName: '',
        importPath: `./${rel}`,
        type: 'docs' as const,
        tags: (meta.tags ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        html: markdown(body),
      };
    }),
  );
}
