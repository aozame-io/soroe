#!/usr/bin/env bash
# 本体（soroe）と packages/* を同じ版でそろえて npm に出す（.github/workflows/release.yml）。
# 版の元は本体の package.json の version。packages/* は毎回その版で一緒に出す（変わっていなくても）。
#
#   scripts/release.sh version <上げ方>        全パッケージの version を一緒に上げる（mise run release:version）。上げ方は
#                                              patch / minor / major / alpha / beta / rc / x.y.z / x.y.z-beta.N など
#                                              （alpha・beta・rc はその段のプレリリース。例: 0.0.1 → beta → 0.0.2-beta.0 → beta → 0.0.2-beta.1
#                                              → rc → 0.0.2-rc.0 → patch → 0.0.2）
#   scripts/release.sh check                   全パッケージの version が本体と同じか確かめる（lint:deps）
#   scripts/release.sh step <前の版>           本体の version が前の版から正しく 1 段だけ進んだか確かめる（数字が飛んだら落とす）
#   scripts/release.sh step-main               origin/main の版と比べて step する（lint:deps。origin/main が無ければ飛ばす）
#   scripts/release.sh plan                    本体の版が npm にまだ無いかを見る（GITHUB_OUTPUT に publish・version・url）
#   scripts/release.sh publish                 まだ出ていないパッケージを npm に出す。本体が先
#   scripts/release.sh retag                   正式版を出したら、それより古い版を指す alpha・beta・rc の dist-tag をその版に寄せる
#   scripts/release.sh release                 タグ v<版> と GitHub のリリースを作る（無ければ。gh を使う）
#
# publish と release は「npm やタグの今の状態」を見て足りない分だけを行うので、途中で落ちても
# 同じコマンドで続きからやり直せる。
set -euo pipefail
cd "$(dirname "$0")/.."

# 公開するパッケージのディレクトリ。本体（.）を先頭に、packages/* のうち private でないもの
packages() {
  echo .
  local dir
  for dir in packages/*/; do
    dir=${dir%/}
    [[ -f $dir/package.json ]] || continue
    [[ $(jq -r '.private // false' "$dir/package.json") == true ]] && continue
    echo "$dir"
  done
}

field() { jq -r ".$2" "$1/package.json"; }

# 一般公開（0.1.0）をしたか。それまでは 0.0.x（とそのプレリリース）しか出させない（docs/PLAN.md の「バージョン」）。
# 0.1.0 を出すと決めたときに、ここを true にする PR を版上げと一緒に出す
PUBLIC_RELEASE=false

# 出してよい版の形。x.y.z か、プレリリースの x.y.z-alpha.N / -beta.N / -rc.N
VERSION_RE='^[0-9]+\.[0-9]+\.[0-9]+(-(alpha|beta|rc)\.[0-9]+)?$'

# npm の dist-tag。プレリリースはその段の名前（alpha・beta・rc）に出し、npm i @soroe/soroe の latest は動かさない。
# 使う人は npm i @soroe/soroe@beta のように段を選んで入れる
dist_tag() {
  if [[ $1 =~ -(alpha|beta|rc)\. ]]; then echo "${BASH_REMATCH[1]}"; else echo latest; fi
}

# レジストリにその版のメタデータを直接引いて、HTTP の状態だけを返す。
# 200 なら公開済み、404 ならまだ無い（パッケージごと無いときも 404）。スコープの / は %2f にする
registry_status() {
  local name
  name=$(field "$1" name)
  curl -sS -o /dev/null -w '%{http_code}' -H 'Cache-Control: no-cache' "https://registry.npmjs.org/${name//\//%2f}/$(field "$1" version)"
}

check() {
  local version dir ok=0
  version=$(field . version)
  # 0.0.1 から始めて、一般公開まではパッチだけを上げる（docs/PLAN.md）。プレリリースは alpha・beta・rc だけ
  if [[ ! $version =~ $VERSION_RE ]]; then
    echo "::error file=package.json::version は x.y.z か x.y.z-(alpha|beta|rc).N の形にする（いま: $version）" >&2
    return 1
  fi
  if [[ $PUBLIC_RELEASE != true && $version != 0.0.* ]]; then
    echo "::error file=package.json::一般公開までは 0.0.x だけを出す（いま: $version）。0.1.0 を出すと決めたら scripts/release.sh の PUBLIC_RELEASE を true にする" >&2
    return 1
  fi
  while IFS= read -r dir; do
    if [[ $(field "$dir" version) != "$version" ]]; then
      echo "::error file=$dir/package.json::version を本体と同じ $version にする（いま: $(field "$dir" version)）。mise run release:version で一緒に上げる" >&2
      ok=1
    fi
  done < <(packages)
  return "$ok"
}

# 版を (x y z 段 N) に分ける。段は alpha=0・beta=1・rc=2・正式版=3（同じ x.y.z ならこの順に新しい）
parse() {
  local v=$1 core pre stage=3 n=0
  core=${v%%-*}
  if [[ $v == *-* ]]; then
    pre=${v#*-}
    case ${pre%%.*} in alpha) stage=0 ;; beta) stage=1 ;; rc) stage=2 ;; esac
    n=${pre##*.}
  fi
  echo "${core//./ } $stage $n"
}

# 前の版から次に出してよい版か。版を飛ばさず、戻らず、1 段だけ進むものだけを通す。
#   正式版 x.y.z の次: x.y.(z+1)、またはそのプレリリースの .0（x.y.(z+1)-alpha.0 / -beta.0 / -rc.0）。
#     一般公開（PUBLIC_RELEASE=true）のあとは x.(y+1).0・(x+1).0.0 とそのプレリリースの .0 も
#   プレリリース x.y.z-段.N の次: 同じ段の N+1、後ろの段の .0（alpha → beta / rc、beta → rc）、正式版 x.y.z
valid_step() {
  local prev=$1 next=$2 px py pz ps pn nx ny nz ns nn
  read -r px py pz ps pn <<<"$(parse "$prev")"
  read -r nx ny nz ns nn <<<"$(parse "$next")"
  if ((ps < 3)); then
    # プレリリースから: x.y.z は変えない
    ((nx == px && ny == py && nz == pz)) || return 1
    ((ns == 3)) && return 0
    ((ns == ps && nn == pn + 1)) && return 0
    ((ns > ps && nn == 0)) && return 0
    return 1
  fi
  # 正式版から: 次の x.y.z のどれかで、プレリリースなら .0 から
  ((ns == 3 || nn == 0)) || return 1
  ((nx == px && ny == py && nz == pz + 1)) && return 0
  if [[ $PUBLIC_RELEASE == true ]]; then
    ((nx == px && ny == py + 1 && nz == 0)) && return 0
    ((nx == px + 1 && ny == 0 && nz == 0)) && return 0
  fi
  return 1
}

# npm に出ている本体の版のうち一番新しいもの。まだ 1 つも無ければ空
latest_published() {
  local name versions v best="" bx by bz bs bn x y z st n
  name=$(field . name)
  versions=$(curl -fsS "https://registry.npmjs.org/${name//\//%2f}" 2>/dev/null | jq -r '.versions // {} | keys[]') || versions=""
  while IFS= read -r v; do
    [[ $v =~ $VERSION_RE ]] || continue
    read -r x y z st n <<<"$(parse "$v")"
    if [[ -z $best ]] || ((x > bx || (x == bx && (y > by || (y == by && (z > bz || (z == bz && (st > bs || (st == bs && n > bn))))))))); then
      best=$v
      read -r bx by bz bs bn <<<"$(parse "$v")"
    fi
  done <<<"$versions"
  echo "$best"
}

step() {
  local prev=$1 next
  next=$(field . version)
  if [[ -z $prev ]]; then
    # まだ何も出ていない: 最初の版は 0.0.1 だけ
    if [[ $next != 0.0.1 ]]; then
      echo "::error file=package.json::最初の版は 0.0.1（いま: $next）" >&2
      return 1
    fi
    return 0
  fi
  [[ $next == "$prev" ]] && return 0
  if ! valid_step "$prev" "$next"; then
    echo "::error file=package.json::$prev の次に $next は出せない（数字が飛んでいるか、戻っている）。mise run release:version -- <patch|alpha|beta|rc> で上げる" >&2
    return 1
  fi
}

version() {
  local bump=${1:?上げ方（patch / beta / x.y.z など）を渡す} current next dir args
  current=$(field . version)
  case $bump in
  alpha | beta | rc) args=(prerelease --preid "$bump") ;;
  patch | minor | major | premajor | preminor | prepatch) args=("$bump") ;;
  *) args=("$bump") ;;
  esac
  # 次の版の計算は npm の semver に任せる（本体で計算して、その版をほかのパッケージにそのまま書く）。
  # npm version は package.json の書式を保ったまま version だけを書き換える（タグは Actions が打つ）
  npm version "${args[@]}" --no-git-tag-version --ignore-scripts --no-workspaces-update >/dev/null
  next=$(field . version)
  if [[ ! $next =~ $VERSION_RE ]]; then
    npm version "$current" --no-git-tag-version --allow-same-version --ignore-scripts --no-workspaces-update >/dev/null
    echo "$next は出せない形（x.y.z か x.y.z-(alpha|beta|rc).N）。元に戻した" >&2
    return 2
  fi
  while IFS= read -r dir; do
    [[ $dir == . ]] && continue
    (cd "$dir" && npm version "$next" --no-git-tag-version --allow-same-version --ignore-scripts --no-workspaces-update >/dev/null)
    # ソースに版を書いているパッケージ（ESLint プラグインの meta。JSON の import を避けて直書きしている）も合わせる
    if [[ -f $dir/src/index.js ]] && grep -q "^export const meta = { name: '[^']*', version: '" "$dir/src/index.js"; then
      sed -i.bak -E "s/^(export const meta = \{ name: '[^']*', version: ')[^']*'/\1$next'/" "$dir/src/index.js"
      rm -f "$dir/src/index.js.bak"
    fi
  done < <(packages)
  # bun.lock も workspaces の版を持っているので書き直す（CI は --frozen-lockfile で食い違いを落とす）
  bun install >/dev/null
  echo "$current → $next（npm の dist-tag: $(dist_tag "$next")。package.json・bun.lock・ESLint プラグインの meta をコミットする）"
}

plan() {
  local version status publish
  check
  # npm に出ている一番新しい版から、正しく 1 段だけ進んでいるか（まだ何も無ければ 0.0.1 だけ）
  step "$(latest_published)"
  version=$(field . version)
  status=$(registry_status .)
  case $status in
  200) publish=false ;;
  404) publish=true ;;
  *)
    echo "::error::npm のレジストリから想定外の応答（$status）" >&2
    return 1
    ;;
  esac
  if [[ -n ${GITHUB_OUTPUT:-} ]]; then
    {
      echo "publish=$publish"
      echo "version=$version"
      # GitHub の環境（npm）に出す URL。公開した版の本体の npm のページ
      echo "url=https://www.npmjs.com/package/$(field . name)/v/$version"
    } >>"$GITHUB_OUTPUT"
  fi
  echo "$(field . name)@$version: npm に未公開 = $publish" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

publish() {
  local dir path missing dirs=()
  check
  # 公開の直前にもう一度、npm に出ている一番新しい版から数字を飛ばさずに進んでいるかを見る（飛んでいたら何も出さない）
  step "$(latest_published)"
  # 先に全部のパッケージの files を確かめる（1 つでも欠けていたら、どれも出さない）。
  # npm は files に書いたパスが無くても黙って飛ばすため
  missing=0
  while IFS= read -r dir; do
    dirs+=("$dir")
    while IFS= read -r path; do
      if [[ ! -e $dir/$path ]]; then
        echo "::error file=$dir/package.json::files の $path が無い（生成物なら mise の postinstall で作られるはず）" >&2
        missing=1
      fi
    done < <(jq -r '.files[]' "$dir/package.json")
  done < <(packages)
  ((missing == 0)) || return 1
  # --provenance: どのコミット・どのワークフローから作ったかの署名（GitHub Actions の OIDC）を付ける。
  # npm は非公開リポジトリからの provenance を受け付けず、付けると公開ごと落ちるので、公開リポジトリのときだけ付ける
  # （REPO_PRIVATE は release.yml が渡す。Trusted Publishing なら公開リポジトリでは付けなくても自動で付く）
  local -a provenance=()
  if [[ ${REPO_PRIVATE:-true} == false ]]; then
    provenance=(--provenance)
  fi
  # 本体が先（ほかのパッケージが peer で本体を指すため）
  for dir in "${dirs[@]}"; do
    if [[ $(registry_status "$dir") == 200 ]]; then
      echo "$(field "$dir" name)@$(field "$dir" version) は公開済み"
      continue
    fi
    if [[ $dir == . ]]; then
      # workspaces は開発用。公開物に残すと yarn 1 が入れるときに警告を出すので、この作業ツリーの写しから外す
      jq 'del(.workspaces, ."//workspaces")' package.json >"${RUNNER_TEMP:-/tmp}/package.json"
      mv "${RUNNER_TEMP:-/tmp}/package.json" package.json
    fi
    # --ignore-scripts: 公開の途中でライフサイクルスクリプトを走らせない
    # --tag: プレリリースは alpha・beta・rc、それ以外は latest（npm はプレリリースに --tag を求める）
    (cd "$dir" && npm publish --access public --ignore-scripts --tag "$(dist_tag "$(field "$dir" version)")" "${provenance[@]}")
  done
}

# a が b より古いか（a はプレリリースでもよい、b は正式版）。x.y.z を数で比べ、同じならプレリリースのほうが古い
older_than_release() {
  local a=$1 b=$2 a_core i
  a_core=${a%%-*}
  local -a x y
  IFS=. read -r -a x <<<"$a_core"
  IFS=. read -r -a y <<<"$b"
  for i in 0 1 2; do
    ((x[i] < y[i])) && return 0
    ((x[i] > y[i])) && return 1
  done
  [[ $a == *-* ]]
}

# 正式版を出したあと、alpha・beta・rc の dist-tag がそれより古い版を指していたら正式版に寄せる。
# npm i @soroe/soroe@beta が、もう出た正式版より古い beta を入れないようにするため。
# 新しいプレリリース（例: 次の版の beta）を指している dist-tag は動かさない。無い dist-tag は作らない
retag() {
  local version dir name tags tag current
  version=$(field . version)
  if [[ $version == *-* ]]; then
    echo "$version はプレリリースなので dist-tag は寄せない"
    return 0
  fi
  while IFS= read -r dir; do
    name=$(field "$dir" name)
    # 公開パッケージの dist-tag は認証なしで読める
    tags=$(curl -fsS "https://registry.npmjs.org/-/package/${name//\//%2f}/dist-tags")
    for tag in alpha beta rc; do
      current=$(jq -r --arg tag "$tag" '.[$tag] // empty' <<<"$tags")
      [[ -n $current ]] || continue
      if older_than_release "$current" "$version"; then
        echo "$name: $tag を $current から $version に寄せる"
        # Trusted Publishing では、信頼の設定で「npm dist-tag を許可」にしておく（npm 11.21.0 以上）
        npm dist-tag add "$name@$version" "$tag"
      fi
    done
  done < <(packages)
}

release() {
  local version tag flags=() dir
  version=$(field . version)
  tag="v$version"
  # 全部のパッケージが npm に出ていなければ、タグもリリースも作らない。
  # 出した直後は npm が処理中で数分 404 を返す（初めての名前ほど遅い）ので、少し待つ。待っても無ければ落とす
  # （黙って成功にすると、タグとリリースが無いまま気づかない。直ったら Release を手で起動し直す）
  local missing tries=0
  while :; do
    missing=()
    while IFS= read -r dir; do
      if [[ $(registry_status "$dir") != 200 ]]; then
        missing+=("$(field "$dir" name)@$version")
      fi
    done < <(packages)
    ((${#missing[@]} == 0)) && break
    if ((++tries > ${RELEASE_WAIT_TRIES:-40})); then
      echo "::error::${missing[*]} が npm に見えないので、$tag のリリースは作らない（npm に出たら Release を手で起動し直す）"
      return 1
    fi
    echo "${missing[*]} はまだ npm に見えない。15 秒待つ（$tries 回目）"
    sleep "${RELEASE_WAIT_SECONDS:-15}"
  done
  if gh release view "$tag" >/dev/null 2>&1; then
    echo "$tag のリリースはもうある"
    return 0
  fi
  # プレリリース（-alpha / -beta / -rc）と、一般公開（0.1.0）までの 0.0.x は GitHub でもプレリリースにする
  if [[ $version == *-* || $version == 0.0.* ]]; then
    flags=(--prerelease)
  fi
  gh release create "$tag" --target "${RELEASE_SHA:-$GITHUB_SHA}" --title "$tag" --generate-notes "${flags[@]}"
}

case ${1:-} in
version) version "${2:-}" ;;
check) check ;;
step) step "${2-}" ;;
step-main)
  if base=$(git show origin/main:package.json 2>/dev/null | jq -r .version) && [[ -n $base ]]; then
    step "$base"
  else
    echo "origin/main が無いので版の進み方は見ない"
  fi
  ;;
plan) plan ;;
publish) publish ;;
retag) retag ;;
release) release ;;
*)
  echo "使い方: $0 version <patch|minor|major|alpha|beta|rc|x.y.z[-beta.N]> | check | step <前の版> | plan | publish | retag | release" >&2
  exit 2
  ;;
esac
