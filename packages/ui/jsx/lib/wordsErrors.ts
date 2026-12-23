/** What `ErrorPage` says for each kind of error, when the app gives no words of its own. */
import type { ErrorKind } from '../../src/errorArt';

export type ErrorWords = Record<ErrorKind, { title: string; text: string }>;

export const errorsEn: ErrorWords = {
  notFound: {
    title: 'Page not found',
    text: 'The address may be wrong, or the page has moved or been removed.',
  },
  forbidden: {
    title: 'You do not have access',
    text: 'Ask the owner of this page for access, or sign in with another account.',
  },
  signedOut: {
    title: 'You have been signed out',
    text: 'Sign in again to go on where you were.',
  },
  serverError: {
    title: 'Something went wrong on our side',
    text: 'It is not something you did. Try again in a moment.',
  },
  maintenance: {
    title: 'Down for maintenance',
    text: 'We are working on it. Please come back in a while.',
  },
  offline: { title: 'You are offline', text: 'Check your connection, then try again.' },
  busy: {
    title: 'A lot of people are here right now',
    text: 'Wait a moment, then try again.',
  },
  loadFailed: {
    title: 'This could not be loaded',
    text: 'Try again. If it keeps failing, check your connection.',
  },
};

export const errorsJa: ErrorWords = {
  notFound: {
    title: 'ページが見つかりません',
    text: 'アドレスが違うか、ページが移動または削除された可能性があります。',
  },
  forbidden: {
    title: 'このページを見る権限がありません',
    text: 'ページの持ち主に権限を頼むか、別のアカウントでサインインしてください。',
  },
  signedOut: {
    title: 'サインアウトしました',
    text: 'もう一度サインインすると、続きから始められます。',
  },
  serverError: {
    title: 'サーバーで問題が起きました',
    text: 'あなたの操作が原因ではありません。少し待ってから、もう一度お試しください。',
  },
  maintenance: {
    title: 'メンテナンス中です',
    text: 'ただいま作業中です。しばらくしてから、もう一度お越しください。',
  },
  offline: {
    title: 'インターネットにつながっていません',
    text: '接続を確かめてから、もう一度お試しください。',
  },
  busy: {
    title: 'ただいま混み合っています',
    text: '少し待ってから、もう一度お試しください。',
  },
  loadFailed: {
    title: '読み込めませんでした',
    text: 'もう一度お試しください。続くときは、接続を確かめてください。',
  },
};

export const errorsZhHans: ErrorWords = {
  notFound: { title: '找不到页面', text: '地址可能有误，或者页面已被移动或删除。' },
  forbidden: {
    title: '您没有访问权限',
    text: '请向页面的所有者申请权限，或使用其他账号登录。',
  },
  signedOut: { title: '您已退出登录', text: '重新登录后，可以从刚才的地方继续。' },
  serverError: { title: '服务器出了问题', text: '这不是您的操作造成的。请稍后再试。' },
  maintenance: { title: '正在维护', text: '我们正在处理，请稍后再来。' },
  offline: { title: '未连接到网络', text: '请检查网络连接，然后重试。' },
  busy: { title: '当前访问人数较多', text: '请稍等片刻，然后重试。' },
  loadFailed: { title: '加载失败', text: '请重试。如果仍然失败，请检查网络连接。' },
};
