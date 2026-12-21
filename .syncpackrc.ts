/**
 * 依存の指定が揃っているかを見る（`mise run lint:deps`）。
 *
 *   1. **版は直指定**（`19.3.1`）。`^` を書かない——package.json を読んだだけで何が入るか
 *      分かる状態を保つ。上げるのは `mise run update:deps` の 1 経路にする
 *   2. ただし peerDependencies は「使う側に求める範囲」なので範囲で書く（`>=18`）
 *
 * **`import` 文を書かないこと。** 型は `satisfies import('syncpack').RcFile` で参照する。
 * import 文を置くと syncpack がこのファイルを読めなくなり、黙って既定値で走る。
 */
export default {
  // syncpack は optionalDependencies を既定では読まない（bun の実行ファイルをここに置いている）
  customTypes: {
    optional: { strategy: 'versionsByName', path: 'optionalDependencies' },
  },
  semverGroups: [
    {
      label: 'peerDependencies は使う側に求める範囲なので触らない',
      dependencyTypes: ['peer'],
      isIgnored: true,
    },
    { label: '版は直指定。^ を書かない', dependencies: ['**'], range: '' },
  ],
  versionGroups: [
    {
      label:
        'bun の実行ファイル（optionalDependencies）は mise.toml の bun・packageManager と同じ版',
      dependencies: ['@oven/**'],
      pinVersion: '1.5.0',
    },
    {
      label: 'peerDependencies は devDependencies の直指定と突き合わせない',
      dependencyTypes: ['peer'],
      isIgnored: true,
    },
  ],
  // oxlint-disable-next-line typescript/consistent-type-imports -- import 文にすると syncpack が読めなくなる（冒頭の doc）
} satisfies import('syncpack').RcFile;
