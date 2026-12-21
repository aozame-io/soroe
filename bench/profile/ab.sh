#!/usr/bin/env bash
# ab.sh <fixture> <runs> : interleaved build A(old) / B(new); prints medians
set -u
fx=$1
n=$2
cd "$fx" || exit 1
a=()
b=()
for _ in $(seq "$n"); do
  for v in old new; do
    rm -f node_modules/soroe
    if [ $v = old ]; then ln -s "${WC_OLD:?}" node_modules/soroe; else ln -s "${WC_DIR:?}" node_modules/soroe; fi
    s=$(date +%s%N)
    bun node_modules/soroe/src/cli.ts build >/dev/null 2>&1 || echo FAIL
    t=$((($(date +%s%N) - s) / 1000000))
    if [ $v = old ]; then a+=("$t"); else b+=("$t"); fi
  done
done
rm -f node_modules/soroe
ln -s "${WC_DIR:?}" node_modules/soroe
med() { printf '%s\n' "$@" | sort -n | sed -n "$((($# + 1) / 2))p"; }
echo "$(basename "$fx"): old median $(med "${a[@]}") ms [${a[*]}]  new median $(med "${b[@]}") ms [${b[*]}]"
