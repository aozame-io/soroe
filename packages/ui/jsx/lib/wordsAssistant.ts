/** The words of the parts of a chat with an assistant. They are part of `Words` (./words.ts). */
export type AssistantWords = {
  /** The line that opens what the assistant thought: while it comes in, and after. */
  thinking: string;
  thought: string;
  /** How far a tool is. One that ended well says `done`. */
  toolRunning: string;
  toolWaiting: string;
  toolFailed: string;
  toolDenied: string;
  /** The answers to a tool that asks before it runs. */
  allow: string;
  deny: string;
  /** The line that opens the pages an answer was taken from: `3 sources`. */
  sources: (count: number) => string;
  /** The versions of one reply, and the buttons that go from one to the next. */
  replyVersions: string;
  previousVersion: string;
  nextVersion: string;
  goodReply: string;
  badReply: string;
};

export const enAssistant: AssistantWords = {
  thinking: 'Thinking',
  thought: 'Thought process',
  toolRunning: 'Running',
  toolWaiting: 'Waiting for your answer',
  toolFailed: 'Failed',
  toolDenied: 'Not run',
  allow: 'Allow',
  deny: 'Don’t allow',
  sources: (count) => (count === 1 ? '1 source' : `${count} sources`),
  replyVersions: 'Versions of this reply',
  previousVersion: 'Previous version',
  nextVersion: 'Next version',
  goodReply: 'Good reply',
  badReply: 'Bad reply',
};

export const jaAssistant: AssistantWords = {
  thinking: '考え中',
  thought: '考えたこと',
  toolRunning: '実行中',
  toolWaiting: '返事を待っています',
  toolFailed: '失敗',
  toolDenied: '実行しませんでした',
  allow: '許可する',
  deny: '許可しない',
  sources: (count) => `出典 ${count} 件`,
  replyVersions: 'この返答の版',
  previousVersion: '前の版',
  nextVersion: '次の版',
  goodReply: '良い返答',
  badReply: '良くない返答',
};

export const zhHansAssistant: AssistantWords = {
  thinking: '思考中',
  thought: '思考过程',
  toolRunning: '运行中',
  toolWaiting: '等待你的回答',
  toolFailed: '失败',
  toolDenied: '未运行',
  allow: '允许',
  deny: '不允许',
  sources: (count) => `${count} 个来源`,
  replyVersions: '此回复的版本',
  previousVersion: '上一个版本',
  nextVersion: '下一个版本',
  goodReply: '回答不错',
  badReply: '回答不好',
};
