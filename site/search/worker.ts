/**
 * 意味の近い節を探す。画面とは別のスレッドで動くので、言葉の検索を待たせない。
 * モデルは最初に聞かれたときに取り始め、中身の同じものはブラウザーに残したものを使う。
 */
import { readBody, readJson } from '../../src/model/read';
import type { GenericSchema, InferOutput } from '../../vendor/valibot';
import { createEncoder } from './encoder';
import {
  INDEX,
  SEARCH_DIR,
  SEARCH_INDEX,
  SHOWN_SECTIONS,
  WORD_NAMES,
  type Answer,
  type Ask,
  type ShownSection,
} from './files';
import { nearest } from './nearest';

/** 画面に出すページの数 */
const SHOWN = 3;
const CACHE = 'soroe-guide-search';
const HOME = new URL(`${import.meta.env['BASE_URL']}${SEARCH_DIR}/`, globalThis.location.origin);

const send = (found: Answer): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
  globalThis.postMessage(found);
};

/** 残しておけないブラウザー（プライベートウィンドウなど）では、毎回取る */
async function openStore(): Promise<Cache | undefined> {
  try {
    return await caches.open(CACHE);
  } catch {
    return undefined;
  }
}

async function readFiles(): Promise<InferOutput<typeof SEARCH_INDEX>> {
  const index = await readBody(
    SEARCH_INDEX,
    await fetch(new URL(INDEX, HOME), { cache: 'no-cache' }),
  );
  if (index === undefined) throw new Error(`${INDEX} が読めない`);
  return index;
}

async function take(name: string, store: Cache | undefined): Promise<Response> {
  // 版ごとのサイト（/main/ など）で同じファイルを使い回せるよう、名前だけで残す
  const key = new URL(`/${name}`, HOME);
  const kept = await store?.match(key);
  if (kept !== undefined) return kept;
  const response = await fetch(new URL(name, HOME), { priority: 'low' });
  if (!response.ok) throw new Error(`${name}: ${String(response.status)}`);
  try {
    await store?.put(key, response.clone());
  } catch {
    // 置く場所が足りない。今回は取ったものをそのまま使う
  }
  return response;
}

/** 前のビルドのファイルを消す */
async function forget(files: ReadonlySet<string>, store: Cache | undefined): Promise<void> {
  if (store === undefined) return;
  const kept = await store.keys();
  const old = kept.filter(({ url }) => !files.has(new URL(url).pathname.slice(1)));
  await Promise.all(old.map((request) => store.delete(request)));
}

async function load() {
  const [files, store] = await Promise.all([readFiles(), openStore()]);
  const kinds = new Map(Object.entries(files));
  const bytes = async (kind: string): Promise<Uint8Array<ArrayBuffer>> => {
    const { body } = await take(kinds.get(kind) ?? kind, store);
    return new Response(body?.pipeThrough(new DecompressionStream('gzip'))).bytes();
  };
  const json = async <const S extends GenericSchema>(model: S, kind: string) => {
    const value = readJson(model, new TextDecoder().decode(await bytes(kind)));
    if (value === undefined) throw new Error(`${kind} が読めない`);
    return value;
  };
  const [runtime, encoder, words, steps, names, vectors] = await Promise.all([
    bytes('runtime'),
    bytes('encoder'),
    bytes('words'),
    bytes('steps'),
    json(WORD_NAMES, 'names'),
    bytes('vectors'),
  ]);
  const model = { runtime, encoder, words, steps: new Float32Array(steps.buffer), names };
  const embed = await createEncoder(model);
  await forget(new Set(kinds.values()), store);
  return {
    embed,
    vectors: new Int8Array(vectors.buffer),
    sectionsIn: (locale: string) => json(SHOWN_SECTIONS, `sections-${locale}`),
  };
}

let loading: ReturnType<typeof load> | undefined;
const sections = new Map<string, Promise<ShownSection[]>>();
let latest = 0;

async function answer({ id, locale, query }: Ask): Promise<void> {
  latest = id;
  try {
    loading ??= load();
    const { embed, vectors, sectionsIn } = await loading;
    // 待つ間に次を聞かれていたら、そちらだけに答える
    if (id !== latest) return;
    const list = sections.get(locale) ?? sectionsIn(locale);
    sections.set(locale, list);
    const asked = await embed(query);
    send({ type: 'near', id, sections: nearest(asked, vectors, await list, SHOWN) });
  } catch {
    send({ type: 'failed' });
  }
}
globalThis.addEventListener('message', ({ data }: MessageEvent<Ask>) => {
  void answer(data);
});
