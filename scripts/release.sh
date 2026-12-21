#!/usr/bin/env bash
# 本体と packages/* のうち、package.json の版が npm にまだ無いものを公開する（.github/workflows/release.yml）。
#
#   scripts/release.sh plan      未公開のパッケージを一覧にする（GITHUB_OUTPUT があれば publish=true/false も書く）
#   scripts/release.sh publish   未公開のものを npm に出す。本体が先（ほかのパッケージが peer で本体を指すため）
#   scripts/release.sh release   各パッケージのタグと GitHub のリリースを作る（無いものだけ。gh を使う）
#
# どれも「npm やタグの今の状態」を見て足りない分だけを行うので、途中で落ちても同じコマンドで続きからやり直せる。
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

# レジストリにその版のメタデータを直接引いて、HTTP の状態だけを返す。
# 200 なら公開済み、404 ならまだ無い（パッケージごと無いときも 404）。スコープの / は %2f にする
registry_status() {
  local name
  name=$(field "$1" name)
  curl -sS -o /dev/null -w '%{http_code}' "https://registry.npmjs.org/${name//\//%2f}/$(field "$1" version)"
}

# 本体は v<版>、ほかは <名前>@<版>（同じリポジトリに複数のパッケージがあるときの慣習）
tag_of() {
  if [[ $1 == . ]]; then
    echo "v$(field "$1" version)"
  else
    echo "$(field "$1" name)@$(field "$1" version)"
  fi
}

# 版がまだ npm に無いパッケージのディレクトリを出す
unpublished() {
  local dir name version status
  while IFS= read -r dir; do
    name=$(field "$dir" name)
    version=$(field "$dir" version)
    # 0.0.1 から始めて、一般公開まではパッチだけを上げる（docs/PLAN.md）。プレリリース表記などは出さない
    if [[ ! $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
      echo "::error file=$dir/package.json::version は x.y.z の形にする（いま: $version）" >&2
      return 1
    fi
    status=$(registry_status "$dir")
    case $status in
    200) ;;
    404) echo "$dir" ;;
    *)
      echo "::error::npm のレジストリから想定外の応答（$name@$version: $status）" >&2
      return 1
      ;;
    esac
  done < <(packages)
}

plan() {
  local dirs dir
  dirs=$(unpublished)
  if [[ -n ${GITHUB_OUTPUT:-} ]]; then
    echo "publish=$([[ -n $dirs ]] && echo true || echo false)" >>"$GITHUB_OUTPUT"
  fi
  {
    echo "### npm に未公開の版"
    if [[ -z $dirs ]]; then
      echo "無い（公開するものは無い）"
    fi
    while IFS= read -r dir; do
      [[ -n $dir ]] && echo "- $(field "$dir" name)@$(field "$dir" version)"
    done <<<"$dirs"
  } | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

publish() {
  local dirs dir path missing
  # 先に一覧を変数に取る（レジストリの問い合わせが落ちたら、ここで止まる）
  dirs=$(unpublished)
  [[ -n $dirs ]] || return 0
  while IFS= read -r dir; do
    # npm は files に書いたパスが無くても黙って飛ばすので、欠けた tarball を出さないようにここで止める
    missing=0
    while IFS= read -r path; do
      if [[ ! -e $dir/$path ]]; then
        echo "::error file=$dir/package.json::files の $path が無い（生成物なら mise の postinstall で作られるはず）" >&2
        missing=1
      fi
    done < <(jq -r '.files[]' "$dir/package.json")
    ((missing == 0)) || return 1
    if [[ $dir == . ]]; then
      # workspaces は開発用。公開物に残すと yarn 1 が入れるときに警告を出すので、この作業ツリーの写しから外す
      jq 'del(.workspaces, ."//workspaces")' package.json >"$RUNNER_TEMP/package.json"
      mv "$RUNNER_TEMP/package.json" package.json
    fi
    # --provenance: どのコミット・どのワークフローから作ったかの署名（GitHub Actions の OIDC）を付ける。
    # --ignore-scripts: 公開の途中でライフサイクルスクリプトを走らせない
    (cd "$dir" && npm publish --access public --provenance --ignore-scripts)
  done <<<"$dirs"
}

release() {
  local dir tag version flags
  while IFS= read -r dir; do
    tag=$(tag_of "$dir")
    version=$(field "$dir" version)
    # npm にまだ無い版のタグは打たない（公開が落ちたときに、出ていない版のリリースを作らない）
    if [[ $(registry_status "$dir") != 200 ]]; then
      echo "$tag は npm に無いのでリリースを作らない"
      continue
    fi
    if gh release view "$tag" >/dev/null 2>&1; then
      echo "$tag のリリースはもうある"
      continue
    fi
    # 一般公開（0.1.0）までは 0.0.x をプレリリースとして出す
    flags=()
    if [[ $version == 0.0.* ]]; then
      flags=(--prerelease)
    fi
    # 本体以外は latest にしない（リポジトリのトップの「最新のリリース」は本体にする）
    if [[ $dir != . ]]; then
      flags+=(--latest=false)
    fi
    gh release create "$tag" --target "$GITHUB_SHA" --title "$tag" --generate-notes "${flags[@]}"
  done < <(packages)
}

case ${1:-} in
plan) plan ;;
publish) publish ;;
release) release ;;
*)
  echo "使い方: $0 plan|publish|release" >&2
  exit 2
  ;;
esac
