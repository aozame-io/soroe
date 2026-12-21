#!/usr/bin/env bash
# npm / pnpm / yarn で web-catalog を入れて、**手元に bun が無い状態で** 動くかを確かめる
# （`mise run test:install`）。
#
#   tests/install.sh [パッケージマネージャー@版 ...]   既定は下の DEFAULT_MANAGERS
#
# 1 つのパッケージマネージャーごとに、空のプロジェクトへ `npm pack` した tarball を入れて
#   1. bun の実行ファイルを依存として落とさないこと（node_modules に @oven/bun-* が無い）
#   2. bin の起動シム（bin/cli.js）が、bun が無いので初回に 1 回だけ取ってきて（bin/fetchBun.js）
#      キャッシュに置き、本体を起こせるか（--version → init → index → build）。2 つ目からはキャッシュを使うか
#   3. 承認の要るビルドスクリプトが無く、pnpm でもそのまま入るか（pnpm 11 以降は止めると失敗で終わる）
# を見る。yarn 2 以降は、既定の PnP（node_modules を作らない）では直し方を出して止まることを確かめてから、
# `nodeLinker: node-modules` にして同じことを確かめる（bun は PnP の zip を読めない）。
# 最後に、PATH に新しい bun があればそちらを優先すること、取ってこられないときに直し方を出すことを npm で確かめる。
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

# 取ってきた bun の置き場所。パッケージマネージャーをまたいで共有し、最初の 1 回だけ落とす
export WEB_CATALOG_CACHE_DIR="$work/bun-cache"
first_fetch=1

# --- tarball -----------------------------------------------------------------------
# --ignore-scripts: 念のため（パッケージにライフサイクルスクリプトは置かない）
tarball=$(cd "$root" && npm pack --ignore-scripts --silent --pack-destination "$work")
tarball="$work/$tarball"
# MDX はアドオン（別パッケージ）。satteri（OS 別バイナリ）はこちらの依存
addon=$(cd "$root/packages/addon-mdx" && npm pack --ignore-scripts --silent --pack-destination "$work")
addon="$work/$addon"
echo "packed: $tarball $addon"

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
      npm install --no-audit --no-fund "$tarball" "$addon" 2>&1 | tee "$project/npm.log"
      # インストールスクリプトが無いこと（npm 11 は承認されていないものを警告する）
      if grep -q 'install-scripts' "$project/npm.log"; then
        echo "web-catalog にインストールスクリプトがあります" >&2
        exit 1
      fi
      ;;
    pnpm)
      "${pm[@]}" add "$tarball" "$addon"
      ;;
    yarn)
      # yarn 2 以降は既定が PnP（node_modules を作らない）。それもそのまま試す
      touch yarn.lock
      "${pm[@]}" add "web-catalog@file:$tarball" "web-catalog-addon-mdx@file:$addon"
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

    if [[ -n $(find node_modules -maxdepth 4 -path '*@oven/bun-*' -print -quit) ]]; then
      echo "bun の実行ファイルが依存として入っています" >&2
      exit 1
    fi
    local log="$project/debug.log"
    WEB_CATALOG_DEBUG=1 "${run[@]}" --version 2>"$log"
    cat "$log"
    if [[ $first_fetch == 1 ]]; then
      grep -q "using bun from download: $WEB_CATALOG_CACHE_DIR/" "$log"
    else
      grep -q "using bun from cache: $WEB_CATALOG_CACHE_DIR/" "$log"
    fi

    "${run[@]}" init
    # MDX の docs ページ: アドオンを足し、その依存の satteri（OS 別バイナリ）だけで変換できるか（@mdx-js/mdx は入れない）
    sed -i.bak "s|^export default defineConfig({|export default defineConfig({ addons: ['web-catalog-addon-mdx'],|" web-catalog.config.ts
    grep -q "web-catalog-addon-mdx" web-catalog.config.ts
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
  first_fetch=0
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

# --- bun を取ってこられなかったときに直し方を出す --------------------------------------
echo
echo "=== 取ってこられないときの案内 ==="
(
  project=$(find "$work" -maxdepth 1 -name 'project-npm*' | head -n 1)
  [[ -n $project ]] || exit 0
  cd "$project"
  export PATH="$clean_path"
  # 空のキャッシュと、つながらないレジストリ（ネットワークに出られない CI の代わり）
  export WEB_CATALOG_CACHE_DIR="$work/empty-cache" npm_config_registry=http://127.0.0.1:9/ npm_config_fetch_retries=0
  if node_modules/.bin/web-catalog --version 2>"$project/offline.log"; then
    echo "bun が無いのに動いてしまいました" >&2
    exit 1
  fi
  cat "$project/offline.log"
  grep -q 'bun を取ってこられませんでした' "$project/offline.log"
  grep -q 'npm i -D @oven/bun-' "$project/offline.log"
)
echo "ok: 取ってこられないときの案内"

# --- 使う側が bun のパッケージを依存に入れておけば、取ってこずにそれを使う ---------------------
echo
echo "=== 依存に入れた @oven/bun-* を使う ==="
(
  project=$(find "$work" -maxdepth 1 -name 'project-npm*' | head -n 1)
  [[ -n $project ]] || exit 0
  cd "$project"
  export PATH="$clean_path" WEB_CATALOG_CACHE_DIR="$work/empty-cache"
  name=$(node --input-type=module -e "
    import { platformPackages, systemProbe } from '$root/bin/findBun.js';
    const p = systemProbe(() => ({ status: 1, stdout: '' }));
    console.log(platformPackages(p.platform, p.arch, p.isMusl())[0]);")
  version=$(node -p "require('$root/bin/bunDist.json').version")
  npm install --no-audit --no-fund -D "$name@$version"
  WEB_CATALOG_DEBUG=1 node_modules/.bin/web-catalog --version 2>"$project/peer.log"
  cat "$project/peer.log"
  grep -q "using bun from package: $(pwd -P)/node_modules/$name/" "$project/peer.log"
  if [[ -e $WEB_CATALOG_CACHE_DIR/bun-$version ]]; then
    echo "依存の bun があるのに取ってきました" >&2
    exit 1
  fi
)
echo "ok: 依存に入れた @oven/bun-*"
