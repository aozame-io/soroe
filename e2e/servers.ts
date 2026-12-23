/**
 * E2E が相手にするカタログの一覧と、その立て方（`mise run test:e2e`）。
 *
 * 1 つの例ごとに dev サーバーと「静的ビルド → preview で配信」の 2 本を立て、同じ試験を両方に当てる。
 * dev とビルドで見た目や挙動が食い違うのを拾うため（Storybook 本体も dev とビルドの両方に E2E を回している）。
 */
export type Mode = 'dev' | 'build';
export const CATALOGS = [
  'react',
  'hono',
  'vanilla',
  'addons',
  'hmr',
  'compose',
  'ui',
  'uiReact',
  'refs',
] as const;
export type Catalog = (typeof CATALOGS)[number];

/** `copyOf`: dev では、この場所を `cwd` に写してから立てる（試験がファイルを書き換える）。ビルドは元の場所から作る */
type Server = { cwd: string; copyOf?: string; port: Record<Mode, number> };

/** ポートは 62xx（dev）と 63xx（ビルド）。手元で `mise run dev`（6006）を開いたままでも回せる。 */
export const SERVERS: Record<Catalog, Server> = {
  react: { cwd: 'examples/react', port: { dev: 6210, build: 6310 } },
  hono: { cwd: 'examples/hono', port: { dev: 6211, build: 6311 } },
  vanilla: { cwd: 'examples/vanilla', port: { dev: 6212, build: 6312 } },
  // 例に入っていない同梱アドオンを 1 つに集めたもの（addonsBundled.spec.ts）
  addons: { cwd: 'e2e/fixtures/addons', port: { dev: 6214, build: 6314 } },
  // ストーリーを書き換える HMR の試験専用。e2e/fixtures/hmr を e2e/.hmr に写してから立てる（dev のみ）
  hmr: { cwd: 'e2e/.hmr', copyOf: 'e2e/fixtures/hmr', port: { dev: 6213, build: 0 } },
  // 画面を組み立てるアドオン（addonCompose.spec.ts）。dev では保存がファイルを書く
  compose: {
    cwd: 'e2e/.compose',
    copyOf: 'e2e/fixtures/compose',
    port: { dev: 6215, build: 6317 },
  },
  // Soroe UI の部品（uiApp.spec.ts）。見るのは部品なので、ビルドだけでよい
  ui: { cwd: 'packages/ui-catalog', port: { dev: 0, build: 6315 } },
  uiReact: { cwd: 'packages/ui-catalog/react', port: { dev: 0, build: 6316 } },
  // 合成（refs.spec.ts）。ほかのカタログは vanilla のビルドなので、ビルドだけ
  refs: { cwd: 'e2e/fixtures/refs', port: { dev: 0, build: 6318 } },
};

export function urlOf(catalog: Catalog, mode: Mode): string {
  return `http://localhost:${String(SERVERS[catalog].port[mode])}`;
}

/** Playwright の webServer に渡すシェルのコマンド。カレントはリポジトリの根。 */
export function commandOf(catalog: Catalog, mode: Mode): string {
  const { cwd: place, copyOf, port } = SERVERS[catalog];
  const cwd = mode === 'build' ? (copyOf ?? place) : place;
  const cli = 'bun src/cli.ts';
  // 見比べる画面（compare.spec.ts）のために、自分自身を「変更前」のカタログにする
  const compare = catalog === 'react' ? ' --compare .' : '';
  if (mode === 'dev') {
    const copy = copyOf === undefined ? '' : `rm -rf ${cwd} && cp -R ${copyOf} ${cwd} && `;
    return `${copy}exec ${cli} dev --cwd ${cwd} -p ${String(port.dev)}${compare}`;
  }
  // 出力先は例の中（catalog-static）を避け、E2E 専用の e2e/.out/<例> にする
  const out = `e2e/.out/${catalog}`;
  return `${cli} build --cwd ${cwd} -o "$PWD/${out}"${compare} && exec ${cli} preview --cwd ${cwd} -o "$PWD/${out}" -p ${String(port.build)}`;
}
