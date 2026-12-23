/**
 * 前からある画面（scripts/screenshots.ts の SHOTS。docs/images/<名前>.png で、README も使う）の、日本語と中国語の版。
 * 訳のページが、その言語の画面を見せるために撮る。英語は PNG の方を使うので、ここでは撮らない。
 */
import { docs, story, type Feature } from './feature';
import type { Ui } from './ui';

const TRANSLATED = ['ja', 'zh'] as const;

/** 実アプリ風の例。SHOTS の EXAMPLE と同じ */
const APP = 'examples/apps/react';

const SIZE = { width: 1440, height: 900 };

/** play が動かしたスクロールとフォーカスを戻す */
async function rest({ preview }: Ui): Promise<void> {
  await preview.locator('body').evaluate((body) => {
    const { activeElement } = body.ownerDocument;
    if (activeElement instanceof HTMLElement) activeElement.blur();
    body.ownerDocument.defaultView?.scrollTo(0, 0);
  });
}

const older = (feature: Feature): Feature => ({
  viewport: SIZE,
  locales: TRANSLATED,
  ...feature,
});

export const OLDER: Feature[] = [
  older({ name: 'overview-light', example: APP, query: story('pages-dashboard--default') }),
  older({
    name: 'overview-dark',
    example: APP,
    query: story('pages-dashboard--default', '&globals=theme:dark'),
    colorScheme: 'dark',
  }),
  older({
    name: 'controls',
    example: APP,
    query: story('components-button--primary'),
    async act({ openPanel }) {
      await openPanel('controls');
    },
  }),
  older({
    name: 'interactions',
    example: APP,
    query: story('forms-loginform--shows-validation-errors'),
    async act(ui) {
      await ui.openPanel('interactions');
      await ui.panelBody.getByText(ui.t('Pass')).first().waitFor();
      await rest(ui);
    },
  }),
  older({
    name: 'accessibility',
    example: APP,
    query: story('components-textfield--default', '&args=label:;placeholder:'),
    async act(ui) {
      await ui.openPanel('a11y');
      // axe の規則の名前は訳されない
      await ui.panelBody.getByText('Form elements must have labels').first().waitFor();
      await rest(ui);
    },
  }),
  older({
    name: 'baseline',
    example: 'examples/vanilla',
    query: story('html-tip--default'),
    async act({ openPanel, panelBody }) {
      await openPanel('soroe/baseline/panel');
      await panelBody.getByText('text-wrap: pretty').first().waitFor();
    },
  }),
  older({ name: 'screen-flow', query: docs('pages-order-flow--docs') }),
  older({
    name: 'interaction-flow',
    query: docs('pages-checkout--docs'),
    async act({ page, preview }) {
      // 見出しを上端に合わせ、その節の図が出そろうまで待つ
      const heading = preview.locator('#interaction-flow');
      await heading.evaluate((el) => {
        el.scrollIntoView();
      });
      const section = preview.locator('section', { has: heading });
      await section.getByRole('status').waitFor({ state: 'detached' });
      await heading.evaluate((el) => {
        el.scrollIntoView();
      });
      // 図の箱は 1 つずつ順に動く
      await section.locator('iframe:not([src])').first().waitFor({ state: 'detached' });
      await page.waitForLoadState('networkidle');
    },
  }),
  older({
    name: 'compose-screens',
    query: story('pages-overview--screen'),
    async act({ openPanel, panelBody }) {
      await openPanel('soroe/compose/panel');
      await panelBody.getByRole('toolbar').first().waitFor();
    },
  }),
  older({ name: 'autodocs', example: APP, query: docs('components-statusbadge--docs') }),
];
