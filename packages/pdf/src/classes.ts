import type { MarkClasses } from './commentMarks';
import type { ThumbClasses } from './thumbs';
import type { ViewerClasses } from './viewerTypes';

/** The class names of pdf.module.css that viewer.ts and thumbs.ts put on what they make. */
import s from './pdf.module.css';

export const VIEWER_CLASSES: ViewerClasses = {
  list: s['list'] ?? '',
  page: s['page'] ?? '',
  canvas: s['canvas'] ?? '',
  text: s['text'] ?? '',
  end: s['end'] ?? '',
  selecting: s['is-selecting'] ?? '',
  failed: s['failed'] ?? '',
  links: s['links'] ?? '',
  link: s['link'] ?? '',
};

export const THUMB_CLASSES: ThumbClasses = {
  list: s['thumb-list'] ?? '',
  item: s['thumb'] ?? '',
  picture: s['thumb-picture'] ?? '',
  number: s['thumb-number'] ?? '',
};

export const MARK_CLASSES: MarkClasses = {
  layer: s['notes'] ?? '',
  mark: s['note-mark'] ?? '',
  pin: s['note-pin'] ?? '',
  tip: s['is-tip'] ?? '',
  selected: s['is-selected'] ?? '',
};
