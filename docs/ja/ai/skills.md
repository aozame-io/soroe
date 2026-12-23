# エージェントスキル

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

スキルは AI コーディングエージェントにカタログの扱い方を伝えます。伝えるのは、再利用するコンポーネントを探す、このプロジェクトの
やり方でストーリーを書く、ストーリーのテストを実行する、変更のレビューを見せるといった作業の手順です。Soroe は
Storybook 11 と同じスキル（`component-docs`、`write-stories`、`test-stories`、`ui-review`、`setup`）を、soroe のコマンド
向けに書いて提供します。

## 入れる {#install-them}

```sh
bunx soroe skills install
```

次のものが書き出されます。

- スキルごとに、`.claude/skills/<id>/SKILL.md`（Claude Code）と `.agents/skills/<id>/SKILL.md`（ほかのエージェント）。
  SKILL.md は `bunx soroe skills <id>` を実行するよう伝えるだけなので、Soroe を更新すれば指示も新しくなります。
- `AGENTS.md` の `<!-- BEGIN:soroe-skills -->` から `<!-- END:soroe-skills -->` までの節。UI を変えるときは必ずスキルを
  使うこと（初回の準備には `setup`）をエージェントに伝えます。`CLAUDE.md` があり、`AGENTS.md` をインポート（`@AGENTS.md`）して
  いなければ、`CLAUDE.md` にも同じ節を書きます。

soroe を更新した後は、もう一度実行してください。`AGENTS.md` などの節をその場で書き換え、変更が無ければそう報告します。節に加えた自分の編集を残すには、
節の前後の 2 つの目印を消します。スキルを使うのをやめるには節を消します。

## スキルを表示する {#print-a-skill}

```sh
bunx soroe skills                  # the skills, one line each
bunx soroe skills write-stories    # one skill, for this project
bunx soroe skills --all            # every skill
bunx soroe skills ui-review --mcp  # naming the dev server's MCP tools instead of commands
```

スキルの内容は `--cwd` のプロジェクトに合わせて書かれます（既定は現在のフォルダ。`--config-dir` は [CLI](../api/cli.md#a-config-folder) と
同じ）。`write-stories` はそのプロジェクトのプレビューファイルを示し、プレビューが `definePreview` を呼んでいれば
CSF Factories を、TypeScript なら普通の `Meta` / `StoryObj` 型を使います。MSW の `beforeEach({ msw })` はプロジェクトに
[msw アドオン](../writing-stories/mocking-data-and-modules/mocking-network-requests.md)があるときだけ出ます。`setup` は、
プロジェクトの表（レンダラー、プレビューファイル、言語、最も近いロックファイルから判断したパッケージマネージャー、
アドオン）から始まります。`--mcp` を付けると、シェルではなく MCP を使うエージェントのために、`bunx soroe tools` のコマンドの
代わりに、開発サーバーの [MCP エンドポイント](./mcp.md)のツール名（`docs-show`、`review-create`）で書かれます。

| スキル           | エージェントに伝えること                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `component-docs` | コンポーネントを使う・足す前に[エージェント向けツール](./tools.md)（`docs list`、`docs show`）を実行する                             |
| `write-stories`  | インポート、状態ごとに 1 ストーリー、`play` 関数、ネットワークとモジュールのモック                                                   |
| `test-stories`   | `soroe tools test run` の実行と、アクセシビリティを含む失敗の読み方・直し方                                                          |
| `ui-review`      | 変更が影響するストーリーを探し（`stories changed`）、`review create` で見せる                                                        |
| `setup`          | プロジェクトの実際のコンポーネントに合わせて、共通のプレビュー・モック・テーマを用意し、最初のストーリーを書いて、まとめてテストする |

**Storybook との違い**: Storybook は `skills` パッケージで `storybookjs/skills` リポジトリからスキルを入れますが、Soroe は
スキルを自分で書き出します。`setup` は、Vitest アドオンを足す代わりに `soroe tools test run` でストーリーを確かめ、オンラインの
ドキュメントにはリンクしません。

<!-- translated from: b56623fc77ba -->
