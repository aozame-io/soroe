/**
 * 開発レポート（サイトの /dev-report/）の設定。.github/workflows/site.yml の report ジョブが、
 * Sodatsu（https://github.com/aozame-io/sodatsu）に読ませる。書ける項目は Sodatsu の README。
 */
export default {
  // 日本時間
  tz: 9,
  repos: [
    {
      repo: 'aozame-io/soroe',
      ci: 'ci.yml',
      // 人がマージすると決めている PR のラベル（docs/RELEASE.md）
      humanMergeLabel: 'release',
      npm: '@soroe/soroe',
      // ファイルの分け方。上から順に当てて、最初に当たった種類にする。counted が false の種類は、PR の重さに数えない
      categories: [
        {
          name: '生成物・取り込み',
          counted: false,
          patterns: [
            /(?:^|\/)[^/]+\.(?:lock|lockb|snap)$/u,
            /(?:^|\/)package-lock\.json$/u,
            /\.min\.js$/u,
            /__snapshots__\//u,
            /(?:^|\/)vendor\//u,
            /^\.claude\/skills\//u,
          ],
        },
        { name: '訳', counted: false, patterns: [/^docs\/(?:ja|zh)\//u] },
        { name: 'ドキュメント', counted: true, patterns: [/^(?:docs|site)\//u, /^[^/]+\.mdx?$/u] },
        {
          name: 'テスト・計測',
          counted: true,
          patterns: [
            /^(?:tests|e2e|bench)\//u,
            /(?:^|\/)__tests__\//u,
            /\.(?:test|spec)\.[a-z]+$/u,
          ],
        },
        { name: '製品コード', counted: true, patterns: [/^(?:src|packages|bin)\//u] },
      ],
    },
  ],
};
