/** サイトの置き場所と、載せる例のカタログ。VitePress の設定と scripts/site.ts の両方が読む。 */
import { THEMES } from '../examples/themes/shared/themes';

export const REPO = 'https://github.com/aozame-io/soroe';

/**
 * 公開先。独自ドメインに移すときはここと、docs/examples.md・README.md の URL を書き換える
 * （ドメインの直下に置くなら BASE は自動で `/` になる）。
 */
export const SITE = 'https://aozame-io.github.io/soroe/';

/** サイトを置くパス（`/soroe/`）。VitePress の base */
export const BASE = new URL(SITE).pathname;

/** SNS などに貼られたときの絵 */
export const SHARE_IMAGE =
  'https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/showcase-light.png';

/** 日本語の書体の CSS の場所（site/japaneseFont.ts が作る） */
export const FONT_CSS = 'fonts/ja.css';
/** 上に入っていない字の CSS。好きな字を打てる例のカタログだけが読む */
export const REST_CSS = 'fonts/ja-rest.css';

/** 例のカタログを置くフォルダ。`<SITE>demo/<名前>/` で開く */
export const DEMO_DIR = 'demo';

/** PR ごとのプレビューを置くフォルダ。`<SITE>pr/<番号>/` で開く（scripts/previews.ts） */
export const PREVIEWS_DIR = 'pr';

/** Najimu（アプリで使う部品のライブラリ）のガイド */
export const NAJIMU = 'https://aozame-io.github.io/najimu/';

/** 名前 → カタログのフォルダ。docs/examples.md のリンクと揃っているかは scripts/site.ts が見る */
export const DEMOS: Record<string, string> = {
  showcase: 'examples/showcase',
  react: 'examples/apps/react',
  preact: 'examples/apps/preact',
  vue: 'examples/apps/vue',
  svelte: 'examples/apps/svelte',
  lit: 'examples/apps/lit',
  hono: 'examples/apps/hono',
  html: 'examples/apps/html',
  nextjs: 'examples/nextjs',
  nuxt: 'examples/nuxt',
  sveltekit: 'examples/sveltekit',
  astro: 'examples/astro',
  tailwind: 'examples/tailwind',
  // カタログの画面のテーマを作り込んだ例。同じストーリーを、テーマごとのカタログにしている
  ...Object.fromEntries(THEMES.map(({ id }) => [`theme-${id}`, `examples/themes/${id}`])),
};
