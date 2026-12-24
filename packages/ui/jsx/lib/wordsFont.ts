/** The words of the font viewer. They are part of `Words` (./words.ts). */
export type FontWords = {
  /** The three views, and the name of the row that switches them. */
  fontViews: string;
  fontSample: string;
  fontCharacters: string;
  fontDetails: string;
  /** The field with the text that is drawn. */
  fontText: string;
  /** What stands in it at first: every letter once, where the language has such a sentence. */
  fontPangram: string;
  fontSize: string;
  /** The list of styles of a variable font, and what it says when none of them is on. */
  fontStyles: string;
  fontOwnStyle: string;
  /** The names of the axes that every font has in common, by their tags. */
  fontAxes: Readonly<Record<string, string>>;
  /** What the text has and the font has not: another font draws these. */
  fontLacks: (characters: string) => string;
  /** The parts the characters are in, and the field that looks for one. */
  fontScript: string;
  fontAllScripts: string;
  fontSymbols: string;
  fontOtherScripts: string;
  fontFind: string;
  fontPage: (page: number, count: number) => string;
  fontCode: string;
  /** The rows of the details. */
  fontFamily: string;
  fontStyle: string;
  fontVersion: string;
  fontDesigner: string;
  fontMaker: string;
  fontCopyright: string;
  fontLicense: string;
  fontFormat: string;
  fontGlyphs: string;
  fontFeatures: string;
  /** In place of the characters and the details of a file that was not looked into. */
  fontUnread: string;
  /** The place of a comment that is about no single character. */
  fontWhole: string;
  fontErrors: Readonly<Record<'missing' | 'network' | 'invalid', string>>;
};

export const enFont: FontWords = {
  fontViews: 'Views of the font',
  fontSample: 'Sample',
  fontCharacters: 'Characters',
  fontDetails: 'Details',
  fontText: 'Sample text',
  fontPangram: 'The quick brown fox jumps over the lazy dog. 0123456789',
  fontSize: 'Size',
  fontStyles: 'Style',
  fontOwnStyle: 'Custom',
  fontAxes: {
    wght: 'Weight',
    wdth: 'Width',
    slnt: 'Slant',
    ital: 'Italic',
    opsz: 'Optical size',
  },
  fontLacks: (characters) => `Not in this font: ${characters}`,
  fontScript: 'Script',
  fontAllScripts: 'All characters',
  fontSymbols: 'Digits and symbols',
  fontOtherScripts: 'Other scripts',
  fontFind: 'Character or code',
  fontPage: (page, count) => `Page ${String(page)} of ${String(count)}`,
  fontCode: 'Code',
  fontFamily: 'Family',
  fontStyle: 'Style',
  fontVersion: 'Version',
  fontDesigner: 'Designer',
  fontMaker: 'Maker',
  fontCopyright: 'Copyright',
  fontLicense: 'License',
  fontFormat: 'Format',
  fontGlyphs: 'Glyphs',
  fontFeatures: 'Features',
  fontUnread: 'This browser cannot look into a WOFF2 file. The sample still shows the font.',
  fontWhole: 'Whole font',
  fontErrors: {
    missing: 'The font was not found.',
    network: 'The font could not be loaded. Check the connection and try again.',
    invalid: 'This file is not a font, or it is damaged.',
  },
};

export const jaFont: FontWords = {
  fontViews: 'フォントの表示',
  fontSample: '見本',
  fontCharacters: '文字',
  fontDetails: '詳細',
  fontText: '見本の文字',
  fontPangram: 'いろはにほへと ちりぬるを 永遠の夏、東京の空。 Aa 0123456789',
  fontSize: 'サイズ',
  fontStyles: 'スタイル',
  fontOwnStyle: 'カスタム',
  fontAxes: {
    wght: '太さ',
    wdth: '幅',
    slnt: '傾き',
    ital: 'イタリック',
    opsz: 'オプティカルサイズ',
  },
  fontLacks: (characters) => `このフォントに無い文字: ${characters}`,
  fontScript: '文字の種類',
  fontAllScripts: 'すべての文字',
  fontSymbols: '数字と記号',
  fontOtherScripts: 'そのほかの文字',
  fontFind: '文字かコード',
  fontPage: (page, count) => `${String(count)} ページ中 ${String(page)} ページ目`,
  fontCode: 'コード',
  fontFamily: 'ファミリー',
  fontStyle: 'スタイル',
  fontVersion: 'バージョン',
  fontDesigner: 'デザイナー',
  fontMaker: '制作元',
  fontCopyright: '著作権',
  fontLicense: 'ライセンス',
  fontFormat: '形式',
  fontGlyphs: 'グリフの数',
  fontFeatures: '機能',
  fontUnread: 'このブラウザーでは WOFF2 の中身を調べられません。見本は表示できます。',
  fontWhole: 'フォント全体',
  fontErrors: {
    missing: 'フォントが見つかりません。',
    network: 'フォントを読み込めませんでした。接続を確かめて、もう一度試してください。',
    invalid: 'このファイルはフォントではないか、壊れています。',
  },
};

export const zhHansFont: FontWords = {
  fontViews: '字体的视图',
  fontSample: '示例',
  fontCharacters: '字符',
  fontDetails: '详细信息',
  fontText: '示例文字',
  fontPangram: '天地玄黄，宇宙洪荒。日月盈昃，辰宿列张。 Aa 0123456789',
  fontSize: '字号',
  fontStyles: '样式',
  fontOwnStyle: '自定义',
  fontAxes: {
    wght: '字重',
    wdth: '字宽',
    slnt: '倾斜',
    ital: '斜体',
    opsz: '视觉字号',
  },
  fontLacks: (characters) => `此字体中没有：${characters}`,
  fontScript: '文字种类',
  fontAllScripts: '全部字符',
  fontSymbols: '数字和符号',
  fontOtherScripts: '其他文字',
  fontFind: '字符或编码',
  fontPage: (page, count) => `第 ${String(page)} 页，共 ${String(count)} 页`,
  fontCode: '编码',
  fontFamily: '字体家族',
  fontStyle: '样式',
  fontVersion: '版本',
  fontDesigner: '设计师',
  fontMaker: '制作方',
  fontCopyright: '版权',
  fontLicense: '许可证',
  fontFormat: '格式',
  fontGlyphs: '字形数量',
  fontFeatures: '特性',
  fontUnread: '此浏览器无法查看 WOFF2 文件的内容，但示例仍可显示。',
  fontWhole: '整个字体',
  fontErrors: {
    missing: '未找到字体。',
    network: '无法加载字体。请检查网络连接后重试。',
    invalid: '此文件不是字体，或已损坏。',
  },
};
