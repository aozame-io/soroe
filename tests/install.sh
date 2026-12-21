#!/usr/bin/env bash
# npm / pnpm / yarn で web-catalog を入れて、**手元に bun が無い状態で** 動くかを確かめる
# （`mise run test:install`）。
#
#   tests/install.sh [パッケージマネージャー@版 ...]   既定は下の DEFAULT_MANAGERS
#
# 1 つのパッケージマネージャーごとに、空のプロジェクトへ `npm pack` した tarball を入れて
#   1. 依存の bun（optionalDependencies の @oven/bun-<OS>-<CPU>）が入り、bin の起動シム（bin/cli.js）が
#      それを見つけて本体を起こせるか（--version → init → index → build）
#   2. どこの bun を使ったか（WEB_CATALOG_DEBUG）が、このプロジェクトに入った依存の bun か
#   3. 承認の要るビルドスクリプトが無く、pnpm でもそのまま入るか（pnpm 11 以降は止めると失敗で終わる）
# を見る。yarn 2 以降は、既定の PnP（node_modules を作らない）では直し方を出して止まることを確かめてから、
# `nodeLinker: node-modules` にして同じことを確かめる（bun は PnP の zip を読めない）。
# 最後に、PATH に新しい bun があればそちらを優先することも npm で 1 回確かめる。
#
# パッケージマネージャー本体は npx で版を指定して取ってくる（mise の [tools] には入れない。
# ここでしか使わず、版ごとに試したいので）。
set -euo pipefail

DEFAULT_MANAGERS=(npm pnpm@10.34.10 pnpm@12.30.1 yarn@1.22.22 yarn@4.19.0)
managers=("$@")
if [[ ${#managers[@]} -eq 0 ]]; then
  managers=("${DEFAULT_MANAGERS[@]}")
fi

root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

real_bun=$(command -v bun || true)

# --- bun の無い PATH を作る ------------------------------------------------------
# node と npm / npx は使いたいが、同じディレクトリに bun が居ることがある（mise や npm -g）。
# 要るものだけを別のディレクトリに張って、bun の居るディレクトリは PATH から外す。
tools="$work/tools"
mkdir -p "$tools"
for cmd in node npm npx; do
  ln -s "$(command -v "$cmd")" "$tools/$cmd"
done
clean_path="$tools"
IFS=: read -r -a dirs <<<"$PATH"
for dir in "${dirs[@]}"; do
  if [[ -n $dir && ! -e "$dir/bun" && ! -e "$dir/bun.exe" ]]; then
    clean_path="$clean_path:$dir"
  fi
done
if PATH="$clean_path" command -v bun >/dev/null; then
  echo "bun を PATH から外せませんでした: $(PATH="$clean_path" command -v bun)" >&2
  exit 1
fi

# NODE_PATH があると、プロジェクトの外（グローバル）に入った bun パッケージまで見えてしまう
unset NODE_PATH

# --- tarball -----------------------------------------------------------------------
# --ignore-scripts: prepare（husky）は開発用なので走らせない
tarball=$(cd "$root" && npm pack --ignore-scripts --silent --pack-destination "$work")
tarball="$work/$tarball"
# MDX の docs ページは任意の peerDependency。使う側と同じく一緒に入れる（版は devDependencies と揃える）
mdx="@mdx-js/mdx@$(node -p "require('$root/package.json').devDependencies['@mdx-js/mdx']")"
echo "packed: $tarball"

# --- 1 つのパッケージマネージャーで確かめる ----------------------------------------
check() {
  local manager=$1
  local name=${manager%%@*}
  local project="$work/project-${manager//[@.]/-}"
  mkdir -p "$project"
  echo
  echo "=== $manager ==="
  (
    cd "$project"
    export PATH="$clean_path"
    echo '{ "name": "install-check", "version": "0.0.0", "private": true }' >package.json
    local pm=(npx --yes "$manager")
    if [[ $name == yarn && $manager != yarn@1.* ]]; then
      # yarn 2 以降は npm では @yarnpkg/cli-dist という名前で配られている
      pm=(npx --yes -p "@yarnpkg/cli-dist@${manager#yarn@}" yarn)
      # CI では yarn が既定で lockfile の書き換えを禁じる。ここでは新しく作るので許す
      export YARN_ENABLE_IMMUTABLE_INSTALLS=false
    fi
    case $name in
    npm)
      pm=(npm)
      npm install --no-audit --no-fund "$tarball" "$mdx"
      ;;
    pnpm)
      "${pm[@]}" add "$tarball" "$mdx"
      ;;
    yarn)
      # yarn 2 以降は既定が PnP（node_modules を作らない）。それもそのまま試す
      touch yarn.lock
      "${pm[@]}" add "web-catalog@file:$tarball" "$mdx"
      if [[ $manager != yarn@1.* ]]; then
        if "${pm[@]}" web-catalog --version 2>"$project/pnp.log"; then
          echo "PnP なのに止まりませんでした" >&2
          exit 1
        fi
        cat "$project/pnp.log"
        grep -q 'nodeLinker: node-modules' "$project/pnp.log"
        echo 'nodeLinker: node-modules' >.yarnrc.yml
        "${pm[@]}" install
      fi
      ;;
    esac

    local run=("${pm[@]}" exec web-catalog)
    if [[ $name == npm ]]; then
      run=(npx --no-install web-catalog)
    elif [[ $name == yarn ]]; then
      # yarn の run は node の置き場所を PATH に足す。そこに bun が並ぶ手元（npm -g で入れたなど）
      # では依存の bun を確かめられないので、.bin を直接起こす
      run=(node_modules/.bin/web-catalog)
    fi

    local log="$project/debug.log"
    WEB_CATALOG_DEBUG=1 "${run[@]}" --version 2>"$log"
    cat "$log"
    grep -q "using bun from package: $(pwd -P)/" "$log"

    "${run[@]}" init
    # MDX の docs ページ（@mdx-js/mdx などの依存）も、入れた先で解決できるか
    mkdir -p docs
    printf '%s\n' \
      "import { Canvas, Meta } from 'web-catalog/blocks';" \
      "import * as ExampleStories from '../src/stories/Example.stories';" \
      '' \
      '<Meta title="Guides/Intro" />' \
      '' \
      '# Intro' \
      '' \
      '<Canvas of={ExampleStories.Primary} />' >docs/intro.mdx
    "${run[@]}" index >index.json
    grep -q '"example-button--primary"' index.json
    grep -q '"guides-intro--docs"' index.json
    "${run[@]}" build --out catalog-static
    test -f catalog-static/index.html
    test -f catalog-static/index.json
    echo "ok: $manager"
  )
}

for manager in "${managers[@]}"; do
  check "$manager"
done

# --- PATH の bun が新しければそちらを使う -------------------------------------------
if [[ -n $real_bun ]]; then
  echo
  echo "=== PATH の bun を優先する ==="
  project=$(find "$work" -maxdepth 1 -name 'project-npm*' | head -n 1)
  if [[ -n $project ]]; then
    (
      cd "$project"
      PATH="$(dirname "$real_bun"):$clean_path"
      export PATH
      WEB_CATALOG_DEBUG=1 node_modules/.bin/web-catalog --version 2>&1 | tee "$project/path.log"
      grep -q "using bun from path: $(realpath "$real_bun")" "$project/path.log"
    )
    echo "ok: PATH の bun"
  fi
fi

# --- bun が入らなかったときに直し方を出す ---------------------------------------------
echo
echo "=== optional を省いたときの案内 ==="
(
  project="$work/project-omit-optional"
  mkdir -p "$project"
  cd "$project"
  export PATH="$clean_path"
  echo '{ "name": "install-check", "version": "0.0.0", "private": true }' >package.json
  npm install --no-audit --no-fund --omit=optional "$tarball"
  if node_modules/.bin/web-catalog --version 2>"$project/omit.log"; then
    echo "bun が無いのに動いてしまいました" >&2
    exit 1
  fi
  cat "$project/omit.log"
  grep -q -- '--omit=optional' "$project/omit.log"
)
echo "ok: optional を省いたときの案内"
