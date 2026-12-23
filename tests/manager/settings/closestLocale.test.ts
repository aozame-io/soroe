import { expect, test } from 'bun:test';

import { closestLocale } from '../../../src/client/manager/settings/closestLocale';

test.each([
  // the browser's order decides, not the project's
  [['ja-JP', 'en-US'], ['en', 'ja'], 'ja'],
  [['fr', 'en-US', 'ja'], ['ja', 'en'], 'en'],
  // the region, else the first of the language
  [['en-GB'], ['en-US', 'en-GB'], 'en-GB'],
  [['en-AU'], ['en-US', 'en-GB'], 'en-US'],
  [['pt'], ['pt-PT', 'pt-BR'], 'pt-BR'],
  // another script cannot be read
  [['zh-TW'], ['zh-CN', 'en'], undefined],
  [['zh-HK', 'en'], ['zh-CN', 'zh-Hant', 'en'], 'zh-Hant'],
  [['zh'], ['en', 'zh-CN'], 'zh-CN'],
  // other spellings, and values that are no language
  [['en-US'], ['ja_JP', 'en_US'], 'en_US'],
  [['*', 'ja'], ['not a tag', 'ja'], 'ja'],
  [[], ['en'], undefined],
  [['de'], [], undefined],
])('%p among %p: %p', (wanted, offered, expected) => {
  expect(closestLocale(wanted, offered)).toBe(expected as string);
});
