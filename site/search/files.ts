/** 意味で探す検索のファイルの置き場所と形。作る側（build.ts）と読む側（worker.ts・MeaningResults.ts）の約束 */
import { text } from '../../src/model/text';
import { array, minLength, object, pipe, type InferOutput } from '../../vendor/valibot';

/** `<サイト>search/` */
export const SEARCH_DIR = 'search';

/** 検索の結果に出す節 */
const SHOWN_SECTION = object({
  /** サイトのパス。`ja/sharing/compare#the-three-views` */
  path: text('SectionPath', { min: 1, max: 500 }),
  /** 節までの見出し。先頭がページの題 */
  titles: pipe(array(text('SectionTitle', { min: 1, max: 500 })), minLength(1)),
});
export type ShownSection = InferOutput<typeof SHOWN_SECTION>;
export const SHOWN_SECTIONS = array(SHOWN_SECTION);

/** 画面から worker へ */
export type Ask = {
  id: number;
  /** 言語のキー。英語は `root` */
  locale: string;
  query: string;
};
/** worker から画面へ。読み込めなかったら `failed`（意味の近い結果を出さないだけで、今の検索は変わらない） */
export type Answer = { type: 'near'; id: number; sections: ShownSection[] } | { type: 'failed' };
