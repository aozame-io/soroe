/**
 * ガイドの部品が出す画像と動画の、サイトでの場所。Markdown に書いた画像は @najimu/docs が写すが、部品のものは写さないので、
 * build.ts がここを読んで写す。
 */
import { LOCALES } from '../locales';

export const SHOTS = {
  light: 'images/showcase-light.png',
  dark: 'images/showcase-dark.png',
};

/** `docs/` からのパス。英語は直下、訳は言語のフォルダ */
export const aboutVideo = (language: string): string =>
  `images/${Object.hasOwn(LOCALES, language) ? `${language}/` : ''}demo/about.mp4`;

/** ギャラリーの画面写真（site/gallery/<id>.jpg）を置くフォルダ */
export const CARDS_DIR = 'images/gallery';
