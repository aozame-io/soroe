/**
 * 意味の近い節を探す。画面とは別のスレッドで動くので、言葉の検索を待たせない。
 * モデルは最初に聞かれたときに取り始め、中身の同じものはブラウザーに残したものを使う。
 */
import { openFiles } from '../../packages/addon-semantic-search/src/fileStore';
import { nearest } from '../../packages/addon-semantic-search/src/nearest';
import { SEARCH_DIR, SHOWN_SECTIONS, type Answer, type Ask, type ShownSection } from './files';

/** 画面に出すページの数 */
const SHOWN = 3;
const CACHE = 'soroe-guide-search';
const HOME = new URL(`${import.meta.env['BASE_URL']}${SEARCH_DIR}/`, globalThis.location.origin);

const send = (found: Answer): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- worker の postMessage には宛先が無い
  globalThis.postMessage(found);
};

async function load() {
  const files = await openFiles(HOME, CACHE);
  const [embed, vectors] = await Promise.all([files.encoder(), files.bytes('vectors')]);
  await files.tidy();
  return {
    embed,
    vectors: new Int8Array(vectors.buffer),
    sectionsIn: (locale: string) => files.json(SHOWN_SECTIONS, `sections-${locale}`),
  };
}

const pageOf = ({ path }: ShownSection): string => path.replace(/#.*$/u, '');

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
    const found = nearest(asked, vectors, await list, { count: SHOWN, groupOf: pageOf });
    send({ type: 'near', id, sections: found });
  } catch {
    send({ type: 'failed' });
  }
}
globalThis.addEventListener('message', ({ data }: MessageEvent<Ask>) => {
  void answer(data);
});
