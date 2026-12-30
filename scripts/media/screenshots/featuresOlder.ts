/**
 * 前からある画面（scripts/media/screenshots.ts の SHOTS。docs/images/<名前>.png で、README も使う）の、日本語と中国語の版。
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
  older({ name: 'autodocs', example: APP, query: docs('components-statusbadge--docs') }),
];
