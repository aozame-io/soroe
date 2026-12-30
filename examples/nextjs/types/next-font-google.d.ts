// 例で使う Google Fonts だけの型（本物のプロジェクトでは next の型が全フォントを持つ）
import type { NextFont } from '../../../src/compile/frameworks/nextjs/mocks/font';

type Options = {
  fallback?: string[];
  subsets?: string[];
  weight?: string | string[];
  variable?: string;
  display?: string;
};

export declare function Inter(options?: Options): NextFont;
