/** The words of QrCode and Barcode. They are part of `Words` (./words.ts). */
export type CodeWords = {
  /** The name of the picture for screen readers. */
  qrCode: string;
  barcode: (value: string) => string;
  /** Why there is no code, and what to do next. */
  codeEmpty: string;
  codeCharacters: string;
  codeLength: string;
  codeCheckDigit: string;
  codeTooLong: string;
};

export const enCodes: CodeWords = {
  qrCode: 'QR code',
  barcode: (value) => `Barcode ${value}`,
  codeEmpty: 'There is nothing to make a code of yet.',
  codeCharacters: 'This kind of barcode does not have all of these characters.',
  codeLength: 'This kind of barcode takes another number of digits.',
  codeCheckDigit: 'The last digit does not match the others. Check the number.',
  codeTooLong: 'The text is too long for one code. Make it shorter.',
};

export const jaCodes: CodeWords = {
  qrCode: 'QRコード',
  barcode: (value) => `バーコード ${value}`,
  codeEmpty: 'コードにする内容がまだありません。',
  codeCharacters: 'この種類のバーコードでは使えない文字があります。',
  codeLength: '桁数がこの種類のバーコードに合っていません。',
  codeCheckDigit: '最後の数字がほかの数字と合いません。番号を確かめてください。',
  codeTooLong: '長すぎて 1 つのコードに入りません。短くしてください。',
};

export const zhHansCodes: CodeWords = {
  qrCode: '二维码',
  barcode: (value) => `条形码 ${value}`,
  codeEmpty: '还没有可以生成代码的内容。',
  codeCharacters: '其中有这种条形码不支持的字符。',
  codeLength: '位数不符合这种条形码的要求。',
  codeCheckDigit: '最后一位数字与其他数字不符。请检查号码。',
  codeTooLong: '内容太长，一个代码放不下。请缩短。',
};
