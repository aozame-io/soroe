/** The words of the emoji picker. They are part of `Words` (./words.ts). */
import type { EmojiGroup, EmojiTone } from './emojiList';

export type EmojiWords = {
  /** The name of the picker and of the button that opens it. */
  emoji: string;
  searchEmoji: string;
  /** The heading of a group of emoji, and the name of the button that goes to it. */
  emojiGroup: (group: EmojiGroup | 'recent' | 'found') => string;
  skinTone: string;
  /** The name of a skin tone: 0 is the emoji as it is, 1 to 5 go from light to dark. */
  skinToneOf: (tone: EmojiTone) => string;
  /** Shown where the names of the emoji could not be loaded. */
  emojiFailed: string;
};

type Groups = Record<EmojiGroup | 'recent' | 'found', string>;
type Tones = readonly [string, string, string, string, string, string];

const words = (
  own: Pick<EmojiWords, 'emoji' | 'emojiFailed' | 'searchEmoji' | 'skinTone'>,
  groups: Groups,
  tones: Tones,
): EmojiWords => ({
  ...own,
  emojiGroup: (group) => groups[group],
  skinToneOf: (tone) => tones[tone],
});

export const enEmoji: EmojiWords = words(
  {
    emoji: 'Emoji',
    searchEmoji: 'Search emoji',
    skinTone: 'Skin tone',
    emojiFailed: 'The emoji could not be loaded.',
  },
  {
    recent: 'Recently used',
    found: 'Search results',
    smileys: 'Smileys and emotion',
    people: 'People and body',
    animals: 'Animals and nature',
    food: 'Food and drink',
    travel: 'Travel and places',
    activities: 'Activities',
    objects: 'Objects',
    symbols: 'Symbols',
    flags: 'Flags',
  },
  ['Default', 'Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'],
);

export const jaEmoji: EmojiWords = words(
  {
    emoji: '絵文字',
    searchEmoji: '絵文字を検索',
    skinTone: '肌の色',
    emojiFailed: '絵文字を読み込めませんでした。',
  },
  {
    recent: '最近使ったもの',
    found: '検索結果',
    smileys: '顔と気持ち',
    people: '人と体',
    animals: '動物と自然',
    food: '食べ物と飲み物',
    travel: '旅行と場所',
    activities: '活動',
    objects: '物',
    symbols: '記号',
    flags: '旗',
  },
  ['既定', '薄い肌色', 'やや薄い肌色', '中間の肌色', 'やや濃い肌色', '濃い肌色'],
);

export const zhHansEmoji: EmojiWords = words(
  {
    emoji: '表情符号',
    searchEmoji: '搜索表情符号',
    skinTone: '肤色',
    emojiFailed: '无法加载表情符号。',
  },
  {
    recent: '最近使用',
    found: '搜索结果',
    smileys: '笑脸与情感',
    people: '人物与身体',
    animals: '动物与自然',
    food: '食物与饮料',
    travel: '旅行与地点',
    activities: '活动',
    objects: '物品',
    symbols: '符号',
    flags: '旗帜',
  },
  ['默认', '较浅肤色', '中等-浅肤色', '中等肤色', '中等-深肤色', '较深肤色'],
);
