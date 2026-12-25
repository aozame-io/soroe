/**
 * ガイドに載せる短い動画。動かして初めて伝わる機能（値を変えると描き直る、スライダーで見比べる、など）だけを撮る。
 *
 * Chrome が画面の変わるたびに送ってくるこま（screencast）をためて、ffmpeg でどのブラウザーでも再生できる MP4（H.264）に
 * する。Playwright の録画（recordVideo）は、Playwright が自分で落とす ffmpeg が要るうえ、読み込み中から撮れてしまう。
 * 機能の画面と同じく、ガイドの 3 つの言語の画面で撮る（英語は docs/images/、ほかは docs/images/<言語>/）。
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

import type { Browser, Locator, Page } from '@playwright/test';

import { SHOWCASE_EXAMPLE } from './feature';
import { createUi, LOCALES, waitForPreview, type Locale, type Ui } from './ui';

/** 動画の中での、人の手らしい動き */
type Hand = {
  /** マウスを滑らせる */
  moveTo: (target: Locator | { x: number; y: number }) => Promise<void>;
  /** 滑らせてから押す */
  click: (target: Locator) => Promise<void>;
  /** 1 文字ずつ打つ */
  type: (text: string) => Promise<void>;
  /** 見せるために止まる（ミリ秒） */
  pause: (ms: number) => Promise<void>;
  /** 押したまま、点を順にたどる */
  drag: (points: { x: number; y: number }[]) => Promise<void>;
};

export type Video = {
  /** docs/images/<name>.mp4（訳のページ用は docs/images/ja/ と docs/images/zh/ の同じ名前） */
  name: string;
  /** カタログの URL の `?` より後ろ */
  query: string;
  /** 撮るカタログ。省くとショーケース */
  example?: string;
  act: (ui: Ui, hand: Hand) => Promise<void>;
};

const SIZE = { width: 1280, height: 720 };
const FRAME = 16;

/**
 * ヘッドレスの録画にはマウスの矢印が写らないので、矢印を描く。プレビューの iframe の中の動きも、外の画面の
 * 座標に直して伝える（同じオリジンなので届く）。
 */
function drawPointer(): void {
  /** iframe の中から外の画面へ、矢印の位置を伝えるイベント */
  const MOVED = 'soroe-pointer';
  if (globalThis.self === globalThis.top) {
    const arrow = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 2l12 7-5 1.4 3.2 5.6-2 1.2-3.2-5.6L4 15z" fill="#111" stroke="#fff" stroke-width="1.2"/></svg>`,
    );
    const pointer = document.createElement('div');
    pointer.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;width:20px;height:20px;margin:-3px 0 0 -3px;pointer-events:none;background:no-repeat url("data:image/svg+xml,${arrow}")`;
    globalThis.addEventListener(MOVED, (event) => {
      if (!(event instanceof MouseEvent)) return;
      pointer.style.transform = `translate(${String(event.clientX)}px, ${String(event.clientY)}px)`;
    });
    document.addEventListener('DOMContentLoaded', () => {
      document.body.append(pointer);
    });
  }
  globalThis.addEventListener(
    'mousemove',
    (event) => {
      if (!(event instanceof MouseEvent)) return;
      const frame = globalThis.frameElement?.getBoundingClientRect();
      globalThis.top?.dispatchEvent(
        new MouseEvent(MOVED, {
          clientX: event.clientX + (frame?.x ?? 0),
          clientY: event.clientY + (frame?.y ?? 0),
        }),
      );
    },
    true,
  );
}

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  await target.waitFor();
  const box = await target.boundingBox();
  if (box === null) throw new Error('要素が画面に無い');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function createHand(page: Page): Hand {
  let at = { x: SIZE.width / 2, y: SIZE.height / 2 };
  /** `pace` は 1 こまに進む長さ（ピクセル）。引きずるときは、目で追えるように小さくする */
  const glide = async (to: { x: number; y: number }, pace = 14): Promise<void> => {
    const steps = Math.max(8, Math.round(Math.hypot(to.x - at.x, to.y - at.y) / pace));
    /* oxlint-disable no-await-in-loop -- 1 こまずつ動かす */
    // oxlint-disable-next-line no-restricted-syntax -- 1 こまずつ動かす
    for (let step = 1; step <= steps; step += 1) {
      // 出だしと止まり際をゆっくりにする
      const eased = (1 - Math.cos((step / steps) * Math.PI)) / 2;
      await page.mouse.move(at.x + (to.x - at.x) * eased, at.y + (to.y - at.y) * eased);
      await page.waitForTimeout(FRAME);
    }
    /* oxlint-enable no-await-in-loop */
    at = to;
  };
  const moveTo: Hand['moveTo'] = async (target) => {
    await glide('x' in target ? target : await centerOf(target));
  };
  return {
    moveTo,
    async click(target) {
      await moveTo(target);
      await page.waitForTimeout(150);
      await page.mouse.down();
      await page.waitForTimeout(60);
      await page.mouse.up();
      await page.waitForTimeout(350);
    },
    async type(text) {
      await page.keyboard.type(text, { delay: 70 });
    },
    async pause(ms) {
      await page.waitForTimeout(ms);
    },
    async drag(points) {
      const [first, ...rest] = points;
      if (first === undefined) return;
      await glide(first);
      await page.mouse.down();
      // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 線の上の点を順にたどる
      for (const point of rest) await glide(point, rest.length > 4 ? 14 : 5);
      await page.mouse.up();
    },
  };
}

const story = (id: string, more = ''): string => `path=/story/${id}${more}`;

/** コントロールに打ち込むラベル。画面の言葉と同じ言語で書く */
const LABEL = { en: 'Buy two bags', ja: '2 袋まとめて買う', zh: '一次买两袋' } as const;

export const VIDEOS: Video[] = [
  {
    name: 'controls',
    query: story('components-button--primary'),
    async act({ page, panelBody, locale }, hand) {
      const label = panelBody.getByRole('textbox').first();
      await hand.click(label);
      await page.keyboard.press('ControlOrMeta+A');
      await hand.type(LABEL[locale]);
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'danger' }));
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'ghost' }));
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'primary' }));
      await hand.pause(900);
    },
  },
  {
    name: 'compare',
    query: story('components-promobanner--playground', '&compare=slider&panel=false'),
    async act({ page, t }, hand) {
      const handle = page.getByRole('slider').first();
      const box = await handle.boundingBox();
      if (box === null) throw new Error('スライダーが無い');
      const y = box.y + box.height / 2;
      const x = box.x + box.width / 2;
      await hand.drag([
        { x, y },
        { x: x - 190, y },
        { x: x + 190, y },
        { x, y },
      ]);
      await hand.pause(400);
      await hand.click(page.getByText(t('Side by side'), { exact: true }));
      await hand.pause(1200);
      await hand.click(page.getByText(t('Difference'), { exact: true }));
      await hand.pause(1500);
    },
  },
  {
    name: 'viewport',
    query: story('pages-storefront--default', '&panel=false'),
    async act({ page, tool, button }, hand) {
      await hand.click(tool('Viewport'));
      await hand.click(page.locator('[role="option"][data-value="phone"]'));
      await hand.pause(900);
      await hand.click(button('Device frame'));
      await hand.pause(900);
      await hand.click(button('Rotate viewport'));
      await hand.pause(1400);
    },
  },
  {
    name: 'search',
    query: story('pages-dashboard--default'),
    async act({ page, preview, t }, hand) {
      await hand.click(page.getByPlaceholder(t('Find components')));
      await hand.type('roast');
      const result = page.locator('aside section[aria-labelledby="soroe-text-results"] a').last();
      await hand.pause(700);
      await hand.click(result);
      await preview.locator('#docs-root:not([hidden])').waitFor();
      await hand.pause(1800);
    },
  },
  {
    name: 'draw',
    query: story('components-statcard--down', '&panel=false'),
    async act({ preview, tool, button, pointIn }, hand) {
      await hand.click(tool('Draw'));
      const { x, y } = await pointIn(preview.locator('.stat__value').first());
      const circle = Array.from({ length: 25 }, (_, step) => {
        const angle = (step / 24) * Math.PI * 2.1 - Math.PI;
        return { x: x + Math.cos(angle) * 92, y: y + Math.sin(angle) * 34 };
      });
      await hand.drag(circle);
      await hand.pause(300);
      await hand.click(button('Arrow'));
      await hand.drag([
        { x: x + 260, y: y - 120 },
        { x: x + 110, y: y - 30 },
      ]);
      await hand.pause(1400);
    },
  },
  {
    name: 'interactions',
    query: story('pages-checkout--from-cart-to-order'),
    async act({ openPanel, button }, hand) {
      await openPanel('interactions');
      await hand.pause(600);
      await hand.click(button('Rerun'));
      await hand.pause(3500);
    },
  },
];

/** `video` を撮って、docs/images/<name>.mp4 に書く。返すのは書いたファイル（リポジトリからのパス）。 */
export async function record(
  browser: Browser,
  base: string,
  video: Video,
  root: string,
  locale: Locale,
): Promise<string> {
  const work = await mkdtemp(join(tmpdir(), 'soroe-video-'));
  const context = await browser.newContext({ viewport: SIZE, locale: LOCALES[locale].browser });
  try {
    await context.addInitScript(drawPointer);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const ui = createUi(page, locale);
    await page.goto(`${base}/${basename(video.example ?? SHOWCASE_EXAMPLE)}/?${video.query}`);
    await waitForPreview(ui);
    await ui.settle();
    await page.mouse.move(SIZE.width / 2, SIZE.height / 2);

    /** こまの JPEG と、撮られた時刻（秒） */
    const frames: { data: string; at: number }[] = [];
    const session = await context.newCDPSession(page);
    session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      frames.push({ data, at: metadata.timestamp ?? 0 });
      void session.send('Page.screencastFrameAck', { sessionId });
    });
    await session.send('Page.startScreencast', { format: 'jpeg', quality: 92 });
    await page.waitForTimeout(500);
    await video.act(ui, createHand(page));
    await session.send('Page.stopScreencast');
    /** 最後のこまを見せておく長さ（秒）。止まっている間は、こまが来ない */
    const HOLD = 1.2;

    // こまは画面が変わったときだけ来るので、次のこままでの長さを付けて並べる
    const list: string[] = [];
    await Promise.all(
      frames.map(async ({ data }, index) => {
        await Bun.write(join(work, `${String(index)}.jpg`), Buffer.from(data, 'base64'));
      }),
    );
    frames.forEach(({ at }, index) => {
      const next = frames[index + 1]?.at ?? at + HOLD;
      list.push(`file '${String(index)}.jpg'`, `duration ${(next - at).toFixed(4)}`);
    });
    // concat は、最後のこまの長さを読まない。同じこまをもう 1 度置く
    list.push(`file '${String(frames.length - 1)}.jpg'`);
    await Bun.write(join(work, 'frames.txt'), list.join('\n'));
    const file = `docs/images/${locale === 'en' ? '' : `${locale}/`}${video.name}.mp4`;
    await Bun.$`ffmpeg -y -loglevel error -f concat -safe 0 -i ${join(work, 'frames.txt')} -an -vf fps=25 -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart ${join(root, file)}`;
    return file;
  } finally {
    await context.close();
    await rm(work, { recursive: true, force: true });
  }
}
