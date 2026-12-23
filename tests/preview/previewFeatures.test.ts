import { expect, test } from 'bun:test';

import { setFeatures } from '../../src/client/preview/dom';

test("the preview exposes Storybook's globalThis.FEATURES, with the config's features on top", () => {
  setFeatures({ backgrounds: false });
  expect(Reflect.get(globalThis, 'FEATURES')).toMatchObject({
    docgenServer: true,
    backgrounds: false,
    viewport: true,
  });
});
