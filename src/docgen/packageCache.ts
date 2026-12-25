/**
 * Docgen of the components that packages export, kept between runs in the compile cache folder
 * (`node_modules/.cache/soroe/compile`). Reading a design system's type declarations is most of a
 * build's docgen, and they rarely change.
 *
 * An entry lists everything its docgen looked at (observed.ts): the text of every file read, the
 * files looked for and not found, and where each import resolved to. It is used again only when all
 * of that is the same now, whatever changed it: an upgrade, a patch, a workspace package built again.
 * So an entry is never out of date; at worst it is read again.
 */
import { mkdir, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { compileCacheFile } from '../bundler/compileCache';
import { isRecord } from '../guards';
import { ownDir, PACKAGE_JSON } from '../ownPaths';
import { fileNow } from './declarations';
import { observing, seenKey, textAnswer, type FileRead, type Seen } from './observed';
import { packageComponentDoc, packageEntryDoc } from './packages';
import { aliasedNow, typesEntry, typesEntryNow } from './packageTypes';
import type { ComponentDoc } from './react';

/** A run of observed.ts: places in `asked` of what it saw itself, and the runs whose results it used. */
type Node = [own: number[], parts: number[]];
type Entry = { doc: ComponentDoc | null; node: number };
type Stored = {
  version: string;
  /** Everything that was looked at, once each, with what it answered then. */
  asked: string[];
  answers: (string | null)[];
  nodes: Node[];
  entries: Record<string, Entry>;
};

export type PackageDocs = {
  /** `packageComponentDoc`, from the cache when nothing it looked at has changed. */
  doc: (spec: string, name: string, fromDir: string, member?: string) => ComponentDoc | undefined;
  /** Writes the entries this run used, if any of them is new. */
  save: () => Promise<void>;
};

/** What `asked` (a key of observed.ts) answers now. */
function answerNow(asked: string): string | null {
  const [kind = '', a = '', b = ''] = asked.split('\0');
  if (kind === 'text') return textAnswer(fileNow(a).text);
  if (kind === 'types') return typesEntryNow(b, a) ?? null;
  if (kind === 'alias') return aliasedNow(b, a) ?? null;
  return null;
}

function isStored(value: unknown, version: string): value is Stored {
  return (
    isRecord(value) &&
    value['version'] === version &&
    Array.isArray(value['asked']) &&
    Array.isArray(value['answers']) &&
    Array.isArray(value['nodes']) &&
    isRecord(value['entries'])
  );
}

const plain: PackageDocs = {
  doc: (spec, name, fromDir, member) => packageComponentDoc(spec, name, fromDir, member),
  save: () => Promise.resolve(),
};

/** The folder of the docgen code (this file's). */
const DOCGEN_DIR = ownDir('#internal/docgen/packageCache');

/**
 * Soroe's version and the text of the docgen code itself: an entry made by other code is not used,
 * also in a checkout of Soroe, where the code changes and the version stays.
 */
async function ownVersion(): Promise<string> {
  const pkg: unknown = await Bun.file(PACKAGE_JSON).json();
  const version = isRecord(pkg) && typeof pkg['version'] === 'string' ? pkg['version'] : '';
  const files = await Array.fromAsync(new Bun.Glob('*.ts').scan({ cwd: DOCGEN_DIR }));
  const texts = await Promise.all(
    files.toSorted().map((name) => Bun.file(join(DOCGEN_DIR, name)).text()),
  );
  return `${version} ${Bun.version} ${Bun.hash(texts.join('\0')).toString(36)}`;
}

/**
 * Whether this run writes the file. A CI (`CI` is set) that does not keep the folder would write it
 * for nothing on every run, so there it is written only when asked for (`SOROE_COMPILE_CACHE=on`); a
 * file that is there is used either way.
 */
function writes(): boolean {
  const ci = process.env['CI'] ?? '';
  return process.env['SOROE_COMPILE_CACHE'] === 'on' || ci === '' || ci === 'false' || ci === '0';
}

/** The cache of the project at `root` (without one, `SOROE_COMPILE_CACHE=off`, everything is read). */
export async function openPackageDocs(root: string): Promise<PackageDocs> {
  const file = compileCacheFile(root, 'docgen-packages');
  if (file === undefined) return plain;
  const read: unknown = await Bun.file(file)
    .json()
    .catch(() => undefined);
  const writing = writes();
  if (read === undefined && !writing) return plain;
  // without a file there is nothing to compare the version with until one is written
  const version = read === undefined ? undefined : await ownVersion();
  const stored = version !== undefined && isStored(read, version) ? read : undefined;
  /** Whether each thing a stored entry looked at still answers the same (asked once per run). */
  const same = new Map<number, boolean>();
  const isSame = (i: number): boolean => {
    let ok = same.get(i);
    if (ok === undefined) {
      const asked = stored?.asked[i];
      ok = typeof asked === 'string' && answerNow(asked) === (stored?.answers[i] ?? null);
      same.set(i, ok);
    }
    return ok;
  };
  /** Whether everything a stored run saw, and the runs it used saw, is the same now. */
  const holds = new Map<number, boolean>();
  const stillHolds = (n: unknown): boolean => {
    if (typeof n !== 'number') return false;
    let ok = holds.get(n);
    if (ok === undefined) {
      // a file that was damaged into a loop is not followed around it
      holds.set(n, false);
      const node: unknown = stored?.nodes[n];
      ok =
        Array.isArray(node) &&
        Array.isArray(node[0]) &&
        Array.isArray(node[1]) &&
        node[0].every((i) => typeof i === 'number' && isSame(i)) &&
        node[1].every(stillHolds);
      holds.set(n, ok);
    }
    return ok;
  };
  const used = new Map<string, { doc: ComponentDoc | null; seen: Seen | number }>();
  let isNew = false;
  return {
    doc(spec, name, fromDir, member) {
      // which story folder asked does not matter once the declaration file is known
      const entry = typesEntry(spec, fromDir);
      if (entry === undefined) return undefined;
      const key = [entry, spec, name, member ?? ''].join('\0');
      const before = used.get(key);
      if (before !== undefined) return before.doc ?? undefined;
      const kept: unknown = stored?.entries[key];
      if (isRecord(kept) && isRecord(kept['doc'] ?? {}) && stillHolds(kept['node'])) {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 自分で書いたファイルで、版も読んだものも同じ
        const { doc, node } = kept as Entry;
        used.set(key, { doc, seen: node });
        return doc ?? undefined;
      }
      // what is not written down is not watched either
      if (!writing) return packageEntryDoc(entry, spec, name, member);
      const { value, seen } = observing(() => packageEntryDoc(entry, spec, name, member));
      used.set(key, { doc: value ?? null, seen });
      isNew = true;
      return value;
    },
    async save() {
      if (!writing) return;
      if (!isNew && Object.keys(stored?.entries ?? {}).length === used.size) return;
      const next: Stored = {
        version: version ?? (await ownVersion()),
        asked: [],
        answers: [],
        nodes: [],
        entries: {},
      };
      const places = new Map<string, number>();
      const place = (key: string, answer: string | null): number => {
        let at = places.get(key);
        if (at === undefined) {
          at = next.asked.push(key) - 1;
          next.answers.push(answer);
          places.set(key, at);
        }
        return at;
      };
      const filePlaces = new Map<FileRead, number>();
      const placeFile = (f: FileRead): number => {
        let at = filePlaces.get(f);
        if (at === undefined) {
          at = place(seenKey('text', f.path), textAnswer(f.text));
          filePlaces.set(f, at);
        }
        return at;
      };
      // each run is written once, however many components used its result
      const written = new Map<Seen | number, number>();
      const write = (seen: Seen | number): number => {
        let at = written.get(seen);
        if (at !== undefined) return at;
        const old = typeof seen === 'number' ? stored?.nodes[seen] : undefined;
        const node: Node =
          typeof seen === 'number'
            ? [
                (old?.[0] ?? []).map((i) =>
                  place(stored?.asked[i] ?? '', stored?.answers[i] ?? null),
                ),
                (old?.[1] ?? []).map(write),
              ]
            : [
                [
                  ...[...seen.own].map(([k, answer]) => place(k, answer)),
                  ...[...seen.files].map((f) => placeFile(f)),
                ],
                [...seen.parts].map(write),
              ];
        at = next.nodes.push(node) - 1;
        written.set(seen, at);
        return at;
      };
      used.forEach(({ doc, seen }, key) => {
        next.entries[key] = { doc, node: write(seen) };
      });
      // written aside and renamed, so a reader never sees half a file
      const tmp = `${file}.${process.pid}.tmp`;
      try {
        await mkdir(dirname(file), { recursive: true });
        await Bun.write(tmp, JSON.stringify(next));
        await rename(tmp, file);
      } catch {
        // a cache that can't be written (read-only node_modules) only costs the next read
        await rm(tmp, { force: true }).catch(() => undefined);
      }
    },
  };
}
