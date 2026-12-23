/** アイコンの一覧（.vitepress/theme/IconList.ts）でスタイルを選ぶ所の言葉。キーは locales.ts の LOCALES と同じ */
import type { Style } from '../packages/icons/search';

type Words = { label: string } & Record<Style, string>;

const ENGLISH: Words = {
  label: 'Style',
  line: 'Line',
  solid: 'Solid',
  duotone: 'Two-tone',
  sharp: 'Sharp',
};

const TRANSLATED: Record<string, Words> = {
  ja: { label: 'スタイル', line: '線', solid: 'ソリッド', duotone: '2 トーン', sharp: 'シャープ' },
  zh: { label: '样式', line: '线条', solid: '实心', duotone: '双色调', sharp: '锐角' },
};

export const styleWords = (code: string | undefined): Words => TRANSLATED[code ?? ''] ?? ENGLISH;
