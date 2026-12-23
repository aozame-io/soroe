/** レポートの後半の節: 規模と重さ、人と AI、アウトカム。 */
import type { Child } from 'hono/jsx';

import { line, rows } from './charts';
import { TZ } from './config';
import { type Kit, show } from './kit';
import { short } from './time';

export function size({ h, data, s, table, chart, section }: Kit): Child {
  return section(
    '規模と重さ',
    '重さは、数える行（生成物・取り込み・訳を除く）とファイル数で決める。',
    table(
      'PR の重さ',
      ['重さ', 'PR', '機能', '直し', 'その他', '行数の中央値', 'CI を落とした割合'],
      s.weights.map((x) => [
        x.weight,
        show(x.prs),
        show(x.features),
        show(x.fixes),
        show(x.others),
        show(x.linesMedian),
        show(x.brokePct, '%'),
      ]),
    ),
    chart(
      '観点ごとの改善項目（PR 本文の箇条書きの数）',
      rows(
        s.viewpoints.map((x) => ({
          label: `${x.viewpoint}（PR ${show(x.merged)}）`,
          value: x.items,
        })),
        '個',
      ),
    ),
    chart(
      'PR で増えた行の積み上げ（生成物・取り込み・訳を除く）',
      line(
        data.growth.map((x) => ({ label: short(x.at, data.bucket, TZ), value: x.lines })),
        '行',
      ),
    ),
    s.size === null
      ? null
      : h(
          'Muted',
          null,
          `今の ${data.branch} は ${show(s.size.lines)} 行、${show(s.size.files)} ファイル。製品コード 1 行あたりのテストは ${show(s.size.testsPerProduct)} 行。`,
        ),
    s.size === null
      ? null
      : table(
          'リポジトリの大きさ',
          ['種類', 'ファイル', '行'],
          data.size.map((x) => [x.category, show(x.files), show(x.lines)]),
        ),
  );
}

export function people({ data, s, stat, grid, table, section }: Kit): Child {
  const { output: o, merging: m } = s;
  return section(
    '人と AI',
    '',
    grid(
      stat(
        '人がマージした PR',
        show(m.humanPrs, '本'),
        `開いてからマージまで ${show(m.humanMedianMin, '分')}（中央値）`,
      ),
      stat(
        'Claude がマージした PR',
        show(m.agentPrs, '本'),
        `開いてからマージまで ${show(m.agentMedianMin, '分')}（中央値）`,
      ),
      stat(
        'AI の名前があるコミット',
        show(s.namedPct, '%'),
        `${data.branch} の ${show(o.commits)} 個のうち`,
      ),
    ),
    table(
      'コミットに書いてある名前',
      ['コミットに書いてある名前', 'コミット'],
      s.models.map((x) => [x.model, show(x.commits)]),
    ),
  );
}

export function outcome({ data, stat, grid, section }: Kit): Child {
  return section(
    'アウトカム',
    '',
    grid(...data.outcome.map((x) => stat(x.label, show(x.value), ''))),
  );
}
