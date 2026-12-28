/** 動画（videos.ts）とデモ（scripts/demo.ts）の、人の手らしいマウスとキーボードの動き。 */
import type { Locator, Page } from '@playwright/test';

/** 動画の中での、人の手らしい動き */
export type Hand = {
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

const FRAME = 16;

/**
 * ヘッドレスの録画にはマウスの矢印が写らないので、矢印を描く。プレビューの iframe の中の動きも、外の画面の
 * 座標に直して伝える（同じオリジンなので届く）。
 */
export function drawPointer(): void {
  /** 外の画面に置く矢印の id。iframe の中からも、これで見つけて動かす */
  const POINTER = 'soroe-pointer';
  if (globalThis.self === globalThis.top) {
    const arrow = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 2l12 7-5 1.4 3.2 5.6-2 1.2-3.2-5.6L4 15z" fill="#111" stroke="#fff" stroke-width="1.2"/></svg>`,
    );
    const pointer = document.createElement('div');
    pointer.id = POINTER;
    pointer.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;width:20px;height:20px;margin:-3px 0 0 -3px;pointer-events:none;background:no-repeat url("data:image/svg+xml,${arrow}")`;
    document.addEventListener('DOMContentLoaded', () => {
      document.body.append(pointer);
    });
  }
  globalThis.addEventListener(
    // 描き込みの道具は、線を引いているあいだ mousemove を止める
    'pointermove',
    (event) => {
      // ストーリーのテストが起こした動きには付いていかない
      if (!(event instanceof PointerEvent) || !event.isTrusted) return;
      const frame = globalThis.frameElement?.getBoundingClientRect();
      const x = event.clientX + (frame?.x ?? 0);
      const y = event.clientY + (frame?.y ?? 0);
      const pointer = globalThis.top?.document.querySelector<HTMLElement>(`#${POINTER}`);
      if (pointer) pointer.style.transform = `translate(${String(x)}px, ${String(y)}px)`;
    },
    true,
  );
}

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  await target.waitFor();
  // サイドバーの下のほうの行のように、スクロールしないと押せないものがある
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (box === null) throw new Error('要素が画面に無い');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** `start` はいまマウスがある所。`speed` を 2 にすると倍の速さで動く */
export function createHand(page: Page, start: { x: number; y: number }, speed = 1): Hand {
  let at = start;
  const wait = (ms: number): Promise<void> => page.waitForTimeout(ms / speed);
  /** `pace` は 1 こまに進む長さ（ピクセル）。引きずるときは、目で追えるように小さくする */
  const glide = async (to: { x: number; y: number }, pace = 14): Promise<void> => {
    const steps = Math.max(8, Math.round(Math.hypot(to.x - at.x, to.y - at.y) / pace));
    /* oxlint-disable no-await-in-loop -- 1 こまずつ動かす */
    // oxlint-disable-next-line no-restricted-syntax -- 1 こまずつ動かす
    for (let step = 1; step <= steps; step += 1) {
      // 出だしと止まり際をゆっくりにする
      const eased = (1 - Math.cos((step / steps) * Math.PI)) / 2;
      await page.mouse.move(at.x + (to.x - at.x) * eased, at.y + (to.y - at.y) * eased);
      await wait(FRAME);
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
      await wait(150);
      await page.mouse.down();
      await wait(60);
      await page.mouse.up();
      await wait(350);
    },
    async type(text) {
      await page.keyboard.type(text, { delay: 70 / speed });
    },
    async pause(ms) {
      await wait(ms);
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
