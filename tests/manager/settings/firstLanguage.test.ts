/** 初めて来た人に出すサイトの言語（site/firstLanguage.ts） */
import { describe, expect, test } from 'bun:test';

import { firstLanguageScript, LANGUAGE_KEY, openFirstLanguage } from '../../../site/firstLanguage';

const ORIGIN = 'https://example.test';
const CODES = ['ja', 'zh'];

type Visit = {
  languages?: string[];
  url?: string;
  chosen?: string;
  referrer?: string;
  blocked?: boolean;
};

/** 英語のページを開いて、飛ばされた先と、覚えた言語を返す */
function visit({ languages = [], url = '/soroe/', chosen, referrer = '', blocked = false }: Visit) {
  const saved = new Map(chosen === undefined ? [] : [[LANGUAGE_KEY, chosen]]);
  let opened: string | undefined;
  const guard = () => {
    if (blocked) throw new Error('SecurityError');
  };
  const { origin, pathname, search, hash } = new URL(url, ORIGIN);
  const page: Parameters<typeof openFirstLanguage>[0] = {
    location: {
      origin,
      pathname,
      search,
      hash,
      replace: (to) => {
        opened = String(to);
      },
    },
    document: { referrer },
    navigator: { languages },
    localStorage: {
      getItem: (key) => {
        guard();
        return saved.get(key) ?? null;
      },
      setItem: (key, value) => {
        guard();
        saved.set(key, value);
      },
    },
  };
  openFirstLanguage(page, '/soroe/', CODES, LANGUAGE_KEY);
  return { opened, saved: saved.get(LANGUAGE_KEY) };
}

describe('初めて来た人', () => {
  test.each([
    [['ja-JP', 'en-US'], '/soroe/ja/'],
    [['zh-CN'], '/soroe/zh/'],
    [['zh-Hans-HK'], '/soroe/zh/'],
    [['fr', 'ja'], '/soroe/ja/'],
    [['en-US', 'ja'], undefined],
    [['zh-TW'], undefined],
    [['zh-Hant', 'ja'], '/soroe/ja/'],
    [['fr'], undefined],
    [[], undefined],
  ])('%j', (languages, opened) => {
    expect(visit({ languages }).opened).toBe(opened);
  });

  test('同じページの、同じ場所を開く', () => {
    const url = '/soroe/api/cli?a=1#build';
    expect(visit({ languages: ['ja'], url }).opened).toBe('/soroe/ja/api/cli?a=1#build');
  });

  test('保存を禁じているブラウザでも、ブラウザの言語で開く', () => {
    expect(visit({ languages: ['ja'], blocked: true }).opened).toBe('/soroe/ja/');
  });
});

describe('自分で選んだ人', () => {
  test('選んだ言語が、ブラウザの言語より先', () => {
    expect(visit({ languages: ['ja'], chosen: 'root' }).opened).toBeUndefined();
    expect(visit({ languages: ['en'], chosen: 'zh' }).opened).toBe('/soroe/zh/');
    expect(visit({ languages: ['ja'], chosen: 'gone' }).opened).toBeUndefined();
  });

  test('訳から English を新しいタブで開いたら、英語のままにして覚える', () => {
    const referrer = `${ORIGIN}/soroe/ja/api/cli?q=1`;
    const url = '/soroe/api/cli';
    expect(visit({ languages: ['ja'], chosen: 'ja', url, referrer })).toEqual({
      opened: undefined,
      saved: 'root',
    });
    expect(visit({ languages: ['ja'], url, referrer, blocked: true }).opened).toBeUndefined();
  });

  test('ほかのページから来ただけなら、選んだことにしない', () => {
    const referrer = `${ORIGIN}/soroe/demo/showcase/`;
    expect(visit({ languages: ['ja'], referrer })).toEqual({
      opened: '/soroe/ja/',
      saved: undefined,
    });
  });
});

test('ページに書くスクリプトは、それだけで動く', () => {
  const opened: string[] = [];
  const page = {
    location: {
      origin: ORIGIN,
      pathname: '/soroe/x',
      search: '',
      hash: '',
      replace: (to: string) => opened.push(to),
    },
    document: { referrer: '' },
    navigator: { languages: ['ja'] },
    localStorage: { getItem: () => null },
  };
  // oxlint-disable-next-line typescript/no-implied-eval, eslint/no-new-func -- 文字列のまま動くことを見る
  Reflect.apply(new Function('window', firstLanguageScript('/soroe/', CODES)), undefined, [page]);
  expect(opened).toEqual(['/soroe/ja/x']);
});
