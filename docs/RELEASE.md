# リリース（npm への公開）

本体（`@soroe/soroe`。コマンド名は `soroe`）と `packages/*`（`@soroe/*`）は **同じ版でそろえて、毎回一緒に出す**（変わっていないパッケージも新しい版で出る）。
版の元は本体の `package.json` の `version`。版を上げて main に入れると、まず main への push の CI（`ci.yml`）が回り、それが通ったら GitHub Actions の Release（`.github/workflows/release.yml`。中身は `scripts/release.ts`）が、CI が通ったその commit について

1. 全パッケージの版がそろっていることと、本体の版が npm にまだ無いことを確かめ
2. 公開する tarball を全パッケージ分作り（依存を入れてビルドするジョブ。公開の権限は持たない）
3. GitHub の環境 `npm` で、その tarball を npm に公開し（本体が先。リポジトリが公開なら provenance つき。依存は入れず、tarball の中身がソースと合わなければ何も出さない。比べられないのは、ビルドで作る `dts/` と `vendor/` だけ）
4. タグ `v<版>` と GitHub のリリース（ノートは自動生成）を作り
5. サイト（`.github/workflows/site.yml`）を作り直して、出した版のドキュメントと例に入れ替える

公開は必ず環境 `npm` で動き、環境の URL は公開した版の本体の npm のページ（`https://www.npmjs.com/package/@soroe/soroe/v/<版>`）になる。
リリース 1 回につき、環境の履歴（リポジトリのトップの Deployments）に 1 件残る。

CI は 1 回しか回らない（Release は CI を呼び直さず、CI が通ったことを受けて動く）。Safari のエンジンの E2E は、ふだんは差が出やすい試験だけ（`e2e/webkitPicks.ts`）で、版を上げる PR と、それを main に入れたときに全部回る。CI が落ちた commit では Release は動かない。版を上げていない push では、1 で何もせずに終わる。手で何かを打つのは版を上げるところだけ。

| パッケージ             | ディレクトリ             |
| ---------------------- | ------------------------ |
| `@soroe/soroe`         | `.`                      |
| `@soroe/addon-mdx`     | `packages/addon-mdx`     |
| `@soroe/addon-a11y`    | `packages/addon-a11y`    |
| `@soroe/eslint-plugin` | `packages/eslint-plugin` |

- 版がそろっていないと `mise run check`（`lint:deps`）と Release が落ちる
- **版の数字が飛んだり戻ったりしても落ちる**。正式版とプレリリースは別々に進み、それぞれ 1 段だけ進んだ版しか通さない（決まりは `scripts/releaseVersion.ts` の `allowedNext`）
  - 正式版は、出ているどの正式版よりも新しいこと。プレリリースは、出ているどの版よりも新しいこと。どちらも dist-tag が古い版に戻らないようにするため
  - そのうえで、すぐ下の版から 1 段だけ進んでいること。0.0.2 の次は 0.0.3 か 0.0.3-alpha.1 / -beta.1 / -rc.1 で、0.0.4 や 0.0.3-beta.2 は落ちる。0.0.3-beta.1 の次は -beta.2・-rc.1・0.0.3
  - 例: 0.0.2 と 0.1.0-alpha.3 が出ていれば、次に出せるのは 0.0.3・0.1.0-alpha.4・0.1.0-beta.1・0.1.0-rc.1
  - 比べる相手は npm に出ている全部の版（PR と `mise run check` では main の版も）。まだ何も出ていないときは 0.0.1 だけ。手元の `mise run check` は、npm に届かなければこの検査を飛ばす（PR と Release では落とす）
- **`packages/*` の `peerDependencies` の `@soroe/soroe` に、出す版が入っていなくても落ちる**。semver の範囲はプレリリースを自動では含まない（`>=0.0.1` に `0.1.0-alpha.1` は入らず、npm が ERESOLVE で落ちる）ので、`>=0.0.1 || >=0.1.0-0` のように足す
- 本体の `workspaces` は開発用なので、公開するときに外す（残すと yarn 1 が入れるときに警告を出す）
- `files` に書いたパスが 1 つでも無ければ、どのパッケージも出さない（npm は黙って飛ばすため）
- `private: true` のパッケージは出さない（`mise run release:version` は、出さないパッケージの `version` も本体と一緒に上げる）
- 画面の部品（Najimu）は `vendor/ui/` に束ねて、`@soroe/soroe` の中に入れる。使う人の手元に `@najimu/*` は入らない
- ソースを出すパッケージ（本体とアドオン）には、型の宣言（`.d.ts`）も入れる。動かすのは `.ts` のままで、公開する package.json の `exports` に `types` だけを足す。使う側の `tsc` が Soroe のソースを使う側の tsconfig で検査して、Soroe の中のエラーを出さないようにするため。宣言は `mise run declarations` が各パッケージの `dts/`（コミットしない）に作り、公開のときに `scripts/publishManifest.ts` が package.json を書き換える。リポジトリの package.json は `.ts` を指したままにする。公開する形を使う側の `tsc` で確かめるのは `mise run test:types`。入口（`exports`）の型からたどれない宣言は配らない（実装が使うだけのファイルの分。小さいファイルの数が、npm で入れる時間とディスクを増やすため）。配る大きさの上限は `mise run test:budget`（tests/budget.json）が見る
- 名前がまだ npm に無いパッケージが 1 つでもあれば、版を上げる PR の検査と Release が落ちて、どのパッケージも出さない（下の「パッケージを足すとき」）

## サイトの版

<https://aozame-io.github.io/soroe/> は npm に出した版にそろえる。決めているのは `site/channels.ts`、作るのは `mise run site:channels`。

| パス                        | 出すもの                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `/`                         | 一番新しい正式版。まだ無いうちは一番新しいプレリリース（それも無ければ main）を、断り書きつきで出す |
| `/alpha/`・`/beta/`・`/rc/` | そのチャンネルの一番新しい版。正式版のほうが新しくなったら出さず、`/` の同じページへ送る            |
| `/main/`                    | まだ npm に出していない main                                                                        |
| `/pr/<番号>/`               | 開いている PR のデモ。その PR の Soroe でビルドしたショーケースを、変更前と見くらべられる           |

- 版のチャンネルは、タグ `v<版>` の作業ツリーでビルドする。`site/channels.ts` が入っていないタグ（0.1.0-alpha.1 まで）は載らない
- 出した版のドキュメントを直したいときは、main を直して次の版を出す
- PR のデモは `preview.yml` が作り（手元では `mise run site:pr`）、`pages.yml` がサイトとそろえて出す。PR のデモが作れなくても、取れなくても、サイトは出る
- PR のデモを出すのは、このリポジトリのブランチの PR だけ。フォークと Dependabot の PR は、サイトと同じ場所で動かさない
- PR のデモは、サイトと同じオリジンで動く。サイトにログインや秘密の値を置くなら、その前に PR のデモを別のドメインへ移す

## 版の上げ方

一般公開（正式版の 0.1.0）までに出せるのは、0.0.x（とそのプレリリース）と、0.1.0 のプレリリース（0.1.0-alpha.1 など）だけ（理由は [PLAN.md](PLAN.md) の「バージョン」）。
それ以外（正式版の 0.1.0 や 0.2.0-alpha.1 など）は `mise run check` と Release が止める。

0.1.0 のプレリリースを出したあとも、正式版の 0.0.x を出せる（0.1.0-alpha.3 のあとの 0.0.3 など）。このとき

- npm の `latest` は 0.0.3 になり、`alpha` は 0.1.0-alpha.3 のまま。次の alpha は 0.1.0-alpha.4
- サイトの `/` は 0.0.3、`/alpha/` は 0.1.0-alpha.3 になる
- 中身は main そのまま。直前の alpha より後に main に入ったものも全部入る（0.0.2 に直しだけを足した版は作れない。要るならリリース用のブランチの仕組みから作る）
- 0.0.3 のプレリリース（0.0.3-alpha.1 など）は出せない。`alpha` の dist-tag が 0.1.0-alpha.3 から戻ってしまうため

一般公開を決めたら、`scripts/release.ts` の `PUBLIC_RELEASE` を `true` にする変更を版上げと同じ PR に入れる。
0.0.x の GitHub リリースはプレリリースとして作る。

```sh
mise run release:version -- patch   # 次の正式版（0.0.2 → 0.0.3。0.1.0-alpha.3 が出ていても同じ）。全パッケージの version・bun.lock・ESLint プラグインの meta を一緒に書き換える（タグは Actions が打つ）
mise run release:version -- 0.0.3   # 版を指定するとき
```

### リリースの PR のマージ（正式版は人の承認が要る）

正式版（`x.y.z`）に上げる PR は、マージすると npm の `latest` に出る。なので、あおきが GitHub の画面で承認するまでマージできないようにしている（`.github/workflows/ci.yml` の「リリースの承認」と「マージしてよいか」）。
プレリリース（`-alpha.N`・`-beta.N`・`-rc.N`）に上げる PR は承認なしでマージしてよい（Claude がマージしてもよい。あおきの決定）。

| PR の中身            | ラベル       | 「リリースの承認」 | マージ                  |
| -------------------- | ------------ | ------------------ | ----------------------- |
| 正式版に上げる       | `release`    | 承認待ちで止まる   | あおきが承認してから    |
| プレリリースに上げる | `prerelease` | スキップ（通る）   | そのまま（Claude も可） |
| version を変えない   | なし         | スキップ（通る）   | そのまま                |

- 承認待ちになるのは、CI のほかのジョブが全部通ってから。却下すると「マージしてよいか」が落ち、マージできない
- 承認は PR の Checks → CI → **Review deployments** → `release-approval` にチェック → **Approve and deploy**
- 承認のあとに push すると、もう一度承認が要る
- Claude はこの承認をしない。正式版の PR もマージしない（CLAUDE.md）

Claude もあおきの GitHub アカウントで動いているので、GitHub からは区別できない。止めているのは「Actions の画面で承認ボタンを押す」という手の操作で、Claude はそれをしない決まりにしている。

承認待ちの仕組みには、環境の Required reviewers とルールセットの設定が要る。保護の無い環境では承認なしで通ってしまうので、「リリースの承認」ジョブは、リポジトリの変数 `RELEASE_APPROVAL` が `true` のときだけ動く（`true` でないあいだ、正式版の PR は「マージしてよいか」が落ちる）。

出す側でも見る。Release は、正式版を npm に出す前に、その commit を main に入れた PR に承認の記録があるかを確かめ、無ければ何も出さずに落ちる（`scripts/releaseApproval.ts`）。上の設定が外れていても、承認なしの正式版は出ない。プレリリースでは、記録を読んだ結果をログに出すだけで、落とさない。

設定の手順:

1. Settings → Environments → **New environment** → `release-approval`
   - **Required reviewers** にチェックして `aozame-dev` を入れる。Prevent self-review は **入れない**（PR を作るのも同じアカウントなので、入れると誰も承認できなくなる）
   - **Allow administrators to bypass configured protection rules** は外す（既定はオン。管理者は承認を飛ばせてしまう）
   - Deployment branches and tags は「No restriction」のまま（PR のブランチから動くため）
2. Settings → Secrets and variables → Actions → Variables → **New repository variable** → `RELEASE_APPROVAL` = `true`
3. Settings → Rules → Rulesets → **New branch ruleset**
   - Name: `main`、Enforcement status: Active、Target branches: **Include default branch**
   - **Require a pull request before merging** と **Require status checks to pass** を入れる（承認の必要数は 0。自分の PR は自分で承認できない）
   - 必須のチェックは `マージしてよいか` の 1 つだけ（一度 PR で動いたあとに候補に出る）。CI のほかのジョブ・版の検査・承認の結果をまとめて判定し、失敗・取り消し・却下と、訳の無いスキップを落とす。ほかのジョブを直接足すと、スキップが通った扱いになる
   - **Restrict deletions** と **Block force pushes** も入れる
   - Bypass list は空のまま（入れた人・アプリは承認なしでマージできてしまう）

環境 `npm` には Required reviewers を入れない（入れるとプレリリースの公開も毎回承認待ちになる）。止めるのはマージの手前の 1 か所にする。 Deployment branches は `main` だけにする。

### プレリリース（alpha・beta・rc）

正式版の前に試してもらう版。`x.y.z-alpha.N` / `x.y.z-beta.N` / `x.y.z-rc.N` の形だけを出せる（ほかの形は検査で落とす）。

| 段      | 使いどころ                                       | npm の dist-tag | 入れ方                        |
| ------- | ------------------------------------------------ | --------------- | ----------------------------- |
| `alpha` | 作りかけ。API も変わりうる。早く触ってほしいとき | `alpha`         | `npm i -D @soroe/soroe@alpha` |
| `beta`  | 機能はそろった。不具合を探してほしいとき         | `beta`          | `npm i -D @soroe/soroe@beta`  |
| `rc`    | このまま正式版にするつもり。最後の確認           | `rc`            | `npm i -D @soroe/soroe@rc`    |
| 正式版  | ふだん使う版                                     | `latest`        | `npm i -D @soroe/soroe`       |

```sh
mise run release:version -- alpha         # 0.1.0-alpha.1 → 0.1.0-alpha.2 …（間に 0.0.3 を出していても続きから。プレリリースがまだ無ければ 0.0.2 → 0.0.3-alpha.1）
mise run release:version -- beta          # 0.1.0-alpha.2 → 0.1.0-beta.1
mise run release:version -- rc            # 0.1.0-beta.1 → 0.1.0-rc.1
mise run release:version -- patch         # 0.1.0-rc.1 → 0.1.0（正式版。一般公開までは、代わりに 0.0.x が 1 つ上がる）
mise run release:version -- 0.1.0-alpha.1 # 0.0.2 から 0.1.0 のプレリリースを始めるときは版を指定する
```

- 番号は段ごとに 1 から始める（`-alpha.0` は出せない）。同じ段をもう一度指定すると番号だけが上がる（`beta` → `0.1.0-beta.2`）
- プレリリースは `latest` を動かさない。`npm i @soroe/soroe` の人は正式版のまま（正式版をまだ出していないパッケージだけは、`latest` もその版に寄せる）
- dist-tag は段ごとに最後に出した版を指す（`@soroe/soroe@beta` は最新の beta）
- 正式版を出すと、それより古い版を指している `alpha`・`beta`・`rc` をその正式版に寄せる（全パッケージ）。`@soroe/soroe@beta` が、もう出た正式版より古い beta を入れることは無い。次の版のプレリリース（例: 正式版 0.0.2 のときの `0.0.3-beta.1`）を指す dist-tag は動かさない。まだ無い dist-tag は作らない
- GitHub のリリースもプレリリースになる。全パッケージが同じ版・同じ dist-tag で出る
- 流れは正式版と同じ（版を上げて main に入れると出る）

書き換わった `package.json`（全パッケージ）と `bun.lock` を PR にして main に入れる。
版を変えた PR には自動でラベルが付く（正式版は `release`、プレリリースは `prerelease`。版を戻すと外れる）。正式版の PR は**人が承認するまでマージできない**（次の節）。版の変更は単独の PR にしなくてよい。

## npm への認証（Trusted Publishing）

トークンをリポジトリに置かず、GitHub Actions の OIDC で npm に認証する（[Trusted publishing](https://docs.npmjs.com/trusted-publishers)）。
npm 側には「このリポジトリの `release.yml` が、環境 `npm` で動いたときだけ公開してよい」と設定する。

- 公開の権限（`id-token: write`）を持つのは `publish` ジョブだけで、そこでは `bun install` もビルドもしない。依存に悪いコードが混ざっても、npm に公開する権限までは取られないようにするため。生成するものを足すときは `pack` ジョブに足す
- 公開するジョブは GitHub ホストのランナー（`ubuntu-24.04`）で動かす。npm の Trusted Publishing はそれ以外のランナーに対応していない
- npm CLI 11.5.1 以上・Node 22.14 以上が要る（dist-tag を寄せるには npm 11.21.0 以上）。今使っている npm 12 は Node 22.22.2 以上・24.15 以上・26 以上のどれかで動く。Node はランナーに入っているもの、npm は `scripts/releasePackages.ts` に書いた版を npx で使う
- provenance（どのコミット・どのワークフローから作ったかの署名）は **リポジトリが公開のときだけ** 付く。npm は非公開リポジトリからの provenance を受け付けない（付けると公開ごと落ちる）ので、`scripts/release.ts` がリポジトリの公開・非公開を見て切り替える。`package.json` の `repository` がこのリポジトリと一致している必要がある

### パッケージを足すとき

信頼の設定は「npm にあるパッケージ」にしか掛けられず、Trusted Publishing で新しい名前は作れない。なので、最初に 1 回だけ、中身の無い版で名前を作ってから信頼を設定する。トークンは作らない。
npm の org `soroe` に入っていて、2FA を有効にしたアカウントで行う。

1. ターミナルで名前を作る（どのフォルダでもよい）。ブラウザーが開いたら承認する。`login` が終わってから次を貼る（一緒に貼ると、続きを `login` が読んでしまう）。何個足すときも 1 回で済むように、`for name in` に全部並べる

   ```sh
   npx npm@latest login
   ```

   ```sh
   for name in @soroe/addon-new-one @soroe/addon-new-two; do
     d=$(mktemp -d)
     echo "{\"name\":\"$name\",\"version\":\"0.0.0-placeholder.0\",\"license\":\"MIT\"}" > "$d/package.json"
     npx npm@latest publish "$d" --access public --tag latest
   done
   ```

2. パッケージごとに、`https://www.npmjs.com/package/<パッケージ名>/access` の Trusted Publisher → GitHub Actions に次を入れる
   - Organization or user: `aozame-io`
   - Repository: `soroe`
   - Workflow filename: `release.yml`
   - Environment name: `npm`（公開ジョブは環境 `npm` で動くので、その名前が OIDC のトークンに入る）
   - Allowed actions: `npm publish` と **Allow npm dist-tag** を入れる（既定は `npm stage publish` だけ。dist-tag は、下の `latest` の付け替えと、正式版を出したときに alpha・beta・rc を寄せるのに使う）
3. 同じページの Publishing access を **Require two-factor authentication and disallow tokens** にする

**信頼の設定は、作ってから 2 日以内に 1 回公開に成功しないと失効する。** 次の版を出す直前に行う。失効したら、消して作り直す。

`npm trust github` コマンドでも作れるが、「npm dist-tag を許可」の指定が無いので、npmjs.com の画面で入れる。

npm は最初に出した版に `latest` を付けるので、名前を作った直後の `latest` は中身の無い版を指す。正式版がまだ無いパッケージでは、Release がプレリリースを出すたびに `latest` もその版に寄せる。

リポジトリの側では、`packages/` に足して `version` を本体とそろえ、上の表に足す。ほかに足す設定は無い。

## うまくいかないとき

- **dist-tag を寄せるところで落ちる（trusted publisher cannot manage dist-tags）**: そのパッケージの信頼の設定で Allow npm dist-tag が入っているか。直したら Release を手で起動し直す（公開済みは飛ばして、dist-tag だけ寄せる）
- **`ENEEDAUTH` / 認証できない**: 信頼の設定のワークフロー名・環境名・リポジトリ名が一字一句合っているか（大文字小文字も）
- **npm には全部出たのに「タグと GitHub のリリース」が落ちた（npm に見えない）**: 出した直後の npm は処理中で数分 404 を返す。Release は最大 10 分待つ。それでも見えなければ落ちるので、npm に見えてから Release を手で起動し直す
- **一部のパッケージだけ出て止まった / npm には出たのにタグ・リリースが無い**: Release を手で起動し直す。公開済みのパッケージは飛ばし、足りないものとタグ・リリースだけを作る。手で起動したときも、main の先頭の commit で（main への push の）CI が通っていなければ止まる
- **「リリースの承認」の記録が無いと言って落ちた**: その回では npm に何も出していない。訳は 2 つある
  - 版を上げた commit の後に入った commit で Release が動いた（版を上げた commit の CI が落ちたか取り消されたか、Release を手で起動し直した）: 版を上げた commit の CI か Release を **Re-run** で回し直す。同じ commit のまま続きから出せる
  - 承認されずにマージされた: 直しの PR を出して、承認してからマージする。版は上げなくてよい（npm にまだ無い正式版なので、その PR も承認待ちになる）。一部のパッケージだけ出ていたら、次のパッチに上げる
- **版を上げてマージしたのに Release が動かない**: main の CI が落ちていないか見る。CI が通った commit でしか Release は動かない。直してから入れ直す（直す PR の版は上げない。npm にまだ出ていない版なので、そのまま出る）
- **同じ版を出し直したい**: できない（npm は一度使った版番号を再利用させない）。版を上げて出す
