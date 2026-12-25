/**
 * Finds the declaration of the custom elements a story file documents, as Storybook 11 looks for
 * them: first in the project's own Custom Elements Manifest (the framework's
 * `customElementsManifest`, else `customElements` in package.json),
 * then in the source files the story file imports (and what those import), then in the ones the
 * preview file does.
 */
import { join, resolve } from 'node:path';

import { objectMembers, topLevelProps } from '../csf/csfObject';
import { extractMetaSource } from '../csf/csfSource';
import { isRecord } from '../guards';
import { manifestDeclaration, type CemDeclaration } from './cem';
import { cemArgTypes } from './cemArgTypes';
import { elementDeclaration, registeredTags } from './customElement';
import { escapeRe, readFile, readModule, type FileCtx } from './declarations';
import type { ComponentDocInfo } from './types';

const IMPORTED =
  /(?:^|[\s;}])(?:import|export)\b(?:[^'"`;]*?\bfrom\b|\s*\(?)\s*(?<q>['"])(?<spec>[^'"\n]+)\k<q>/gu;

type SourceFile = { ctx: FileCtx; tags: Map<string, string>; imports: string[] };

export type ElementFinder = (tag: string, story: string) => CemDeclaration | undefined;

async function readJson(path: string): Promise<unknown> {
  try {
    const value: unknown = await Bun.file(path).json();
    return value;
  } catch {
    return undefined;
  }
}

/** The manifest at `own` (the framework's `customElementsManifest`), else the one package.json names in `customElements`. */
async function projectManifest(root: string, own?: string): Promise<unknown> {
  if (own !== undefined) return readJson(resolve(root, own));
  const pkg = await readJson(join(root, 'package.json'));
  const path = isRecord(pkg) ? pkg['customElements'] : undefined;
  return typeof path === 'string' ? readJson(join(root, path)) : undefined;
}

/** Looks elements up for one build: every source file is read once. */
export async function elementFinder(
  root: string,
  preview?: string,
  manifestPath?: string,
): Promise<ElementFinder> {
  const manifest = await projectManifest(root, manifestPath);
  const files = new Map<string, SourceFile | undefined>();
  const declarations = new Map<string, CemDeclaration | undefined>();

  const sourceFile = (ctx: FileCtx): SourceFile => {
    const known = files.get(ctx.path);
    if (known !== undefined) return known;
    const file = {
      ctx,
      tags: registeredTags(ctx),
      imports: [...ctx.src.matchAll(IMPORTED)].map((m) => m.groups?.['spec'] ?? ''),
    };
    files.set(ctx.path, file);
    return file;
  };

  /** The nearest file among `entry` and its imports that registers `tag`. */
  const registering = (tag: string, entry: string): SourceFile | undefined => {
    const start = readFile(entry);
    const queue = start === undefined ? [] : [start];
    const seen = new Set([entry]);
    // oxlint-disable-next-line no-restricted-syntax -- `queue` grows while it is walked: each file adds the files it imports
    for (const ctx of queue) {
      const file = sourceFile(ctx);
      if (file.tags.has(tag)) return file;
      file.imports.forEach((spec) => {
        const next = readModule(ctx.path, spec);
        if (next === undefined || seen.has(next.path) || next.path.includes('/node_modules/'))
          return;
        seen.add(next.path);
        queue.push(next);
      });
    }
    return undefined;
  };

  return (tag, story) => {
    const own = manifestDeclaration(manifest, tag);
    if (own !== undefined) return own;
    const file =
      registering(tag, story) ?? (preview === undefined ? undefined : registering(tag, preview));
    if (file === undefined) return undefined;
    const key = `${tag}\0${file.ctx.path}`;
    if (!declarations.has(key))
      declarations.set(key, elementDeclaration(tag, file.tags.get(tag) ?? '', file.ctx));
    return declarations.get(key);
  };
}

const TAG = /^(?<q>['"`])(?<tag>[a-z][\w.-]*-[\w.-]*)\k<q>$/u;

/**
 * The tag names a story file's meta documents: its `component`, then its `subcomponents` (`subs`:
 * with the names the meta gives them).
 */
export function storyTags(code: string): {
  component?: string | undefined;
  tags: string[];
  subs: { name: string; local: string }[];
} {
  const props = topLevelProps(extractMetaSource(code) ?? '{}');
  const tagOf = (raw: string | undefined): string | undefined => {
    if (raw === undefined) return undefined;
    const text = raw.replace(/\s+as\s+[\s\S]*$/u, '').trim();
    const literal = TAG.exec(text)?.groups?.['tag'];
    if (literal !== undefined || !/^[\w$]+$/u.test(text)) return literal;
    // `const tag = 'my-element'` in the story file
    const value = new RegExp(
      String.raw`\bconst\s+${escapeRe(text)}\s*=\s*(?<v>['"\x60][^'"\x60]*['"\x60])`,
      'u',
    ).exec(code)?.groups?.['v'];
    return TAG.exec(value ?? '')?.groups?.['tag'];
  };
  const component = tagOf(props.get('component'));
  const subs = props.get('subcomponents');
  const others = (subs?.startsWith('{') === true ? objectMembers(subs) : []).flatMap((m) => {
    const local = 'key' in m ? tagOf(m.value) : undefined;
    return 'key' in m && local !== undefined ? [{ name: m.key, local }] : [];
  });
  return {
    component,
    tags: [component, ...others.map((s) => s.local)].filter((t) => t !== undefined),
    subs: others,
  };
}

/** What the preview needs of a declaration: Storybook's arg types and the description. */
export const elementInfo = (tag: string, d: CemDeclaration): ComponentDocInfo => ({
  displayName: tag,
  description: d.description ?? d.summary ?? '',
  argTypes: cemArgTypes(d),
});
