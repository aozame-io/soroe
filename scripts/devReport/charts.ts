/** レポートのグラフ。Soroe UI にグラフは無いので SVG で描き、色と文字は --soroe-* の変数から取る。 */

export type Point = { label: string; value: number };

const W = 720;
const H = 180;
const BOTTOM = 22;
const TOP = 8;

const show = (value: number): string => Math.round(value).toLocaleString('ja-JP');
export const escape = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function axis(min: number, max: number, left: number, y: (value: number) => number): string {
  return [min, (min + max) / 2, max]
    .map((value) => {
      const at = String(y(value));
      const text = `<text x="${String(left - 6)}" y="${String(y(value) + 4)}" text-anchor="end">${show(value)}</text>`;
      return `<line x1="${String(left)}" x2="${String(W)}" y1="${at}" y2="${at}" class="grid"/>${text}`;
    })
    .join('');
}

/** 横軸の名前。6 つくらいに間引き、右端のものは右に寄せる */
function tick(point: Point, index: number, count: number, x: number): string {
  if (index % Math.ceil(count / 6) !== 0) return '';
  const anchor = x > W - 70 ? ' text-anchor="end"' : '';
  return `<text x="${String(x)}" y="${String(H - 6)}"${anchor}>${escape(point.label)}</text>`;
}

const tip = (point: Point, unit: string): string =>
  `data-tip="${escape(point.label)}: ${show(point.value)}${unit}"`;

/** 棒グラフ。数字が無ければ空の文字列 */
export function bars(points: readonly Point[], unit: string): string {
  if (points.length === 0) return '';
  const left = 36;
  const max = Math.max(1, ...points.map((point) => point.value));
  const step = (W - left) / points.length;
  const y = (value: number): number => TOP + (H - TOP - BOTTOM) * (1 - value / max);
  const marks = points.map((point, index) => {
    const height = H - BOTTOM - y(point.value);
    const width = Math.max(1, step - 2);
    const r = Math.min(4, width / 2, height);
    const x = left + index * step + 1;
    const base = String(H - BOTTOM);
    const bar =
      height > 0
        ? `<path d="M${String(x)},${base}V${String(y(point.value) + r)}q0,${String(-r)} ${String(r)},${String(-r)}h${String(width - 2 * r)}q${String(r)},0 ${String(r)},${String(r)}V${base}z" class="bar"/>`
        : '';
    const hit = `<rect x="${String(left + index * step)}" y="${String(TOP)}" width="${String(step)}" height="${String(H - TOP - BOTTOM)}" class="hit"/>`;
    return `<g ${tip(point, unit)}>${bar}${hit}</g>${tick(point, index, points.length, x)}`;
  });
  return `<svg viewBox="0 0 ${String(W)} ${String(H)}" role="img" aria-label="棒グラフ">${axis(0, max, left, y)}${marks.join('')}</svg>`;
}

/** 折れ線グラフ。点が 2 つ無ければ空の文字列 */
export function line(points: readonly Point[], unit: string): string {
  if (points.length < 2) return '';
  const left = 56;
  const min = Math.min(0, ...points.map((point) => point.value));
  const max = Math.max(1, ...points.map((point) => point.value));
  const step = (W - left - 8) / (points.length - 1);
  const x = (index: number): number => left + step * index;
  const y = (value: number): number => TOP + (H - TOP - BOTTOM) * (1 - (value - min) / (max - min));
  const marks = points.map((point, index) => {
    const hit = `<rect x="${String(x(index) - step / 2)}" y="${String(TOP)}" width="${String(step)}" height="${String(H - TOP - BOTTOM)}" class="hit"/>`;
    const dot = `<circle cx="${String(x(index))}" cy="${String(y(point.value))}" r="4" class="dot"/>`;
    return `<g ${tip(point, unit)}>${hit}${dot}</g>${tick(point, index, points.length, x(index))}`;
  });
  const path = points.map((point, index) => `${String(x(index))},${String(y(point.value))}`);
  return `<svg viewBox="0 0 ${String(W)} ${String(H)}" role="img" aria-label="折れ線グラフ">${axis(min, max, left, y)}<polyline points="${path.join(' ')}" class="line"/>${marks.join('')}</svg>`;
}

/** 横の棒。名前・棒・数字の 3 列 */
export function rows(points: readonly Point[], unit: string): string {
  if (points.length === 0) return '';
  const max = Math.max(1, ...points.map((point) => point.value));
  const cells = points.map(
    (point) =>
      `<div>${escape(point.label)}</div><div><i style="width:${String((point.value / max) * 100)}%"></i></div><div>${show(point.value)}${unit}</div>`,
  );
  return `<div class="hbars">${cells.join('')}</div>`;
}
