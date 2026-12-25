/**
 * 依存の指定が揃っているかを見る（`mise run lint:deps`）。決まりは npm の @aozame/dev-tools（ほかのリポジトリと共通）。
 * 版を上げるのは Dependabot の週 1 の PR（.github/dependabot.yml）か `mise run update:deps`。
 */
export { default } from '@aozame/dev-tools/syncpack';
