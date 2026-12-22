/** What the lists of the stories choose from. */
import type { ListItem } from '@soroe/ui/preact';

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
