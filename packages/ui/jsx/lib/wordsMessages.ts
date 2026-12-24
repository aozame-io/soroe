/** The words of what people need to talk with each other. They are part of `Words` (./words.ts). */
export type MessagesWords = {
  /** ConversationList: `3 unread`, and what an icon in a row says. */
  unread: (count: number) => string;
  mentioned: string;
  pinned: string;
  muted: string;
  online: string;
  draft: string;
  /** Who is writing now. `names` is a list already: `Ada and Grace`. */
  typing: (names: string, count: number) => string;
  /** The same where there is no room for all of the names. */
  typingMany: (count: number) => string;
  /** In a list of conversations, where the row says who. */
  typingNow: string;
  /** ChatReceipt */
  sent: string;
  delivered: string;
  read: string;
  readBy: (count: number) => string;
  /** ChatReactions: `👍, 3 people`, with who they are where that is known. */
  reacted: (emoji: string, count: number) => string;
  react: string;
  /** ChatQuote */
  replyTo: (name: string) => string;
  dropReply: string;
  /** ChatReplies */
  replies: (count: number) => string;
};

const people = (count: number): string => (count === 1 ? '1 person' : `${String(count)} people`);

export const enMessages: MessagesWords = {
  unread: (count) => `${String(count)} unread`,
  mentioned: 'You were mentioned',
  pinned: 'Pinned',
  muted: 'Muted',
  online: 'Online',
  draft: 'Draft',
  typing: (names, count) => `${names} ${count === 1 ? 'is' : 'are'} writing`,
  typingMany: (count) => `${people(count)} are writing`,
  typingNow: 'Writing…',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  readBy: (count) => `Read by ${String(count)}`,
  reacted: (emoji, count) => `${emoji}, ${people(count)}`,
  react: 'Add a reaction',
  replyTo: (name) => `Reply to ${name}`,
  dropReply: 'Cancel the reply',
  replies: (count) => (count === 1 ? '1 reply' : `${String(count)} replies`),
};

export const jaMessages: MessagesWords = {
  unread: (count) => `未読 ${String(count)} 件`,
  mentioned: 'あなたへのメンションあり',
  pinned: 'ピン留め',
  muted: '通知オフ',
  online: 'オンライン',
  draft: '下書き',
  typing: (names) => `${names}が入力中`,
  typingMany: (count) => `${String(count)} 人が入力中`,
  typingNow: '入力中…',
  sent: '送信済み',
  delivered: '配信済み',
  read: '既読',
  readBy: (count) => `既読 ${String(count)}`,
  reacted: (emoji, count) => `${emoji}、${String(count)} 人`,
  react: 'リアクションを付ける',
  replyTo: (name) => `${name}への返信`,
  dropReply: '返信をやめる',
  replies: (count) => `${String(count)} 件の返信`,
};

export const zhHansMessages: MessagesWords = {
  unread: (count) => `${String(count)} 条未读`,
  mentioned: '有人提到了你',
  pinned: '已置顶',
  muted: '已静音',
  online: '在线',
  draft: '草稿',
  typing: (names) => `${names}正在输入`,
  typingMany: (count) => `${String(count)} 人正在输入`,
  typingNow: '正在输入…',
  sent: '已发送',
  delivered: '已送达',
  read: '已读',
  readBy: (count) => `${String(count)} 人已读`,
  reacted: (emoji, count) => `${emoji}，${String(count)} 人`,
  react: '添加回应',
  replyTo: (name) => `回复${name}`,
  dropReply: '取消回复',
  replies: (count) => `${String(count)} 条回复`,
};
