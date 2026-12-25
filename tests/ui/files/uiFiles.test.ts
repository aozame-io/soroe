/** What the parts for files know of a file, and what they read out of a drop. */
import { describe, expect, test } from 'bun:test';

import { droppedFiles } from '../../../packages/ui/jsx/lib/droppedFiles';
import { choosingOf, placeForKey } from '../../../packages/ui/jsx/lib/fileChoices';
import {
  endingAt,
  fileKind,
  formatBytes,
  formatModified,
  kindOf,
  sortFiles,
  timeOf,
} from '../../../packages/ui/jsx/lib/files';
import { en, ja, zhHans } from '../../../packages/ui/jsx/lib/words';

describe('a file', () => {
  test.each([
    ['Report.PDF', 'pdf'],
    ['sea.jpeg', 'image'],
    ['talk.webm', 'video'],
    ['song.flac', 'audio'],
    ['notes.md', 'document'],
    ['list.csv', 'spreadsheet'],
    ['deck.key', 'presentation'],
    ['all.tar.gz', 'archive'],
    ['index.tsx', 'code'],
    ['Makefile', 'other'],
    ['.env', 'other'],
    ['png', 'other'],
    ['strange.', 'other'],
  ] as const)('%s is of the kind %s', (name, kind) => {
    expect(fileKind(name)).toBe(kind);
  });
  test('says its kind itself where the name does not', () => {
    expect(kindOf({ name: 'Photos.zip', kind: 'folder' })).toBe('folder');
    expect(kindOf({ name: 'Photos.zip' })).toBe('archive');
  });
  test('has its ending after the last dot, unless the name starts with it', () => {
    expect(['a.b.txt', '.env', 'a.', 'a'].map((name) => endingAt(name))).toEqual([3, 4, 2, 1]);
  });
  test('has its size in the language, and nothing for what is no size', () => {
    expect([0, 1, 1200, 84_200, 1_840_000, 12_600_000].map((n) => formatBytes(n, 'en'))).toEqual([
      '0 byte',
      '1 byte',
      '1.2 kB',
      '84 kB',
      '1.8 MB',
      '13 MB',
    ]);
    expect(formatBytes(1200, 'de')).toBe('1,2 kB');
    expect([formatBytes(Number.NaN), formatBytes(-1)]).toEqual(['', '']);
  });
  test('has its day in the language, and a day is the same day everywhere', () => {
    expect(formatModified('2026-12-22', 'en')).toBe('Dec 22, 2026');
    expect(formatModified('2026-12-22', 'ja')).toBe('2026/12/22');
    expect(formatModified(new Date(2026, 0, 2, 12), 'en')).toBe('Jan 2, 2026');
    expect([formatModified('soon', 'en'), formatModified(undefined, 'en')]).toEqual(['', '']);
    expect([timeOf(''), timeOf(5)]).toEqual([undefined, 5]);
  });
});

describe('the order of files', () => {
  const FILES = [
    { id: '1', name: 'b10.txt', size: 5, modified: '2026-01-02' },
    { id: '2', name: 'b2.txt', size: 5, modified: '2026-01-01' },
    { id: '3', name: 'Z', kind: 'folder' as const },
    { id: '4', name: 'a.txt', size: 1 },
  ];
  const by = (column: string, direction: 'ascending' | 'descending') =>
    sortFiles(FILES, { column, direction }, 'en')
      .map(({ id }) => id)
      .join('');
  test('has the folders first, numbers as numbers, and equal ones by name', () => {
    expect(by('name', 'ascending')).toBe('3421');
    expect(by('name', 'descending')).toBe('3124');
    expect(by('size', 'descending')).toBe('3214');
    expect(by('modified', 'ascending')).toBe('3214');
  });
  test('stays as it is without a column to go by', () => {
    expect(sortFiles(FILES, null)).toBe(FILES);
    expect(sortFiles(FILES, undefined)).toBe(FILES);
  });
});

describe('a press and a key', () => {
  test('choose by what is held', () => {
    const none = { ctrlKey: false, metaKey: false, shiftKey: false };
    expect(choosingOf(none)).toBe('only');
    expect(choosingOf({ ...none, metaKey: true })).toBe('toggle');
    expect(choosingOf({ ...none, ctrlKey: true })).toBe('toggle');
    expect(choosingOf({ ...none, ctrlKey: true, shiftKey: true })).toBe('range');
  });
  test('Home and End lead to the ends, and any other key nowhere', () => {
    const grid = { count: 5, columns: 2, rtl: false };
    expect(['Home', 'End', 'x'].map((key) => placeForKey(key, 2, grid))).toEqual([0, 4, undefined]);
  });
});

/** An entry of a dropped folder, as the browser hands it over. */
const fileEntry = (path: string) => ({
  isFile: true,
  isDirectory: false,
  fullPath: `/${path}`,
  file: (done: (file: File) => void, fail: (error: Error) => void) => {
    if (path.includes('gone')) fail(new Error('NotFoundError'));
    else done(new File(['x'], path.split('/').at(-1) ?? ''));
  },
});
/** What a folder says in place of a part that it cannot read. */
const unreadable = new Error('NotReadableError');
const folderEntry = (parts: readonly (readonly unknown[] | Error)[]) => ({
  isFile: false,
  isDirectory: true,
  createReader: () => {
    const left = [...parts];
    return {
      readEntries: (done: (part: readonly unknown[]) => void, fail: (error: Error) => void) => {
        const part = left.shift() ?? [];
        if (part instanceof Error) fail(part);
        else done(part);
      },
    };
  },
});
const asFile = (entry: unknown): File | null =>
  typeof entry === 'object' && entry !== null && 'fullPath' in entry
    ? new File(['x'], String(entry.fullPath).slice(1))
    : null;
const drop = (entries: readonly unknown[], files: readonly File[] = []): DataTransfer =>
  ({
    files,
    items: entries.map((entry) => ({
      kind: entry === 'text' ? 'string' : 'file',
      webkitGetAsEntry: () => entry,
      getAsFile: () => files[0] ?? asFile(entry),
    })),
  }) as unknown as DataTransfer;

describe('what is dropped', () => {
  const paths = async (data: DataTransfer | null): Promise<string[]> => {
    const found = await droppedFiles(data);
    return found.map(({ file, path }) => `${file.name} ${path}`);
  };
  test('is each file, and those in folders with the path they had', async () => {
    const inner = folderEntry([[fileEntry('Trip/2026/c.jpg')]]);
    // The browser hands over a folder in parts, and an empty one at the end
    const trip = folderEntry([[fileEntry('Trip/a.jpg')], [fileEntry('Trip/b.jpg'), inner]]);
    expect(await paths(drop(['text', fileEntry('x.txt'), trip]))).toEqual([
      'x.txt x.txt',
      'a.jpg Trip/a.jpg',
      'b.jpg Trip/b.jpg',
      'c.jpg Trip/2026/c.jpg',
    ]);
  });
  test('leaves out what is no file, and keeps the rest', async () => {
    const strange = { isFile: false, isDirectory: false };
    expect(await paths(drop([strange, fileEntry('x.txt')]))).toEqual(['x.txt x.txt']);
  });
  test('is the file itself where its entry cannot be read, as in Safari for one not from the disk', async () => {
    expect(await paths(drop([fileEntry('gone.png')]))).toEqual(['gone.png gone.png']);
  });
  test('keeps the other files of a folder when one in it cannot be read', async () => {
    const inner = folderEntry([[fileEntry('Trip/in/gone.jpg'), fileEntry('Trip/in/d.jpg')]]);
    const files = ['a', 'gone', 'c'].map((name) => fileEntry(`Trip/${name}.jpg`));
    expect(await paths(drop([folderEntry([[...files, inner]])]))).toEqual([
      'a.jpg Trip/a.jpg',
      'c.jpg Trip/c.jpg',
      'd.jpg Trip/in/d.jpg',
    ]);
  });
  test('keeps the files beside a folder that cannot be read, and what it gave before', async () => {
    const shut = folderEntry([unreadable]);
    const half = folderEntry([[fileEntry('Trip/half/b.jpg')], unreadable]);
    const trip = folderEntry([[shut, fileEntry('Trip/a.jpg'), half]]);
    expect(await paths(drop([trip]))).toEqual(['a.jpg Trip/a.jpg', 'b.jpg Trip/half/b.jpg']);
  });
  test('can have no entries: the plain files then, or nothing', async () => {
    const picture = new File(['x'], 'p.png');
    expect(await paths(drop([null], [picture]))).toEqual(['p.png p.png']);
    expect(await paths(drop([null]))).toEqual([]);
    expect(await paths(drop([], [picture]))).toEqual(['p.png p.png']);
    expect(await paths(null)).toEqual([]);
  });
});

test('the words are there in all three languages', () => {
  const said = [en, ja, zhHans].map((words) => [
    words.chooseFile('a'),
    words.fileActions('a'),
    words.sendingFile('a'),
    words.movingFiles(2),
    words.selectedCount(2),
  ]);
  expect(said).toEqual([
    ['Choose a', 'Actions for a', 'Uploading a', '2 items', '2 selected'],
    ['aを選択', 'aの操作', 'aをアップロード中', '2 件', '2 件を選択中'],
    ['选择a', 'a的操作', '正在上传a', '2 项', '已选择 2 项'],
  ]);
  expect(en.movingFiles(1)).toBe('1 item');
});
