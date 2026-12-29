/** 機能の画面（features.ts）を 1 枚撮って、WebP で書く。 */
import { basename, join } from 'node:path';

import { devices, type Browser } from '@playwright/test';

import { startDevShowcase, type DevShowcase } from './devShowcase';
import { SHOWCASE_EXAMPLE, type Feature } from './feature';
import { boxOf, createUi, LOCALES, saveData, waitForPreview, type Locale } from './ui';
import { injectWebFonts } from './webFonts';

const VIEWPORT = { width: 1280, height: 800 };
/** 大きさと倍率は、ほかの画面と同じ決め方にする */
const PHONE = { userAgent: devices['Pixel 7'].userAgent, isMobile: true, hasTouch: true };

export type Capture = {
  /** `feature` を `locale` の画面で撮る。返すのは書いたファイル（リポジトリからのパス） */
  take: (feature: Feature, locale: Locale) => Promise<string>;
  /** 起こした dev サーバーを止める */
  close: () => Promise<void>;
};

/** `base` はビルドしたカタログを配っているアドレス（下に showcase/ などが並ぶ）。 */
export function createCapture(browser: Browser, base: string, root: string): Capture {
  let dev: Promise<DevShowcase> | undefined;
  /** ショーケースの dev サーバー。要る画面を撮るときに 1 度だけ起こす */
  const devShowcase = (): Promise<DevShowcase> => (dev ??= startDevShowcase(root));
  return {
    async take(feature, locale) {
      const page = await browser.newPage({
        viewport: feature.viewport ?? VIEWPORT,
        deviceScaleFactor: 2,
        colorScheme: feature.colorScheme ?? 'light',
        reducedMotion: 'reduce',
        locale: LOCALES[locale].browser,
        ...(feature.phone === true ? PHONE : {}),
      });
      page.setDefaultTimeout(10_000);
      await page.addInitScript(saveData);
      await injectWebFonts(page, locale);
      const ui = createUi(page, locale);
      await feature.prepare?.(page);
      const catalog =
        feature.dev === true
          ? await devShowcase().then(({ url }) => url)
          : `${base}/${basename(feature.example ?? SHOWCASE_EXAMPLE)}`;
      await page.goto(`${catalog}/?${feature.query}`);
      if (feature.preview !== false) await waitForPreview(ui);
      await ui.settle();
      await feature.act?.(ui);
      await ui.settle();
      // 英語は docs/images/、ほかは docs/images/<言語>/ に置く
      const file = `docs/images/${locale === 'en' ? '' : `${locale}/`}${feature.name}.webp`;
      const clip = await boxOf(page, feature.region ?? 'window');
      // Playwright の screenshot は PNG と JPEG だけなので、Chrome に WebP で書かせる
      const session = await page.context().newCDPSession(page);
      const { data } = await session.send('Page.captureScreenshot', {
        format: 'webp',
        quality: 82,
        ...(clip === undefined ? {} : { clip: { ...clip, scale: 1 } }),
      });
      await Bun.write(join(root, file), Buffer.from(data, 'base64'));
      await page.close();
      return file;
    },
    async close() {
      const started = await dev?.catch(() => undefined);
      await started?.stop();
    },
  };
}
