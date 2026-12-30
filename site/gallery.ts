/**
 * ギャラリー（docs/gallery.md）に並べるカタログ。画面（theme/Gallery.ts）とビルド（scripts/site/siteCatalogs.ts）が読む。
 *
 * 公開されているプロジェクトのカタログを足す・外すときは OPEN_SOURCE だけを直す（1 つ消せば、ページからもサイトからも消える）。
 * 足す前に確かめること:
 * - ライセンスが再配布を許していること。中の画像・フォントも（自分で配るものだけ。よそのサーバーから読むものは配っていない）
 * - ロゴは、持ち主の決まりがはっきり許していなければ使わない（いまのどれも許していない）
 */
import type { SourceName } from '../bench/oss/sources';
import { THEMES } from '../examples/themes/shared/themes';

/** 公開プロジェクトのカタログを置くフォルダ。`<SITE>catalogs/<id>/` で開く。チャンネルには分けず、サイトに 1 つだけ */
export const CATALOG_DIR = 'catalogs';

export type OpenSourceCatalog = {
  /** 置き場所のフォルダと、画面写真（site/gallery/<id>.jpg）の名前 */
  id: string;
  name: string;
  /** 作っている組織 */
  by: string;
  renderer: string;
  stories: number;
  license: string;
  /** もとのリポジトリ。コミットは bench/oss/sources.ts */
  source: SourceName;
  /** リポジトリの中の、カタログのあるフォルダ */
  dir: string;
  /** bench/oss/overlays/ の名前 */
  overlay: string;
  /** 画面写真に撮り、開いたときに最初に出すストーリー（URL の `?` より後ろ）。よその画像が写らないものを選ぶ */
  shot: string;
};

/** 3 つは同じ部品のカタログなので、写すものを変える */
const SHOTS_ARK = {
  React: 'components-date-picker--inline',
  Vue: 'components-steps--basic',
  Svelte: 'components-colorpicker--inline',
};

export const OPEN_SOURCE: OpenSourceCatalog[] = [
  {
    id: 'react-aria',
    name: 'React Aria (Tailwind starter)',
    by: 'Adobe',
    renderer: 'React',
    stories: 82,
    license: 'Apache-2.0',
    source: 'rs',
    dir: 'starters/tailwind',
    overlay: 'rac-tw',
    shot: 'path=/story/table--example',
  },
  {
    id: 'radix-primitives',
    name: 'Radix Primitives',
    by: 'WorkOS',
    renderer: 'React',
    stories: 315,
    license: 'MIT',
    source: 'radix',
    dir: 'apps/storybook',
    overlay: 'radix',
    shot: 'path=/story/components-navigationmenu--viewport',
  },
  ...(['React', 'Vue', 'Svelte'] as const).map((renderer) => ({
    id: `ark-ui-${renderer.toLowerCase()}`,
    name: `Ark UI for ${renderer}`,
    by: 'Chakra Systems',
    renderer,
    stories: { React: 611, Vue: 600, Svelte: 596 }[renderer],
    license: 'MIT',
    source: 'ark' as const,
    dir: `packages/${renderer.toLowerCase()}`,
    overlay: `ark-${renderer.toLowerCase()}`,
    shot: `path=/story/${SHOTS_ARK[renderer]}`,
  })),
];

export type SampleCatalog = {
  /** site/meta.ts の DEMOS の名前。画面写真の名前も同じ */
  id: string;
  name: string;
  renderer: string;
  shot: string;
};

/** このリポジトリの examples/ から選んだもの。全部は docs/examples.md にある */
export const SAMPLES: SampleCatalog[] = [
  {
    id: 'showcase',
    name: 'Team Board',
    renderer: 'React',
    shot: 'path=/story/pages-projects--default',
  },
  {
    id: 'react',
    name: 'Shop admin',
    renderer: 'React',
    shot: 'path=/story/pages-dashboard--default',
  },
  {
    id: 'nextjs',
    name: 'Sample Store',
    renderer: 'Next.js',
    shot: 'path=/story/layout-siteheader--on-products',
  },
  {
    id: 'nuxt',
    name: 'Sample Shop',
    renderer: 'Nuxt',
    shot: 'path=/story/shop-productlist--default',
  },
  {
    id: 'sveltekit',
    name: 'Sample Blog',
    renderer: 'SvelteKit',
    shot: 'path=/story/components-postcard--default',
  },
  {
    id: 'astro',
    name: 'Sample Docs',
    renderer: 'Astro',
    shot: 'path=/story/content-callout--with-footer',
  },
  {
    id: 'tailwind',
    name: 'Buttons and cards',
    renderer: 'Tailwind CSS',
    shot: 'path=/story/components-card--with-actions',
  },
];

/** カタログの画面のテーマを作り込んだ例（examples/themes）。同じストーリーを、テーマごとのカタログで開く */
export const THEMED: SampleCatalog[] = THEMES.map(({ id, name }) => ({
  id: `theme-${id}`,
  name,
  renderer: 'React',
  shot: 'path=/story/pages-dashboard--default',
}));
