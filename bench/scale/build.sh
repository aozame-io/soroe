#!/usr/bin/env bash
# usage: bash build.sh <fixture> <runs>  -> cold soroe builds (no catalog-static, cache dir or MDX tmp), prints ms + peak RSS
fx=$1
n=${2:-3}
cd "$fx" || exit 1
for _ in $(seq "$n"); do
  rm -rf catalog-static node_modules/.cache "${TMPDIR:-/tmp}/soroe-mdx"
  bun -e "const t=performance.now(); const p=Bun.spawnSync(['bun','node_modules/soroe/src/cli.ts','build'],{stdout:'pipe',stderr:'pipe'}); if(p.exitCode!==0){console.log(p.stderr.toString().slice(-2000));process.exit(1)} console.log(Math.round(performance.now()-t)+' ms, rss '+Math.round(Number(p.resourceUsage.maxRSS)/1048576)+' MB')"
done
