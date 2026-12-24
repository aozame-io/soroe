/**
 * The languages that get colors: how a file name or the word after ``` leads to one, and the `import()`
 * that brings it. Each is a file of its own, fetched when a text in that language shows for the first
 * time. The build gives them their place in the package (../build.ts).
 */
import type { LanguageFn } from 'highlight.js';

type Loaded = Promise<{ default: LanguageFn }>;
type Language = {
  /** Its name for people. */
  title: string;
  /** Ends of file names, whole names, and the words used for it in Markdown. All in small letters. */
  names: string;
  load: () => Loaded;
  /** Languages that can stand inside of it. */
  inside?: readonly string[];
};

export const LANGUAGES: Readonly<Record<string, Language>> = {
  bash: {
    title: 'Shell',
    names: 'sh zsh ksh shell shellscript console .bashrc .zshrc .profile',
    load: () => import('highlight.js/lib/languages/bash'),
  },
  c: { title: 'C', names: 'h', load: () => import('highlight.js/lib/languages/c') },
  cpp: {
    title: 'C++',
    names: 'cc cxx c++ hpp hh hxx ino',
    load: () => import('highlight.js/lib/languages/cpp'),
  },
  csharp: { title: 'C#', names: 'cs c#', load: () => import('highlight.js/lib/languages/csharp') },
  css: { title: 'CSS', names: '', load: () => import('highlight.js/lib/languages/css') },
  dart: { title: 'Dart', names: '', load: () => import('highlight.js/lib/languages/dart') },
  diff: { title: 'Diff', names: 'patch', load: () => import('highlight.js/lib/languages/diff') },
  dockerfile: {
    title: 'Dockerfile',
    names: 'docker containerfile',
    load: () => import('highlight.js/lib/languages/dockerfile'),
    inside: ['bash'],
  },
  elixir: {
    title: 'Elixir',
    names: 'ex exs',
    load: () => import('highlight.js/lib/languages/elixir'),
  },
  go: { title: 'Go', names: 'golang', load: () => import('highlight.js/lib/languages/go') },
  graphql: {
    title: 'GraphQL',
    names: 'gql',
    load: () => import('highlight.js/lib/languages/graphql'),
  },
  haskell: {
    title: 'Haskell',
    names: 'hs',
    load: () => import('highlight.js/lib/languages/haskell'),
  },
  ini: {
    title: 'TOML / INI',
    names: 'toml cfg conf properties env .env .editorconfig .gitconfig .npmrc',
    load: () => import('highlight.js/lib/languages/ini'),
  },
  java: { title: 'Java', names: '', load: () => import('highlight.js/lib/languages/java') },
  javascript: {
    title: 'JavaScript',
    names: 'js jsx mjs cjs',
    load: () => import('highlight.js/lib/languages/javascript'),
    inside: ['xml', 'css', 'graphql'],
  },
  json: {
    title: 'JSON',
    names: 'jsonc json5 jsonl ndjson webmanifest geojson map',
    load: () => import('highlight.js/lib/languages/json'),
  },
  kotlin: {
    title: 'Kotlin',
    names: 'kt kts',
    load: () => import('highlight.js/lib/languages/kotlin'),
  },
  less: { title: 'Less', names: '', load: () => import('highlight.js/lib/languages/less') },
  lua: { title: 'Lua', names: '', load: () => import('highlight.js/lib/languages/lua') },
  makefile: {
    title: 'Makefile',
    names: 'make mk gnumakefile',
    load: () => import('highlight.js/lib/languages/makefile'),
  },
  markdown: {
    title: 'Markdown',
    names: 'md mdx mdc',
    load: () => import('highlight.js/lib/languages/markdown'),
    inside: ['xml'],
  },
  objectivec: {
    title: 'Objective-C',
    names: 'm mm objc',
    load: () => import('highlight.js/lib/languages/objectivec'),
  },
  perl: { title: 'Perl', names: 'pl pm', load: () => import('highlight.js/lib/languages/perl') },
  php: { title: 'PHP', names: '', load: () => import('highlight.js/lib/languages/php') },
  powershell: {
    title: 'PowerShell',
    names: 'ps1 psm1 pwsh',
    load: () => import('highlight.js/lib/languages/powershell'),
  },
  python: {
    title: 'Python',
    names: 'py pyi pyw',
    load: () => import('highlight.js/lib/languages/python'),
  },
  r: { title: 'R', names: '', load: () => import('highlight.js/lib/languages/r') },
  ruby: {
    title: 'Ruby',
    names: 'rb rake gemspec gemfile rakefile',
    load: () => import('highlight.js/lib/languages/ruby'),
  },
  rust: { title: 'Rust', names: 'rs', load: () => import('highlight.js/lib/languages/rust') },
  scala: { title: 'Scala', names: 'sc', load: () => import('highlight.js/lib/languages/scala') },
  scss: { title: 'SCSS', names: 'sass', load: () => import('highlight.js/lib/languages/scss') },
  sql: { title: 'SQL', names: 'ddl', load: () => import('highlight.js/lib/languages/sql') },
  swift: { title: 'Swift', names: '', load: () => import('highlight.js/lib/languages/swift') },
  typescript: {
    title: 'TypeScript',
    names: 'ts tsx mts cts',
    load: () => import('highlight.js/lib/languages/typescript'),
    inside: ['xml', 'css', 'graphql'],
  },
  xml: {
    title: 'HTML / XML',
    names: 'html htm xhtml svg vue svelte astro rss plist',
    load: () => import('highlight.js/lib/languages/xml'),
    inside: ['javascript', 'css'],
  },
  yaml: { title: 'YAML', names: 'yml', load: () => import('highlight.js/lib/languages/yaml') },
};

const BY_NAME: ReadonlyMap<string, string> = /* @__PURE__ */ new Map(
  /* @__PURE__ */ Object.entries(LANGUAGES).flatMap(([id, { names }]) =>
    [id, ...names.split(' ').filter(Boolean)].map((name) => [name, id] as const),
  ),
);

/** Texts without colors, which a code viewer still opens. */
const PLAIN = [
  'txt',
  'text',
  'log',
  'gitignore',
  '.gitignore',
  'license',
  'lock',
  '.gitattributes',
];

/** Every end of a name, and whole name, of a file with code or plain text. */
export const CODE_ENDINGS: readonly string[] = /* @__PURE__ */ [...BY_NAME.keys(), ...PLAIN];

/** The language of a word such as `tsx`, or of a file name such as `Button.tsx`. Undefined for one we do not know. */
export function languageOf(name: string | undefined): string | undefined {
  if (name === undefined) return undefined;
  const whole = name.toLowerCase().split('/').at(-1) ?? '';
  return BY_NAME.get(whole) ?? BY_NAME.get(whole.slice(whole.lastIndexOf('.') + 1));
}
