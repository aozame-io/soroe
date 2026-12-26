/** レポートを 1 枚の HTML にする。Najimu のスタイルごと入れる。 */
import { escape } from './charts';
import type { Collected } from './collect';
import { TZ } from './config';
import { kit, show, STYLES } from './kit';
import { agentic, delivery, output, rework } from './sectionsFlow';
import { outcome, people, size } from './sectionsSize';
import type { Summary } from './summary';
import { BUCKET_LABEL, stamp } from './time';

// 書体は Soroe のサイトと同じ Geist と Noto Sans JP
const FONTS =
  'https://fonts.googleapis.com/css2?family=Geist:wght@400..700&amp;family=Noto+Sans+JP:wght@400..700&amp;display=swap';
const PAGE_CSS = `
:root{--najimu-font:"Geist","Noto Sans JP",system-ui,sans-serif}
body{margin:0;font:var(--najimu-text-m)/1.6 var(--najimu-font);color:var(--najimu-text);background:var(--najimu-bg)}
main{max-width:1000px;margin:0 auto;padding:var(--najimu-space-xl) var(--najimu-space-l) var(--najimu-space-3xl)}
.chart svg{width:100%;height:auto;display:block}.chart text{font-family:var(--najimu-font);font-size:11px;fill:var(--najimu-text-muted)}
.grid{stroke:var(--najimu-border)}.bar,.dot{fill:var(--najimu-accent)}.dot{stroke:var(--najimu-surface);stroke-width:2;opacity:0}g:hover>.dot{opacity:1}
.hit{fill:transparent}g:hover>.hit{fill:var(--najimu-surface-hover)}.line{fill:none;stroke:var(--najimu-accent);stroke-width:2;stroke-linejoin:round}
.hbars{display:grid;grid-template-columns:max-content 1fr max-content;gap:var(--najimu-space-xs) var(--najimu-space-m);align-items:center;font-size:var(--najimu-text-s)}
.hbars i{display:block;block-size:var(--najimu-space-m);border-radius:0 var(--najimu-radius-s) var(--najimu-radius-s) 0;background:var(--najimu-accent);min-inline-size:2px}
.hbars div:nth-child(3n),.num{font-variant-numeric:tabular-nums;text-align:end}
#tip{position:fixed;pointer-events:none;background:var(--najimu-text);color:var(--najimu-bg);font-size:var(--najimu-text-s);padding:var(--najimu-space-2xs) var(--najimu-space-s);border-radius:var(--najimu-radius-s);display:none;z-index:9}
@media print{.najimu-card,.najimu-stat{break-inside:avoid}}`;
const TIP_JS = `const tip=document.getElementById('tip');document.addEventListener('pointermove',(e)=>{const g=e.target.closest&&e.target.closest('[data-tip]');if(!g){tip.style.display='none';return}tip.textContent=g.dataset.tip;tip.style.display='block';tip.style.left=Math.min(e.clientX+12,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=(e.clientY-32)+'px'});`;

export async function page(data: Collected, summary: Summary): Promise<string> {
  const parts = kit(data, summary);
  const { h } = parts;
  const lead = `${stamp(data.asOf, TZ)} 時点。期間は ${show(summary.spanHours)} 時間（最初の PR から、最後のマージまで）。グラフの 1 本は${BUCKET_LABEL[data.bucket]}。`;
  const notes =
    data.notes.length === 0
      ? null
      : h('Notice', {
          tone: 'info',
          title: '読むときの注意',
          children: h(
            'ul',
            null,
            data.notes.map((note) => h('li', null, note)),
          ),
        });
  const body = h(
    'UiProvider',
    { locale: 'ja-JP', theme: 'system' },
    h('div', { id: 'tip' }),
    h(
      'main',
      null,
      h(
        'Stack',
        { gap: 'xl' },
        h(
          'Stack',
          { gap: 's' },
          h('Heading', { level: 1 }, `${data.repo} の開発レポート`),
          h('Muted', null, lead),
        ),
        output(parts),
        delivery(parts),
        rework(parts),
        agentic(parts),
        size(parts),
        people(parts),
        outcome(parts),
        notes,
        h('Muted', null, '数え方は、リポジトリの scripts/devReport/README.md。'),
      ),
    ),
  );

  const css = await Bun.file(STYLES).text();
  const about = `${data.repo} の開発レポート。マージした PR、デリバリーの 4 指標、CI が落ちた割合、PR の重さを、数字とグラフと表で見る。`;
  const html = await body.toString();
  return `<!DOCTYPE html>
<html lang="ja" data-najimu-theme="system"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(data.repo)} の開発レポート</title>
<meta name="description" content="${escape(about)}">
<link rel="stylesheet" href="${FONTS}">
<style>${css}</style><style>${PAGE_CSS}</style></head>
<body>${html}<script>${TIP_JS}</script></body></html>
`;
}
