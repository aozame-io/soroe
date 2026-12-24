/** The files of the sample, and how they lie in each other. In your app they come from the server. */
import type { FileItem, TreeItem } from '@soroe/ui/preact';

import { CUP, HILLS, LIGHTHOUSE } from '../pictures';

export type Person = { id: string; name: string; email: string; role: 'owner' | 'edit' | 'view' };

export type Stored = FileItem & {
  /** The folder it is in. The files at the top have `null`. */
  parent: string | null;
  owner: string;
  starred?: boolean | undefined;
  people?: readonly Person[] | undefined;
  isDeleted?: boolean;
};

export const AOI: Person = {
  id: 'aoi',
  name: 'Aoi Tanaka',
  email: 'aoi@example.com',
  role: 'owner',
};
const BEN: Person = { id: 'ben', name: 'Ben Okafor', email: 'ben@example.com', role: 'edit' };
const CHLOE: Person = {
  id: 'chloe',
  name: 'Chloé Martin',
  email: 'chloe@example.com',
  role: 'view',
};

const own = { owner: 'Aoi Tanaka' };
export const FIRST: readonly Stored[] = [
  {
    id: 'photos',
    parent: null,
    name: 'Photos',
    kind: 'folder',
    modified: '2026-12-20',
    people: [AOI, BEN],
    ...own,
  },
  {
    id: 'contracts',
    parent: null,
    name: 'Contracts',
    kind: 'folder',
    modified: '2026-11-04',
    ...own,
  },
  {
    id: 'shop',
    parent: null,
    name: 'New shop',
    kind: 'folder',
    modified: '2026-12-22',
    starred: true,
    ...own,
  },
  {
    id: 'report',
    parent: null,
    name: 'Quarterly report.pdf',
    size: 1_840_000,
    modified: '2026-12-21',
    people: [AOI, BEN, CHLOE],
    starred: true,
    ...own,
  },
  {
    id: 'budget',
    parent: null,
    name: 'Budget 2027.xlsx',
    size: 84_200,
    modified: '2026-12-22',
    owner: 'Ben Okafor',
    people: [{ ...BEN, role: 'owner' }, AOI],
  },
  {
    id: 'slides',
    parent: null,
    name: 'Opening day.pptx',
    size: 12_600_000,
    modified: '2026-12-18',
    ...own,
  },
  {
    id: 'hills',
    parent: null,
    name: 'Hills in spring.jpg',
    size: 3_120_000,
    modified: '2026-04-12',
    src: HILLS,
    ...own,
  },
  {
    id: 'notes',
    parent: null,
    name: 'Meeting notes.md',
    size: 5400,
    modified: '2026-12-19',
    ...own,
  },
  {
    id: 'jingle',
    parent: null,
    name: 'Jingle.mp3',
    size: 2_300_000,
    modified: '2026-10-02',
    owner: 'Chloé Martin',
  },
  {
    id: 'logo',
    parent: null,
    name: 'Logo files.zip',
    size: 48_000_000,
    modified: '2026-09-15',
    ...own,
  },
  {
    id: 'lighthouse',
    parent: 'photos',
    name: 'Lighthouse.jpg',
    size: 2_750_000,
    modified: '2026-12-20',
    src: LIGHTHOUSE,
    ...own,
  },
  {
    id: 'cup',
    parent: 'photos',
    name: 'Coffee.jpg',
    size: 1_980_000,
    modified: '2026-12-14',
    src: CUP,
    ...own,
  },
  {
    id: 'summer',
    parent: 'photos',
    name: 'Summer',
    kind: 'folder',
    modified: '2026-08-30',
    ...own,
  },
  {
    id: 'plan',
    parent: 'shop',
    name: 'Floor plan.pdf',
    size: 920_000,
    modified: '2026-12-22',
    ...own,
  },
  {
    id: 'stock',
    parent: 'shop',
    name: 'Stock.csv',
    size: 249,
    modified: '2026-12-21',
    ...own,
  },
  {
    id: 'order',
    parent: 'shop',
    name: 'First order.json',
    size: 334,
    modified: '2026-12-20',
    owner: 'Ben Okafor',
  },
  {
    id: 'old',
    parent: null,
    name: 'Old price list.xlsx',
    size: 61_000,
    modified: '2026-01-30',
    isDeleted: true,
    ...own,
  },
];

/** The folder, and the folders it lies in, from the top. */
export function pathTo(files: readonly Stored[], id: string | null): Stored[] {
  const folder = files.find((file) => file.id === id);
  return folder === undefined ? [] : [...pathTo(files, folder.parent), folder];
}

const foldersIn = (files: readonly Stored[], parent: string | null): Stored[] =>
  files.filter(
    (file) => file.parent === parent && file.kind === 'folder' && file.isDeleted !== true,
  );

/** The folders as a `Tree`, without those in `except` and what is in them: nothing goes into itself. */
export const folderTree = (
  files: readonly Stored[],
  except: readonly string[],
  parent: string | null = null,
): TreeItem[] =>
  foldersIn(files, parent)
    .filter(({ id }) => !except.includes(id))
    .map(({ id, name }) => {
      const children = folderTree(files, except, id);
      return children.length === 0 ? { id, title: name } : { id, title: name, children };
    });
