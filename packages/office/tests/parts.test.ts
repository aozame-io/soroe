/** What the viewers share: getting the file, naming the saved one, the pictures and the words. */
import { afterAll, describe, expect, test } from 'bun:test';

import { OfficeError, officeError } from '../src/errors';
import { bytesOf, LARGEST, sameAs, type OfficeSource } from '../src/load';
import { resolvePart, safeAddress } from '../src/parts';
import { pictureType } from '../src/pictures';
import { fileNameOf } from '../src/save';
import { en, ja, wordsOf, zh } from '../src/words';

const server = Bun.serve({
  port: 0,
  fetch({ url }) {
    const { pathname } = new URL(url);
    if (pathname === '/file') return new Response('abc');
    return new Response('no', { status: pathname === '/gone' ? 410 : 500 });
  },
});
afterAll(() => server.stop(true));

const { signal } = new AbortController();
const textOf = async (source: OfficeSource): Promise<string> =>
  new TextDecoder().decode(await bytesOf(source, { signal }));
const at = (path: string): string => new URL(path, server.url).href;

describe('the bytes of a file', () => {
  test('come from an address or from memory', async () => {
    const bytes = new TextEncoder().encode('abc');
    const sources = [
      at('/file'),
      new URL('/file', server.url),
      bytes,
      bytes.buffer,
      new Blob(['abc']),
    ];
    expect(await Promise.all(sources.map(textOf))).toEqual(sources.map(() => 'abc'));
    // Not the same memory: the app can go on writing there
    const copy = await bytesOf(bytes, { signal });
    expect(copy.buffer).not.toBe(bytes.buffer);
  });

  test('say why they do not come', async () => {
    const kind = async (source: OfficeSource): Promise<string> => {
      try {
        await bytesOf(source, { signal, withCredentials: true });
      } catch (error) {
        if (error instanceof OfficeError) return error.kind;
      }
      return 'none';
    };
    const huge = Object.defineProperty(new Blob([]), 'size', { value: LARGEST + 1 });
    expect(await Promise.all(['/gone', '/broken'].map((path) => kind(at(path))))).toEqual([
      'missing',
      'network',
    ]);
    expect(await kind('http://127.0.0.1:1/')).toBe('network');
    expect(await kind(huge)).toBe('large');
  });

  test('are told apart by where they are, not by the object around them', () => {
    const { buffer } = new Uint8Array(8);
    expect(sameAs(new URL('https://a.test/b'))).toEqual(sameAs(new URL('https://a.test/b')));
    expect(sameAs(new Uint8Array(buffer, 0, 4))).toEqual([buffer, 0, 4]);
    expect(sameAs(buffer)).toEqual([buffer, 0, 0]);
  });
});

test('an error of any kind becomes one with a reason', () => {
  const own = new OfficeError('old', 'x');
  expect(officeError(own)).toBe(own);
  expect(officeError(new Error('y'))).toMatchObject({ kind: 'unknown', message: 'y' });
  expect(officeError('z').message).toBe('z');
});

test('a part is named from where it is named', () => {
  expect(resolvePart('xl/worksheets/a.xml', '../media/./b.png')).toBe('xl/media/b.png');
  expect(resolvePart('xl/a.xml', '/word/b.xml')).toBe('word/b.xml');
  expect(resolvePart('', '../../b.xml')).toBe('b.xml');
  expect(safeAddress('mailto:a@b.test')).toBe('mailto:a@b.test');
  expect(safeAddress(undefined)).toBeUndefined();
});

test('a picture is told by its bytes, and an SVG is none', () => {
  const of = (text: string): string | undefined =>
    pictureType(Uint8Array.from(text, (letter) => letter.codePointAt(0) ?? 0));
  expect(
    ['\u0089PNG\r\n', '\u00FF\u00D8\u00FF', 'GIF89a', 'RIFF1234WEBP', 'BM1234\0\0', '<svg/>'].map(
      of,
    ),
  ).toEqual(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp', undefined]);
});

test('the saved file has the name of the app, of the file, or of its address', () => {
  expect(fileNameOf('a.xlsx', '', 'xlsx')).toBe('a.xlsx');
  expect(fileNameOf(true, new File([], 'b.xlsx'), 'xlsx')).toBe('b.xlsx');
  expect(fileNameOf(true, '/files/%E5%A3%B2%E4%B8%8A.xlsx?v=1', 'xlsx')).toBe('売上.xlsx');
  expect(fileNameOf(true, new URL('https://a.test/%zz.docx'), 'docx')).toBe('%zz.docx');
  expect(fileNameOf(true, '/download', 'docx')).toBe('document.docx');
  expect(fileNameOf('', new Uint8Array(), 'docx')).toBe('document.docx');
});

test('the words are there in three languages, and the app can replace any', () => {
  expect([
    wordsOf('ja-JP', undefined),
    wordsOf('zh-Hans', undefined),
    wordsOf('fr', undefined),
  ]).toEqual([ja, zh, en]);
  const own = wordsOf('en', { download: 'Save', errors: { old: 'Too old.' } });
  expect([own.download, own.errors.old, own.errors.large]).toEqual([
    'Save',
    'Too old.',
    en.errors.large,
  ]);
  [en, ja, zh].forEach((words) => {
    expect(words.note(2) + words.backToText(2)).toMatch(/2.*2/u);
  });
});

test('a comment names its place in each language', () => {
  const said = [en, ja, zh].map((words) =>
    [words.paragraph(2), words.table, 'B12'].map((place) => words.commentOn(place)),
  );
  expect(said).toEqual([
    ['Comment on Paragraph 2', 'Comment on Table', 'Comment on B12'],
    ['段落 2 にコメント', '表にコメント', 'B12 にコメント'],
    ['评论第 2 段', '评论表格', '评论 B12'],
  ]);
});
