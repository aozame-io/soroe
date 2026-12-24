/** Made-up people, addresses and links for the mails in the catalog. `example.com` belongs to nobody. */
import type { Brand } from './content';
import type { MailData, MailId } from './mails';
import { maskEmail } from './safe';

export const BRAND: Brand = {
  name: 'Example App',
  url: 'https://app.example.com/',
  hosts: ['app.example.com'],
  helpUrl: 'https://app.example.com/help',
  address: 'Example Inc., 1-2-3 Example Street, Example City',
};

/** What a real app reads from its data: here one set for each language of the catalog. */
const TEXTS = {
  en: {
    locale: 'en-GB',
    device: 'Web browser on a laptop',
    place: 'Osaka, Japan',
    method: 'Authenticator app',
    team: 'Design team',
    role: 'an editor',
    plan: 'Team',
    card: 'Card ending in 4242',
  },
  ja: {
    locale: 'ja-JP',
    device: 'ノートパソコンのブラウザー',
    place: '日本、大阪',
    method: '認証アプリ',
    team: 'デザインチーム',
    role: '編集者',
    plan: 'チーム',
    card: '末尾が 4242 のカード',
  },
  zh: {
    locale: 'zh-CN',
    device: '笔记本电脑上的浏览器',
    place: '日本大阪',
    method: '身份验证器应用',
    team: '设计团队',
    role: '编辑者',
    plan: '团队',
    card: '尾号为 4242 的卡',
  },
} as const;

export type Language = keyof typeof TEXTS;
export const isLanguage = (value: string): value is Language => value in TEXTS;

const NOW = new Date('2026-12-24T00:30:00Z');
const DAY = 24 * 60 * 60 * 1000;
const LINK = 'https://app.example.com';

/** The data of every mail, with dates, times and money written as this language writes them. */
export function sampleData(language: Language): { [Id in MailId]: MailData<Id> } {
  const t = TEXTS[language];
  const zone = { timeZone: 'Asia/Tokyo' } as const;
  // A time without its zone is a guess for whoever reads it somewhere else
  const time = new Intl.DateTimeFormat(t.locale, {
    ...zone,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  const day = new Intl.DateTimeFormat(t.locale, { ...zone, dateStyle: 'long' });
  const yen = new Intl.NumberFormat(t.locale, { style: 'currency', currency: 'JPY' });
  const email = 'aoi@example.com';
  const at = { when: time.format(NOW), device: t.device, place: t.place };
  const later = (days: number): string => day.format(new Date(NOW.getTime() + days * DAY));
  const security = `${LINK}/settings/security`;
  const billing = `${LINK}/settings/billing`;
  const paying = { email, plan: t.plan, amount: yen.format(1200), method: t.card };
  return {
    verifyEmail: { email, url: `${LINK}/verify?token=example`, hours: 24 },
    signInCode: { email, code: '482913', minutes: 10, securityUrl: security },
    resetPassword: { email, url: `${LINK}/reset?token=example`, hours: 1 },
    passwordChanged: { email, ...at, url: `${LINK}/reset` },
    newSignIn: { email, ...at, url: `${security}/devices` },
    twoStepOn: { email, method: t.method, url: security },
    twoStepOff: { email, ...at, url: security },
    invite: {
      email,
      inviter: 'Ben Okafor',
      inviterEmail: 'ben@example.com',
      team: t.team,
      role: t.role,
      url: `${LINK}/invite?token=example`,
      days: 7,
    },
    changeEmail: { email: 'aoi@example.org', url: `${LINK}/email?token=example`, hours: 24 },
    emailChanged: {
      email,
      ...at,
      // The old address may belong to somebody else by now: it does not learn the new one
      newEmail: maskEmail('aoi@example.org'),
      url: `${LINK}/email/undo?token=example`,
      days: 7,
    },
    deleteScheduled: { email, date: later(14), url: `${LINK}/settings/account` },
    deleted: { email },
    welcome: { email, name: 'Aoi', url: LINK, securityUrl: security },
    paymentFailed: { ...paying, date: later(3), url: billing },
    receipt: {
      ...paying,
      number: 'R-2026-001042',
      paid: day.format(NOW),
      period: day.formatRange(NOW, new Date(NOW.getTime() + 30 * DAY)),
      url: `${billing}/receipts`,
    },
  };
}
