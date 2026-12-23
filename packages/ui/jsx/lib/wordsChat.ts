/** The words of the parts of a chat. They are part of `Words` (./words.ts). */
export type ChatWords = {
  send: string;
  /** The button that ends a reply that is still coming in. */
  stop: string;
  attach: string;
  attached: string;
  /** The button that shows after scrolling away from the end, while more comes in. */
  latest: string;
  /** Said once when a reply starts to come in: `Soroe is writing`. */
  writing: (name: string) => string;
  /** A message of the person that is on its way, and the button for one that did not get there. */
  sending: string;
  retry: string;
};

export const enChat: ChatWords = {
  send: 'Send',
  stop: 'Stop',
  attach: 'Attach files',
  attached: 'Attached files',
  latest: 'Go to the latest',
  writing: (name) => `${name} is writing`,
  sending: 'Sending',
  retry: 'Try again',
};

export const jaChat: ChatWords = {
  send: '送信',
  stop: '止める',
  attach: 'ファイルを添付',
  attached: '添付したファイル',
  latest: '最新のメッセージへ',
  writing: (name) => `${name}が書いています`,
  sending: '送信中',
  retry: 'やり直す',
};

export const zhHansChat: ChatWords = {
  send: '发送',
  stop: '停止',
  attach: '添加附件',
  attached: '已添加的附件',
  latest: '跳到最新消息',
  writing: (name) => `${name}正在输入`,
  sending: '发送中',
  retry: '重试',
};
