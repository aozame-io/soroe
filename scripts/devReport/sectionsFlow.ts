/** レポートの前半の節: アウトプット、デリバリーの 4 指標、やり直し、AI が作った PR の通り方。 */
import type { Child } from 'hono/jsx';

import { bars, type Point } from './charts';
import type { Collected } from './collect';
import { TZ } from './config';
import { type Kit, show } from './kit';
import type { Compared } from './summary';
import { BUCKET_LABEL, BUCKET_MS, floor, short } from './time';

/** 区切りごとに数える。何も無かった区切りも 0 で並べる */
function perBucket(times: readonly number[], data: Collected): Point[] {
  if (times.length === 0) return [];
  const starts = times.map((at) => floor(at, data.bucket, TZ));
  const first = Math.min(...starts);
  const step = BUCKET_MS[data.bucket];
  const length = Math.floor((Math.max(...starts) - first) / step) + 1;
  return Array.from({ length }, (_, i) => first + i * step).map((at) => ({
    label: short(at, data.bucket, TZ),
    value: starts.filter((start) => start === at).length,
  }));
}

export function output({ data, s, stat, grid, chart, section }: Kit): Child {
  const o = s.output;
  const per = BUCKET_LABEL[data.bucket];
  const merged = data.prs.flatMap((pr) => (pr.merged === null ? [] : [pr.merged]));
  return section(
    'アウトプット',
    '',
    grid(
      stat(
        'マージした PR',
        show(o.merged, '本'),
        `機能 ${show(o.features)}、直し ${show(o.fixes)}。1 日あたり ${show(o.perDay)} 本`,
      ),
      stat('リリース', show(o.releases, '回'), `${data.branch} のコミットは ${show(o.commits)} 個`),
      stat('PR 1 本のファイル数', show(o.filesMedian), '中央値。生成物と取り込みは数えない'),
      stat('PR 1 本の行数', show(o.linesMedian, '行'), '足した行と消した行の合計の中央値'),
    ),
    chart(`${per}ごとの、マージした PR の本数`, bars(perBucket(merged, data), '本')),
  );
}

export function delivery({ data, s, span, stat, grid, table, section, versus }: Kit): Child {
  const d = s.delivery;
  const key = (label: string, value: Compared, unit: string, note: string, lv: string | null) =>
    stat(
      label,
      show(value.last, unit),
      lv === null ? note : `${note}。全期間の数字は、DORA の群の目安で${lv}`,
      versus(value, unit, label === 'デプロイの頻度'),
    );
  return section(
    'デリバリーの 4 指標',
    `直近${span}の数字と、その前の${span}。`,
    grid(
      key('デプロイの頻度', d.deploys, '回', 'リリースを出した回数', d.levels.deploys),
      key(
        '変更のリードタイム',
        d.leadHours,
        '時間',
        '最初のコミットから、次のリリースまで（中央値）',
        d.levels.leadHours,
      ),
      key(
        '変更の失敗率',
        d.failPct,
        '%',
        `${data.branch} の CI が落ちた割合で代わりにしている`,
        d.levels.failPct,
      ),
      key(
        '復旧までの時間',
        d.recoverMin,
        '分',
        `${data.branch} が赤くなってから、緑に戻るまで（中央値）`,
        d.levels.recoverMin,
      ),
    ),
    table(
      '段階ごとの時間',
      ['段階', '中央値（分）', '75%点（分）', 'PR'],
      s.stages.map((x) => [x.stage, show(x.medianMin), show(x.p75Min), show(x.prs)]),
    ),
  );
}

export function rework({ data, s, stat, grid, chart, section }: Kit): Child {
  const { output: o, quality: q } = s;
  const per = BUCKET_LABEL[data.bucket];
  const failed = data.mainCi.filter((run) => run.conclusion === 'failure').map((run) => run.start);
  return section(
    'やり直し',
    '',
    grid(
      stat('直しの PR', show(o.fixPct, '%'), `${show(o.fixes)} / ${show(o.merged)} 本`),
      stat(
        `${data.branch} の CI が落ちた割合`,
        show(q.mainFailPct, '%'),
        `${show(q.mainFails)} / ${show(q.mainRuns)} 回`,
      ),
      stat(
        '赤かった区間',
        show(q.redCount, '回'),
        `中央値 ${show(q.redMedianMin, '分')}、最長 ${show(q.redMaxMin, '分')}`,
      ),
      stat(
        'PR の CI が落ちた割合',
        show(q.prFailPct, '%'),
        `${show(q.prFails)} / ${show(q.prRuns)} 回`,
      ),
    ),
    chart(`${per}ごとの、${data.branch} の CI が落ちた回数`, bars(perBucket(failed, data), '回')),
  );
}

export function agentic({ data, s, span, stat, grid, table, section, versus }: Kit): Child {
  const { agentic: g, delivery: d } = s;
  return section(
    'AI が作った PR の通り方',
    '量ではなく、受け入れられた仕事で見る数字。',
    grid(
      stat(
        '一発で通った PR',
        show(g.firstPassPct, '%'),
        `CI が一度も落ちず、入れた後も ${data.branch} を落とさなかった PR。${show(g.judged)} 本のうち`,
        versus(d.flow.firstPassPct, '%', true),
      ),
      stat('マージされた割合', show(g.mergedPct, '%'), `閉じた ${show(g.closed)} 本のうち`),
      stat(
        'テストも一緒に変えた PR',
        show(g.withTestsPct, '%'),
        `機能と直しの ${show(g.workPrs)} 本のうち`,
      ),
      stat(
        'AI が関わった PR',
        show(g.aiPct, '%'),
        'コミットに AI の名前があるか、ボットが出した PR。使われ方で、良し悪しではない',
      ),
    ),
    grid(
      stat(
        `PR の行数（直近${span}）`,
        show(d.flow.lines.last, '行'),
        '中央値。PR が大きくなると、見る側が詰まる',
        versus(d.flow.lines, '行', false),
      ),
      stat(
        `マージ待ち（直近${span}）`,
        show(d.flow.waitMin.last, '分'),
        '開いてからマージまでの中央値',
        versus(d.flow.waitMin, '分', false),
      ),
      stat(
        'PR 1 本あたりの CI 落ち',
        show(g.ciFailsPerPr, '回'),
        '入るまでに差し戻された回数の目安',
      ),
    ),
    table(
      '観点ごとの通り方',
      ['観点', '閉じた PR', 'マージされた割合', '一発で通った割合'],
      s.viewpoints.map((x) => [
        x.viewpoint,
        show(x.closed),
        show(x.mergedPct, '%'),
        show(x.firstPassPct, '%'),
      ]),
    ),
  );
}
