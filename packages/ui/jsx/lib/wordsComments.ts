/** The words of the comments on a file. They are part of `Words` (./words.ts). */
export type CommentWords = {
  /** The name of the list, and of the button that shows it. */
  comments: string;
  /** The same button while some are open: `3 open comments`. */
  commentCount: (count: number) => string;
  /** The button in the list that starts one, and the one beside selected text. */
  commentAdd: string;
  commentOn: string;
  /** The field of a new one, and its button. */
  commentNew: string;
  commentSend: string;
  /** The field of a reply, and its button. */
  commentReply: string;
  commentResolve: string;
  commentReopen: string;
  /** The menu of a text of one's own, and what is in it. */
  commentActions: string;
  commentEdit: string;
  commentSave: string;
  commentDelete: string;
  commentDeleteAsk: string;
  /** Beside the time of a text that was changed. */
  commentEdited: string;
  /** Which are listed: the open or the resolved ones. */
  commentsShown: string;
  commentsOpen: string;
  commentsResolved: string;
  commentsNone: string;
  /** Over a comment whose place is gone from the file. */
  commentLost: string;
  commentFailed: string;
  /** Said once it is done. */
  commentAdded: string;
  commentDeleted: string;
  commentIsResolved: string;
  commentIsOpen: string;
  /** The name of a mark in the file. */
  commentBy: (name: string, text: string) => string;
  /** The list of people that `@` opens. */
  commentPeople: string;
};

export const enComments: CommentWords = {
  comments: 'Comments',
  commentCount: (count) => (count === 1 ? '1 open comment' : `${String(count)} open comments`),
  commentAdd: 'Add a comment',
  commentOn: 'Comment',
  commentNew: 'New comment',
  commentSend: 'Comment',
  commentReply: 'Reply',
  commentResolve: 'Resolve',
  commentReopen: 'Open again',
  commentActions: 'Edit or delete',
  commentEdit: 'Edit',
  commentSave: 'Save',
  commentDelete: 'Delete',
  commentDeleteAsk: 'Delete this comment?',
  commentEdited: 'edited',
  commentsShown: 'Comments to show',
  commentsOpen: 'Open',
  commentsResolved: 'Resolved',
  commentsNone: 'No comments yet',
  commentLost: 'What this was about is no longer in the file.',
  commentFailed: 'That did not work. Please try again.',
  commentAdded: 'Comment added',
  commentDeleted: 'Comment deleted',
  commentIsResolved: 'Comment resolved',
  commentIsOpen: 'Comment opened again',
  commentBy: (name, text) => `Comment by ${name}: ${text}`,
  commentPeople: 'People to mention',
};

export const jaComments: CommentWords = {
  comments: 'コメント',
  commentCount: (count) => `未解決のコメント ${String(count)} 件`,
  commentAdd: 'コメントを追加',
  commentOn: 'コメント',
  commentNew: '新しいコメント',
  commentSend: 'コメントする',
  commentReply: '返信',
  commentResolve: '解決にする',
  commentReopen: '未解決に戻す',
  commentActions: '編集と削除',
  commentEdit: '編集',
  commentSave: '保存',
  commentDelete: '削除',
  commentDeleteAsk: 'このコメントを削除しますか？',
  commentEdited: '編集済み',
  commentsShown: '表示するコメント',
  commentsOpen: '未解決',
  commentsResolved: '解決済み',
  commentsNone: 'コメントはまだありません',
  commentLost: 'コメントを付けた部分は、今のファイルにはありません。',
  commentFailed: 'うまくいきませんでした。もう一度試してください。',
  commentAdded: 'コメントを追加しました',
  commentDeleted: 'コメントを削除しました',
  commentIsResolved: 'コメントを解決にしました',
  commentIsOpen: 'コメントを未解決に戻しました',
  commentBy: (name, text) => `${name}のコメント: ${text}`,
  commentPeople: 'メンションする人',
};

export const zhHansComments: CommentWords = {
  comments: '评论',
  commentCount: (count) => `${String(count)} 条未解决的评论`,
  commentAdd: '添加评论',
  commentOn: '评论',
  commentNew: '新评论',
  commentSend: '发表评论',
  commentReply: '回复',
  commentResolve: '标为已解决',
  commentReopen: '重新打开',
  commentActions: '编辑或删除',
  commentEdit: '编辑',
  commentSave: '保存',
  commentDelete: '删除',
  commentDeleteAsk: '要删除这条评论吗？',
  commentEdited: '已编辑',
  commentsShown: '要显示的评论',
  commentsOpen: '未解决',
  commentsResolved: '已解决',
  commentsNone: '还没有评论',
  commentLost: '评论所指的内容已不在当前文件中。',
  commentFailed: '操作失败，请重试。',
  commentAdded: '评论已添加',
  commentDeleted: '评论已删除',
  commentIsResolved: '评论已标为已解决',
  commentIsOpen: '评论已重新打开',
  commentBy: (name, text) => `${name} 的评论：${text}`,
  commentPeople: '要提及的人',
};
