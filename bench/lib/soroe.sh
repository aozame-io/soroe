# shellcheck shell=bash
# soroe_checkout <dest>: puts the soroe under test at <dest> and prints its path.
#   default      this checkout (the repository the bench/ folder is in), linked
#   WC_DIR=<dir> another checkout, linked
#   WC_REF=<sha> that commit of WC_REPO, cloned into <dest>
soroe_checkout() {
  local dest=$1 here
  here=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
  mkdir -p "$(dirname "$dest")"
  if [ -n "${WC_REF:-}" ] && [ -z "${WC_DIR:-}" ]; then
    [ -L "$dest" ] && rm "$dest"
    [ -d "$dest/.git" ] || git clone -q --no-checkout "$WC_REPO" "$dest"
    git -C "$dest" fetch -q origin "$WC_REF" && git -C "$dest" checkout -q --detach FETCH_HEAD
    (cd "$dest" && bun install --frozen-lockfile >/dev/null && bun scripts/vendor.ts >/dev/null)
  else
    local src=${WC_DIR:-$here}
    src=$(cd "$src" && pwd)
    if [ "$src" != "$dest" ]; then rm -rf "$dest" && ln -s "$src" "$dest"; fi
  fi
  echo "$dest"
}

# link_soroe <project> [soroe-dir]: node_modules/soroe and @soroe/* -> the soroe checkout (default $WORK/soroe).
# The fixtures don't list soroe in package.json: its root package.json has workspace:* devDependencies,
# which a file: dependency can't install.
link_soroe() {
  local dir=$1 src=${2:-$WORK/soroe} p
  mkdir -p "$dir/node_modules/@soroe"
  ln -sfn "$src" "$dir/node_modules/soroe"
  for p in addon-mdx addon-a11y; do ln -sfn "$src/packages/$p" "$dir/node_modules/@soroe/$p"; done
  mkdir -p "$dir/node_modules/.bin" && ln -sfn ../soroe/bin/cli.js "$dir/node_modules/.bin/soroe"
}
