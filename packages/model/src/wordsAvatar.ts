/** The words about the person in a VRM: its faces, who made it and what it may be used for. */
import type { ModelAvatar, ModelTerms } from './avatar';

type Term = Exclude<keyof ModelTerms, 'license'>;

export type AvatarWords = {
  /** The name of the list of faces, and what it says while there is none. */
  expression: string;
  noExpression: string;
  /** The faces that every VRM names in the same way. Others keep the name from their file. */
  expressions: Readonly<Partial<Record<string, string>>>;
  avatarName: string;
  authors: string;
  /** Before what the file allows. */
  terms: Readonly<Record<Term, string>>;
  use: Readonly<Record<NonNullable<ModelTerms['use']>, string>>;
  commercial: Readonly<Record<NonNullable<ModelTerms['commercial']>, string>>;
  changes: Readonly<Record<NonNullable<ModelTerms['changes']>, string>>;
  allowed: string;
  forbidden: string;
  needed: string;
  notNeeded: string;
  license: string;
};

export const enAvatar: AvatarWords = {
  expression: 'Expression',
  noExpression: 'No expression',
  expressions: {
    happy: 'Happy',
    angry: 'Angry',
    sad: 'Sad',
    relaxed: 'Relaxed',
    surprised: 'Surprised',
  },
  avatarName: 'Name',
  authors: 'Made by',
  terms: {
    use: 'Who may use it',
    commercial: 'Commercial use',
    changes: 'Changing it',
    redistribution: 'Passing it on',
    credit: 'Naming the author',
    violent: 'Violent content',
    sexual: 'Sexual content',
    political: 'Political or religious content',
    antisocial: 'Antisocial or hateful content',
  },
  use: { author: 'Only its author', licensed: 'Only with permission', everyone: 'Everyone' },
  commercial: { no: 'Not allowed', personal: 'Individuals only', yes: 'Allowed' },
  changes: { no: 'Not allowed', own: 'For yourself only', yes: 'Allowed, also to pass on' },
  allowed: 'Allowed',
  forbidden: 'Not allowed',
  needed: 'Needed',
  notNeeded: 'Not needed',
  license: 'License',
};

export const jaAvatar: AvatarWords = {
  expression: '表情',
  noExpression: '表情なし',
  expressions: {
    happy: '喜び',
    angry: '怒り',
    sad: '悲しみ',
    relaxed: 'リラックス',
    surprised: '驚き',
  },
  avatarName: '名前',
  authors: '作者',
  terms: {
    use: '使える人',
    commercial: '商用利用',
    changes: '改変',
    redistribution: '再配布',
    credit: '作者名の表示',
    violent: '暴力的な表現',
    sexual: '性的な表現',
    political: '政治や宗教での利用',
    antisocial: '反社会的な表現や憎悪表現',
  },
  use: { author: '作者のみ', licensed: '許可された人のみ', everyone: '誰でも' },
  commercial: { no: '不可', personal: '個人のみ可', yes: '可' },
  changes: { no: '不可', own: '自分で使う場合のみ可', yes: '可（改変したものの再配布も可）' },
  allowed: '可',
  forbidden: '不可',
  needed: '必要',
  notNeeded: '不要',
  license: 'ライセンス',
};

export const zhAvatar: AvatarWords = {
  expression: '表情',
  noExpression: '无表情',
  expressions: {
    happy: '高兴',
    angry: '生气',
    sad: '悲伤',
    relaxed: '放松',
    surprised: '惊讶',
  },
  avatarName: '名称',
  authors: '作者',
  terms: {
    use: '可使用者',
    commercial: '商业用途',
    changes: '修改',
    redistribution: '再分发',
    credit: '署名',
    violent: '暴力内容',
    sexual: '性内容',
    political: '政治或宗教内容',
    antisocial: '反社会或仇恨内容',
  },
  use: { author: '仅限作者', licensed: '仅限获得许可的人', everyone: '所有人' },
  commercial: { no: '不允许', personal: '仅限个人', yes: '允许' },
  changes: { no: '不允许', own: '仅限自己使用', yes: '允许，修改后也可再分发' },
  allowed: '允许',
  forbidden: '不允许',
  needed: '需要',
  notNeeded: '不需要',
  license: '许可',
};

/** What there is to know of the person, line by line. */
export function avatarLines(
  { name, authors, terms }: ModelAvatar,
  words: AvatarWords,
): { name: string; value: string }[] {
  const may = (is: boolean | undefined): string | undefined =>
    is === undefined ? undefined : is ? words.allowed : words.forbidden;
  const said: (readonly [Term, string | undefined])[] = [
    ['use', terms.use && words.use[terms.use]],
    ['commercial', terms.commercial && words.commercial[terms.commercial]],
    ['changes', terms.changes && words.changes[terms.changes]],
    ['redistribution', may(terms.redistribution)],
    [
      'credit',
      terms.credit === undefined ? undefined : terms.credit ? words.needed : words.notNeeded,
    ],
    ['violent', may(terms.violent)],
    ['sexual', may(terms.sexual)],
    ['political', may(terms.political)],
    ['antisocial', may(terms.antisocial)],
  ];
  return [
    { name: words.avatarName, value: name },
    { name: words.authors, value: authors.join(', ') },
    ...said.map(([term, value]) => ({ name: words.terms[term], value: value ?? '' })),
    // As text: an address in a file that someone sent is no link to press
    { name: words.license, value: terms.license ?? '' },
  ].filter(({ value }) => value !== '');
}
