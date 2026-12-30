/**
 * サイトに載せるショーケースを、「PR の確認用」に見える形でビルドする（scripts/site.ts が呼ぶ）。
 *
 * 変更前後の比較（`--compare`）と、変更されたストーリーの一覧（`--review`）は、変更前のカタログと git の履歴が
 * 無いと試せない。そこで、ショーケースの写しの中に小さな git リポジトリを作り、「前」（下の CHANGES を戻したもの）と
 * 「いま」の 2 つのコミットを置く。本物の履歴で比べると、版を出した直後は何も変わっていないデモになってしまう。
 */
import { cp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { copyFolder } from '../media/screenshots/copyFolder';
import { dropRefs } from '../media/screenshots/dropRefs';

/** 「前」のファイル。書いてある `now` を `before` に戻す */
const CHANGES = [
  {
    file: 'src/components/StatCard.tsx',
    now: `        label={<span className="stat__label">{label}</span>}
        value={<span className="stat__value">{value}</span>}
`,
    before: `        label={<span className="stat__value">{value}</span>}
        value={<span className="stat__label">{label}</span>}
`,
  },
  // 自動で作るドキュメントのページの、説明と props の変わった行に出る
  {
    file: 'src/components/StatCard.tsx',
    now: `  /** Percent, compared with the period before */
  change?: number;
};

/** One figure of the dashboard. */
`,
    before: `  change: number;
};

/** A figure with its label. */
`,
  },
  {
    file: 'src/components/PromoBanner.tsx',
    now: `      <p className="promo__audience">{audience.join(' · ')}</p>
      <h2 className="promo__title">{title}</h2>
      <p className="promo__discount">{t('percentOff', { discount })}</p>
`,
    before: `      <h2 className="promo__title">{title}</h2>
      <p>{\`\${t('percentOff', { discount })} (\${audience.join(', ')})\`}</p>
`,
  },
  // 一覧のページは「変わったストーリー」のほかに、文章の変わったページも並べる
  {
    file: 'src/docs/Welcome.mdx',
    now: `Both start in your browser's language when they have it, and two menus change them: the 文A icon in the toolbar is for the app's components, and the gear at
the top of the sidebar, under Language, is for Soroe itself.
`,
    before: `Both start in your browser's language. The 文A icon in the toolbar changes the app's components.
`,
  },
  {
    file: 'src/docs/ja/Welcome.mdx',
    now: `アプリの画面も Soroe 自身の画面も、ブラウザーの言語に訳があれば、その言語で始まります。あとから変えるメニューは 2 つあります。
アプリのコンポーネントの言語はツールバーの文A のアイコンで、Soroe 自身の言語はサイドバーの上にある歯車の「言語」で変えます。
`,
    before: `アプリの画面も Soroe 自身の画面も、ブラウザーの言語で始まります。
アプリのコンポーネントの言語は、ツールバーの文A のアイコンで変えます。
`,
  },
];
/** 「前」には無かったファイル */
const ADDED = ['src/components/QuantityPicker.stories.tsx'];

/** 比べる相手の名前。一覧のページにこの名前が出る */
const BASE = 'main';

/**
 * 「前」は一覧（soroe-files.json、export アドオンの ZIP の元）を書いたあとに中へ移すので、一覧に足す。
 * 足さないと、ZIP から開いたカタログで比較の「前」が出ない。「前」自身の一覧は要らないので入れない。
 */
async function listBefore(out: string): Promise<void> {
  const list = Bun.file(join(out, 'soroe-files.json'));
  if (!(await list.exists())) return;
  const read: unknown = await list.json();
  if (!Array.isArray(read)) return;
  const files = read.filter((file): file is string => typeof file === 'string');
  const before = await Array.fromAsync(new Bun.Glob('before/**').scan({ cwd: out, dot: true }));
  const added = before.filter((file) => file !== 'before/soroe-files.json').toSorted();
  await list.write(JSON.stringify([...files, ...added]));
}

/**
 * `out` にいまのショーケース、`out/before` に変更前のショーケースを作る。返すのは 2 つのフォルダ。
 * `url`（公開する場所）を渡すと、貼られたリンクのためのページと画像も「いま」に作る（ショーケースの `share`）。
 * `refs` を false にすると、隣のカタログを外す。このカタログだけを立てるときに使う。
 */
export async function buildReviewedShowcase(
  root: string,
  out: string,
  { url = '', refs = true }: { url?: string; refs?: boolean } = {},
): Promise<string[]> {
  // examples/ の中に置く。`../apps/shared` と、リポジトリの node_modules が同じ書き方で届く
  const dir = await copyFolder(root, 'review');
  const from = join(root, 'examples/showcase');
  const beside = `${out}-before`;
  const beforeOut = join(out, 'before');
  const git = async (...args: string[]): Promise<void> => {
    await Bun.$`git -c user.name=soroe -c user.email=soroe@example.com -c commit.gpgsign=false -c core.hooksPath=/dev/null ${args}`
      .cwd(dir)
      .quiet();
  };
  const build = async (to: string, address: string, ...args: string[]): Promise<void> => {
    await Bun.$`bun src/cli.ts build --cwd ${dir} -o ${to} ${args}`
      .cwd(root)
      .env({ ...process.env, CATALOG_URL: address });
  };

  const copy = async (): Promise<void> => {
    await cp(from, dir, { recursive: true });
    if (!refs) await dropRefs(dir);
  };

  await rm(dir, { recursive: true, force: true });
  try {
    await copy();
    // oxlint-disable-next-line no-restricted-syntax -- 同じファイルを続けて書き換えることがあるので、順に読んで書く
    for (const { file, now, before } of CHANGES) {
      const source = Bun.file(join(dir, file));
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const text = await source.text();
      if (!text.includes(now)) {
        throw new Error(`${file} が変わった。scripts/site/reviewedShowcase.ts の CHANGES も直す`);
      }
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await source.write(text.replace(now, () => before));
    }
    await Promise.all(ADDED.map((file) => rm(join(dir, file))));
    await git('init', '--quiet', `--initial-branch=${BASE}`);
    await git('add', '--all');
    await git('commit', '--quiet', '--message=before');
    // ビルドは出力先を空にするので、「前」は隣に作っておき、後から中に移す
    await build(beside, '');
    // 比べる相手では検索しない。意味で探すモデル（16 MB）を、サイトに 2 つ置かない
    await rm(join(beside, 'soroe-search'), { recursive: true, force: true });
    await git('switch', '--quiet', '--create=change');
    await copy();
    await git('add', '--all');
    await git('commit', '--quiet', '--message=now');
    await build(out, url, '--compare', './before/', '--review', BASE);
    await rename(beside, beforeOut);
    await listBefore(out);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  return [out, beforeOut];
}
