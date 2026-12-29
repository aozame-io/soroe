/** デモの画面いっぱいに出す数字の札。軽さと速さを Storybook と比べ、話に合わせて 1 行ずつ見せる。 */
import type { Page } from '@playwright/test';

import type { Locale } from '../screenshots/ui';
import { BAND } from './overlay';

/** 比べる数の単位。時間はミリ秒で書く */
type Unit = 'ms' | 'MB';

/** 札の 1 行。2 本の棒で比べる */
type CardRow = { label: Record<Locale, string>; unit: Unit; soroe: number; other: number };
export type Card = {
  /** 比べる相手の名前 */
  other: string;
  rows: CardRow[];
  /** どこで測った数字か */
  note: Record<Locale, string>;
};

const STYLE = `
  #demo-card {
    position: fixed; inset: 0 0 ${String(BAND)}px; z-index: 2147483644; box-sizing: border-box; padding: 40px 140px;
    display: grid; align-content: center; gap: 36px; background: #fff; color: #17171c; pointer-events: none;
    font: 600 26px/1.3 system-ui, "Hiragino Sans", "Noto Sans CJK JP", sans-serif;
  }
  #demo-card section { display: grid; gap: 8px; transition: opacity .3s; }
  #demo-card section[data-waiting] { opacity: 0; }
  #demo-card .bar { display: grid; grid-template-columns: 150px 1fr; align-items: center; font-size: 22px; }
  #demo-card .bar span { display: flex; align-items: center; gap: 14px; white-space: nowrap; }
  #demo-card .bar i { height: 30px; min-width: 4px; border-radius: 6px; background: #b9bdc9; transition: width .7s ease-out; }
  #demo-card .bar:nth-child(2) { color: #4a4ac4; }
  #demo-card .bar:nth-child(2) i { background: #5b5bd6; }
  #demo-card section[data-waiting] i { width: 0 !important; }
  /* 数字を読む間は、マウスの矢印を隠す（scripts/screenshots/hand.ts）。札と一緒に、このスタイルも消える */
  #soroe-pointer { display: none; }
  #demo-card small { color: #5c6270; font-size: 18px; font-weight: 400; }
`;

/** 秒で書く。桁は、比べる 2 つの短いほうに合わせる */
const time = (ms: number, shortest: number, locale: Locale): string => {
  const digits = shortest < 10 ? 3 : 2;
  const text = (ms / 1000).toFixed(ms >= 1000 ? 1 : digits);
  return `${text} ${{ en: 's', ja: '秒', zh: '秒' }[locale]}`;
};

/** 比べる数を、単位を付けて書く */
const amount = (value: number, { unit, soroe, other }: CardRow, locale: Locale): string =>
  unit === 'MB' ? `${String(value)} MB` : time(value, Math.min(soroe, other), locale);

/** 札を出す。行はまだ見せない（`revealRow`） */
export async function showCard(page: Page, card: Card, locale: Locale): Promise<void> {
  const rows = card.rows.map((row) => ({
    label: row.label[locale],
    bars: [
      { name: 'Soroe', value: row.soroe },
      { name: card.other, value: row.other },
    ].map(({ name, value }) => ({
      name,
      text: amount(value, row, locale),
      width: `${String((value / Math.max(row.soroe, row.other)) * 85)}%`,
    })),
  }));
  await page.evaluate(
    ({ style, lines, note }) => {
      document.querySelector('#demo-card')?.remove();
      // oxlint-disable-next-line unicorn/consistent-function-scoping -- ブラウザーの中で動くので、外の関数は使えない
      const add = (parent: Element, tag: string, text = '', name = ''): HTMLElement => {
        const element = document.createElement(tag);
        element.textContent = text;
        element.className = name;
        parent.append(element);
        return element;
      };
      const root = add(document.body, 'div');
      root.id = 'demo-card';
      add(root, 'style', style);
      lines.forEach(({ label, bars }) => {
        const section = add(root, 'section');
        section.dataset['waiting'] = '';
        add(section, 'div', label);
        bars.forEach(({ name, text, width }) => {
          const bar = add(section, 'div', name, 'bar');
          const value = add(bar, 'span');
          add(value, 'i').style.width = width;
          value.append(text);
        });
      });
      add(root, 'small', note);
    },
    { style: STYLE, lines: rows, note: card.note[locale] },
  );
}

/** 札の次の行を見せる */
export async function revealRow(page: Page): Promise<void> {
  await page
    .locator('#demo-card section[data-waiting]')
    .first()
    .evaluate((row) => {
      delete (row instanceof HTMLElement ? row : undefined)?.dataset['waiting'];
    });
}
