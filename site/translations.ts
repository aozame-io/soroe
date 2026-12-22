/**
 * 訳のページが、どの原文から訳したものかの印。ページの最後のコメントに、原文の中身のハッシュを書いておく。
 * 原文だけが変わると印が合わなくなり、サイトがそのページの上に「訳が追いついていない」と出す
 * （原文を直す PR を、訳が無いからと止めない）。
 */
import { createHash } from 'node:crypto';

const MARK = /\n*<!-- translated from: ([0-9a-f]{12}) -->\s*$/u;

const sourceHash = (source: string): string =>
  createHash('sha256').update(source).digest('hex').slice(0, 12);

export const isCurrent = (source: string, translation: string): boolean =>
  MARK.exec(translation)?.[1] === sourceHash(source);

/** 今の原文から訳した、という印を付け直す */
export const stamp = (source: string, translation: string): string =>
  `${translation.replace(MARK, '').trimEnd()}\n\n<!-- translated from: ${sourceHash(source)} -->\n`;
