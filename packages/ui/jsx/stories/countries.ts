/** What the lists of the stories choose from. */
import type { ListItem } from '../index';

export const COUNTRIES: ListItem[] = [
  'Australia',
  'Brazil',
  'Canada',
  'Denmark',
  'Egypt',
  'France',
  'Germany',
  'India',
  'Japan',
  'Kenya',
  'Mexico',
  'Norway',
  'Portugal',
  'Spain',
  'Thailand',
  'Vietnam',
].map((title) => ({ id: title, title }));

export const countText = (count: number): string =>
  count === 0 ? 'No results' : `${String(count)} result${count === 1 ? '' : 's'}`;
