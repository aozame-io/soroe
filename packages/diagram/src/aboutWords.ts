/** The words for links and data, in each language. */
export type AboutWords = {
  /** The title over a link, a tooltip and data. */
  about: string;
  /** What a link goes to, where there is more than one page. */
  linkTo: string;
  linkAddress: string;
  link: string;
  openLink: string;
  /** Below a link that is never opened. */
  linkRefused: string;
  tooltip: string;
  data: string;
  /** The name of a value that is added. */
  dataName: string;
  addData: string;
  removeData: (name: string) => string;
  /** Below a name that cannot be added. */
  dataRefused: string;
  placeholders: string;
  /** Said after what is chosen. */
  hasLink: string;
};

export const ABOUT_WORDS: Readonly<Record<'en' | 'ja' | 'zh', AboutWords>> = {
  en: {
    about: 'Link and data',
    linkTo: 'Link to',
    linkAddress: 'An address',
    link: 'Link',
    openLink: 'Open the link',
    linkRefused: 'Only http, https and mailto links can be opened.',
    tooltip: 'Tooltip',
    data: 'Data',
    dataName: 'Name of the new value',
    addData: 'Add a value',
    removeData: (name) => `Delete ${name}`,
    dataRefused: 'A name is new, begins with a letter, and has no spaces.',
    placeholders: 'Fill in %name% in the text',
    hasLink: 'has a link',
  },
  ja: {
    about: 'リンクとデータ',
    linkTo: 'リンク先',
    linkAddress: 'アドレス',
    link: 'リンク',
    openLink: 'リンクを開く',
    linkRefused: '開けるのは http・https・mailto のリンクだけです。',
    tooltip: 'ツールチップ',
    data: 'データ',
    dataName: '新しい値の名前',
    addData: '値を追加',
    removeData: (name) => `${name}を削除`,
    dataRefused: '名前は文字で始め、空白を入れず、ほかと重ならないようにしてください。',
    placeholders: '文字の %名前% にデータを入れる',
    hasLink: 'リンクあり',
  },
  zh: {
    about: '链接和数据',
    linkTo: '链接到',
    linkAddress: '地址',
    link: '链接',
    openLink: '打开链接',
    linkRefused: '只能打开 http、https 和 mailto 链接。',
    tooltip: '提示文字',
    data: '数据',
    dataName: '新值的名称',
    addData: '添加值',
    removeData: (name) => `删除 ${name}`,
    dataRefused: '名称须以字母或汉字开头，不含空格，且不能重复。',
    placeholders: '用数据填充文字中的 %名称%',
    hasLink: '有链接',
  },
};
