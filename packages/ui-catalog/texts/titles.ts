/**
 * What the groups and pages of the sidebar are called in Japanese and Chinese. The names of stories are
 * in labels.ts.
 */
/** Parts of titles: groups and pages. */
export const TITLES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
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
    'Change the look': '改变外观',
    Components: '组件',
    Charts: '图表',
    PDF: 'PDF',
  },
};
