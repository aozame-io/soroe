# リリース（npm への公開）

`package.json` の `version` を上げて main に入れると、GitHub Actions（`.github/workflows/release.yml`。中身は `scripts/release.sh`）が

1. 版が npm にまだ無いパッケージを探し
2. CI（`ci.yml`）を丸ごと回し
3. npm に公開して（provenance つき）、タグと GitHub のリリース（ノートは自動生成）を作る

版を上げていない push では、1 で何もせずに終わる。手で何かを打つのは版を上げるところだけ。

対象は本体と `packages/*`（`private: true` のものは除く）。版はパッケージごとに別々に上げてよく、上がったものだけが出る。
本体が先に出る（ほかのパッケージが peer で本体を指すため）。

| パッケージ                  | ディレクトリ             | タグ                             |
| --------------------------- | ------------------------ | -------------------------------- |
| `web-catalog`               | `.`                      | `v<版>`                          |
| `web-catalog-addon-mdx`     | `packages/addon-mdx`     | `web-catalog-addon-mdx@<版>`     |
| `eslint-plugin-web-catalog` | `packages/eslint-plugin` | `eslint-plugin-web-catalog@<版>` |

本体の `workspaces` は開発用なので、公開するときに外す（残すと yarn 1 が入れるときに警告を出す）。
`files` に書いたパスが 1 つでも無ければ公開しない（npm は黙って飛ばすため）。

## 版の上げ方

一般公開（0.1.0）までは、パッチだけを上げる（0.0.1 → 0.0.2 → …。理由は [PLAN.md](PLAN.md) の「バージョン」）。
0.0.x の GitHub リリースはプレリリースとして作る。

```sh
npm version patch --no-git-tag-version                         # 本体
npm version patch --no-git-tag-version -w packages/addon-mdx   # ほかのパッケージ（タグは Actions が打つ）
```

これを PR にして main に入れる。版の変更は単独の PR にしなくてよい。

## npm への認証（Trusted Publishing）

トークンをリポジトリに置かず、GitHub Actions の OIDC で npm に認証する（[Trusted publishing](https://docs.npmjs.com/trusted-publishers)）。
npm 側には「このリポジトリの `release.yml` が、環境 `npm` で動いたときだけ公開してよい」と設定する。

- 公開するジョブは GitHub ホストのランナー（`ubuntu-24.04`）で動かす。npm の Trusted Publishing はそれ以外のランナーに対応していない
- npm CLI 11.5.1 以上・Node 22.14 以上が要る（mise の node で満たす）
- provenance（どのコミット・どのワークフローから作ったかの署名）は自動で付く。`package.json` の `repository` がこのリポジトリと一致している必要がある

### 最初の 1 回（パッケージがまだ npm に無いとき）

信頼の設定は「npm にあるパッケージ」にしか掛けられない。パッケージごとに、最初の版だけはトークンで出す。
3 つまとめて最初の版を出すなら、トークン 1 つで 1 回起動すれば足り、4〜5 はパッケージごとに行う。

1. npmjs.com で 2FA を有効にしたアカウントで、Granular Access Token を作る
   - Packages and scopes: Read and write、All packages（まだ無いパッケージなので個別には選べない）
   - 有効期限は最短（7 日）にする。**Bypass two-factor authentication** を有効にする（CI から打つため）
2. GitHub のリポジトリの Settings → Environments → `npm`（無ければ作る）の Environment secrets に `NPM_TOKEN` として入れる
3. Actions の画面から Release を手で起動する（Run workflow。すでに main にこのワークフローがあれば、それで 0.0.1 が出る）
4. 出たら、npmjs.com の各パッケージの Settings → Trusted Publisher → GitHub Actions に次を入れる
   - Organization or user: `knowlege-camp`
   - Repository: `web-catalog`
   - Workflow filename: `release.yml`
   - Environment name: `npm`
   - Allowed actions: `npm publish` を許可する（既定は `npm stage publish` だけ）
5. 同じ Settings の Publishing access を **Require two-factor authentication and disallow tokens** にする
6. `NPM_TOKEN` を GitHub から消し、npmjs.com でトークンを取り消す

信頼の設定は、作ってから 2 日以内に 1 回公開に成功しないと失効する。設定したら早めに次の版（0.0.2）を出して確かめる。

`npm trust github <パッケージ名> --file release.yml --repo knowlege-camp/web-catalog --env npm --allow-publish` でも同じ設定ができる（npm 11.15.0 以上、2FA つきのログインが要る）。

`packages/` にパッケージを足したら、この表に足し、最初の 1 回をトークンで出して信頼を設定する。

## うまくいかないとき

- **`ENEEDAUTH` / 認証できない**: 信頼の設定のワークフロー名・環境名・リポジトリ名が一字一句合っているか（大文字小文字も）。最初の 1 回なら `NPM_TOKEN` が環境 `npm` に入っているか
- **npm には出たのにタグ・リリースが無い**: Release を手で起動し直す。公開済みの版は npm には出さず、無いタグ・リリースだけを作る
- **同じ版を出し直したい**: できない（npm は一度使った版番号を再利用させない）。版を上げて出す
