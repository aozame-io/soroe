/** 集めたものから、レポートに書く数字を出す。 */
import type { Collected, Run } from './collect';
import { PRODUCT, TESTS } from './config';
import { firstPass, type Pr } from './pulls';
import { median, percent, quantile, round1, sum, type Weight } from './rules';
import { HOUR, minutes, WINDOW_MS } from './time';

type Span = readonly [from: number, to: number];
/** 直近の幅、その前の同じ幅、全期間 */
export type Compared = { last: number | null; prev: number | null; all: number | null };

const inside = (at: number | null, [from, to]: Span): boolean =>
  at !== null && at > from && at <= to;
const decided = (runs: readonly Run[]): Run[] =>
  runs.filter((run) => run.conclusion === 'success' || run.conclusion === 'failure');
const failures = (runs: readonly Run[]): number =>
  runs.filter((run) => run.conclusion === 'failure').length;
const failPercent = (runs: readonly Run[]): number | null =>
  percent(failures(runs), decided(runs).length);
const round = (value: number | null): number | null => (value === null ? null : Math.round(value));
const lines = (pr: Pr): number => pr.netAdditions + pr.netDeletions;
/** null を除いて、数だけにする */
const numbers = (values: readonly (number | null)[]): number[] =>
  values.filter((value) => value !== null);
const wait = (pr: Pr): number | null =>
  pr.merged === null ? null : minutes(pr.created, pr.merged);
const passPercent = (prs: readonly Pr[]): number | null => {
  const judged = numbers(prs.map((pr) => (firstPass(pr) === null ? null : Number(firstPass(pr)))));
  return percent(sum(judged), judged.length);
};

/** DORA の 2024 年の群（エリート・高・中・低）の境目。越えなかった最初の段の名前 */
function level(value: number | null, steps: readonly (readonly [number, string])[]): string | null {
  if (value === null) return null;
  return steps.find(([limit]) => value <= limit)?.[1] ?? '低相当';
}

/** 最初のコミットから、マージの後で最初に出たリリースまでの分 */
const lead = (pr: Pr): number | null =>
  pr.release === null || pr.firstCommit === null ? null : minutes(pr.firstCommit, pr.release);

function delivery(data: Collected, merged: readonly Pr[], days: number) {
  const now = data.asOf;
  const width = WINDOW_MS[data.bucket];
  const spans: Record<'last' | 'prev' | 'all', Span> = {
    last: [now - width, now],
    prev: [now - 2 * width, now - width],
    all: [0, now],
  };
  const compare = (of: (span: Span) => number | null): Compared => ({
    last: of(spans.last),
    prev: of(spans.prev),
    all: of(spans.all),
  });
  const mergedIn = (span: Span): Pr[] => merged.filter((pr) => inside(pr.merged, span));
  const deploys = compare((span) => data.releases.filter((at) => inside(at, span)).length);
  const leadHours = compare((span) => {
    const value = median(numbers(mergedIn(span).map(lead)));
    return value === null ? null : round1(value / 60);
  });
  const failPct = compare((span) => failPercent(data.mainCi.filter((r) => inside(r.start, span))));
  const recoverMin = compare((span) => {
    const reds = data.red.filter((red) => inside(red.from, span));
    return round1(median(numbers(reds.map((red) => red.minutes))));
  });
  const perDay = data.releases.length / days;
  let frequency = '低相当';
  if (perDay >= 1) frequency = 'エリート相当';
  else if (perDay >= 1 / 7) frequency = '高相当';
  else if (perDay >= 1 / 30) frequency = '中相当';
  return {
    deploys,
    leadHours,
    failPct,
    recoverMin,
    levels: {
      deploys: data.releases.length > 0 ? frequency : null,
      leadHours: level(leadHours.all, [
        [24, 'エリート相当'],
        [168, '高相当'],
        [720, '中相当'],
      ]),
      failPct: level(failPct.all, [
        [5, 'エリート相当'],
        [20, '中〜高相当'],
      ]),
      recoverMin: level(recoverMin.all, [
        [60, 'エリート相当'],
        [1440, '中〜高相当'],
        [10_080, '中相当'],
      ]),
    },
    /** 直近とその前の、PR の通り方 */
    flow: {
      firstPassPct: compare((span) => passPercent(mergedIn(span))),
      lines: compare((span) => round(median(mergedIn(span).map(lines)))),
      waitMin: compare((span) => round1(median(numbers(mergedIn(span).map(wait))))),
    },
  };
}

function byWeight(merged: readonly Pr[]) {
  return (['小', '中', '大'] satisfies Weight[]).map((weight) => {
    const rows = merged.filter((pr) => pr.weight === weight);
    const judged = rows.filter((pr) => pr.brokeMain !== null);
    return {
      weight,
      prs: rows.length,
      features: rows.filter((pr) => pr.kind === '機能').length,
      fixes: rows.filter((pr) => pr.kind === '直し').length,
      others: rows.filter((pr) => pr.kind === 'その他').length,
      linesMedian: round(median(rows.map(lines))),
      brokePct: percent(judged.filter((pr) => pr.brokeMain === true).length, judged.length),
    };
  });
}

function byViewpoint(prs: readonly Pr[]) {
  const closed = prs.filter((pr) => pr.state !== 'open');
  return [...new Set(closed.map((pr) => pr.viewpoint))]
    .map((viewpoint) => {
      const rows = closed.filter((pr) => pr.viewpoint === viewpoint);
      const merged = rows.filter((pr) => pr.state === 'merged');
      return {
        viewpoint,
        closed: rows.length,
        merged: merged.length,
        items: sum(merged.map((pr) => pr.items)),
        mergedPct: percent(merged.length, rows.length),
        firstPassPct: passPercent(merged),
      };
    })
    .toSorted((a, b) => b.items - a.items);
}

export function summarize(data: Collected) {
  const { prs } = data;
  const merged = prs.filter((pr) => pr.state === 'merged');
  const closed = prs.filter((pr) => pr.state !== 'open');
  const first = prs.length > 0 ? Math.min(...prs.map((pr) => pr.created)) : data.asOf;
  const last = Math.max(first, ...numbers(merged.map((pr) => pr.merged)));
  const spanHours = Math.max((last - first) / HOUR, 1);
  const fixes = merged.filter((pr) => pr.kind === '直し').length;
  const red = numbers(data.red.map((span) => span.minutes));
  const work = merged.filter((pr) => pr.kind !== 'その他');
  const judged = merged.filter((pr) => pr.ciFails !== null);
  const human = merged.filter((pr) => pr.byHuman);
  const agent = merged.filter((pr) => !pr.byHuman);
  const models = [...new Set(data.models)]
    .map((model) => ({ model, commits: data.models.filter((name) => name === model).length }))
    .toSorted((a, b) => b.commits - a.commits);
  const linesOf = (name: string): number =>
    data.size.find((row) => row.category === name)?.lines ?? 0;
  const stage = (name: string, of: (pr: Pr) => number | null) => {
    const values = numbers(merged.map(of));
    return {
      stage: name,
      medianMin: round1(median(values)),
      p75Min: round1(quantile(values, 0.75)),
      prs: values.length,
    };
  };
  return {
    spanHours: Math.round(spanHours),
    output: {
      merged: merged.length,
      open: prs.filter((pr) => pr.state === 'open').length,
      features: merged.filter((pr) => pr.kind === '機能').length,
      fixes,
      fixPct: percent(fixes, merged.length),
      perDay: round1(merged.length / (spanHours / 24)),
      commits: data.models.length,
      filesMedian: round(median(merged.map((pr) => pr.netFiles))),
      linesMedian: round(median(merged.map(lines))),
      releases: data.releases.length,
    },
    delivery: delivery(data, merged, spanHours / 24),
    stages: [
      stage('コミットからPRまで', (pr) =>
        pr.firstCommit === null ? null : minutes(pr.firstCommit, pr.created),
      ),
      stage('マージ待ち', wait),
      stage('公開待ち', (pr) =>
        pr.merged === null || pr.release === null ? null : minutes(pr.merged, pr.release),
      ),
    ],
    quality: {
      mainRuns: decided(data.mainCi).length,
      mainFails: failures(data.mainCi),
      mainFailPct: failPercent(data.mainCi),
      redCount: data.red.length,
      redMedianMin: round1(median(red)),
      redMaxMin: red.length > 0 ? Math.max(...red) : null,
      prRuns: decided(data.prCi).length,
      prFails: failures(data.prCi),
      prFailPct: failPercent(data.prCi),
    },
    /** AI が作った PR の通り方 */
    agentic: {
      closed: closed.length,
      mergedPct: percent(merged.length, closed.length),
      judged: judged.length,
      firstPassPct: passPercent(merged),
      ciFailsPerPr:
        judged.length > 0
          ? Math.round((sum(numbers(judged.map((pr) => pr.ciFails))) / judged.length) * 100) / 100
          : null,
      aiPct: percent(merged.filter((pr) => pr.ai).length, merged.length),
      withTestsPct: percent(work.filter((pr) => pr.tests).length, work.length),
      workPrs: work.length,
    },
    weights: byWeight(merged),
    viewpoints: byViewpoint(prs),
    merging: {
      humanPrs: human.length,
      humanMedianMin: round1(median(numbers(human.map(wait)))),
      agentPrs: agent.length,
      agentMedianMin: round1(median(numbers(agent.map(wait)))),
    },
    models,
    namedPct: percent(data.models.filter((name) => name !== '記載なし').length, data.models.length),
    size:
      data.size.length > 0
        ? {
            lines: sum(data.size.map((row) => row.lines)),
            files: sum(data.size.map((row) => row.files)),
            testsPerProduct:
              linesOf(PRODUCT) > 0 ? round1(linesOf(TESTS) / linesOf(PRODUCT)) : null,
          }
        : null,
  };
}

export type Summary = ReturnType<typeof summarize>;
