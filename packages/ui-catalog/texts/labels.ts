/**
 * What the sidebar and the headings of the docs pages say in Japanese and Chinese. Names of components
 * are names in the code, and stay as they are.
 */
import { NAMES_JA } from './labelsJa';
import { NAMES_ZH } from './labelsZh';

type Words = Readonly<Record<string, string>>;

/** Parts of titles: groups and pages. */
export const TITLES: Readonly<Record<string, Words>> = {
  ja: {
    Welcome: 'ようこそ',
    Icons: 'アイコン',
    'Design system': 'デザインシステム',
    'All components': '部品の一覧',
    Tokens: 'トークン',
    Accessibility: 'アクセシビリティ',
    Examples: '見本',
    'Small app': '小さいアプリ',
    'Manage a team': 'チームの管理',
    'Account emails': 'アカウントのメール',
    'Change the look': '見た目を変える',
    Components: '部品',
    Charts: 'チャート',
    PDF: 'PDF',
  },
  zh: {
    Welcome: '欢迎',
    Icons: '图标',
    'Design system': '设计系统',
    'All components': '组件一览',
    Tokens: '设计令牌',
    Accessibility: '无障碍',
    Examples: '示例',
    'Small app': '小型应用',
    'Manage a team': '团队管理',
    'Account emails': '账号邮件',
    'Change the look': '改变外观',
    Components: '组件',
    Charts: '图表',
    PDF: 'PDF',
  },
};

/** Names of stories. */
export const NAMES: Readonly<Record<string, Words>> = { ja: NAMES_JA, zh: NAMES_ZH };
