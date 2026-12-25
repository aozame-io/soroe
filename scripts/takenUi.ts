/**
 * Soroe が Soroe UI から受け取る分（画面を作るのに使う部品・トークン・アイコン）を、1 つのフォルダに書き出す。
 *
 * **なぜ要るか。** Soroe UI は別のリポジトリに分ける。Soroe は公開物の中に UI のソースを入れて配っているので、
 * 分けたあとも、画面に使う分だけを受け取って `vendor/` に置く。何を、どの形で受け取るかをここだけで決めておき、
 * 分ける前から同じ形で Soroe が動くことを tests/split.ts が確かめる。
 *
 * 受け取るファイルの一覧は、ルートの package.json の `files` から取る（公開物に入る UI のファイルと、いつも同じになる）。
 * `src/` は `#ui`・`#icons` などの別名でしか UI を読まないので、置き場所は別名の行き先（`takenImports`）だけで変わる。
 */
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');

/** 受け取る元のフォルダと、`vendor/` の中の置き場所 */
const PLACES = { 'packages/ui/': 'vendor/ui/', 'packages/icons/': 'vendor/icons/' } as const;

/** 受け取る 1 つのパスの、新しい置き場所。UI のものでなければ undefined */
export function takenPlace(path: string): string | undefined {
  const place = Object.entries(PLACES).find(([from]) => path.startsWith(from));
  return place === undefined ? undefined : path.replace(place[0], place[1]);
}

/** ルートの package.json の `files` のうち、UI のフォルダに当たるファイルの一覧（`!` で始まる行は外す） */
export async function takenFiles(patterns: readonly string[]): Promise<string[]> {
  const ofUi = patterns.filter((line) => takenPlace(line.replace(/^!/u, '')) !== undefined);
  const found = await Promise.all(
    ofUi
      .filter((line) => !line.startsWith('!'))
      // フォルダを書いた行は、その中の全部
      .map((line) => (/\.[a-z]+$/u.test(line) ? line : `${line}/**/*`))
      .map((glob) => Array.fromAsync(new Bun.Glob(glob).scan(ROOT))),
  );
  const left = ofUi
    .filter((line) => line.startsWith('!'))
    .map((line) => new Bun.Glob(line.slice(1)));
  return [...new Set(found.flat())]
    .filter((file) => !left.some((glob) => glob.match(file)))
    .toSorted();
}

/** package.json の `imports` の、UI を指す行き先を、受け取った場所に替えたもの */
export function takenImports(imports: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(imports).map(([name, target]) => {
      const place = takenPlace(target.replace(/^\.\//u, ''));
      return [name, place === undefined ? target : `./${place}`];
    }),
  );
}

/** 受け取る形のソース。Preact は、UI のリポジトリのものではなく Soroe が配る 1 つを、別名で読む */
const takenSource = (code: string): string =>
  code.replaceAll(/(?<= from )'(?:\.\.\/)+vendor\/preact'/gu, "'#preact'");

/** 受け取るファイルを `into`（Soroe のルート）の `vendor/` に書き出し、書いた場所を返す */
export async function takeUi(into: string, patterns: readonly string[]): Promise<string[]> {
  const files = await takenFiles(patterns);
  return Promise.all(
    files.map(async (path) => {
      const to = takenPlace(path) ?? path;
      const file = Bun.file(join(ROOT, path));
      const isCode = /\.tsx?$/u.test(path);
      await Bun.write(join(into, to), isCode ? takenSource(await file.text()) : file);
      return to;
    }),
  );
}
