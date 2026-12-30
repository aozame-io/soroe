import { expect, test } from 'bun:test';

import { modeDefines } from '../../src/server/build/modeDefines';

test('a published Angular catalog is without the checks of development, as in Storybook', () => {
  const node = 'process.env.NODE_ENV';
  expect(modeDefines('angular', 'production')).toEqual({
    [node]: '"production"',
    ngDevMode: 'false',
  });
  expect(modeDefines('angular', 'development')).toEqual({ [node]: '"development"' });
  expect(modeDefines('react', 'production')).toEqual({ [node]: '"production"' });
});
