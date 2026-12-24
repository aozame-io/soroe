/**
 * What the sidebar and the headings of the docs pages say in Japanese and Chinese. Names of components
 * are names in the code, and stay as they are.
 */
import { ASSISTANT_JA, ASSISTANT_ZH } from './labelsAssistant';
import { BUSY_JA, BUSY_ZH } from './labelsBusy';
import { CALCULATOR_JA, CALCULATOR_ZH } from './labelsCalculator';
import { CARDS_JA, CARDS_ZH } from './labelsCards';
import { CODE_JA, CODE_ZH } from './labelsCode';
import { CODES_JA, CODES_ZH } from './labelsCodes';
import { COMMENTS_JA, COMMENTS_ZH } from './labelsComments';
import { DASHBOARD_JA, DASHBOARD_ZH } from './labelsDashboard';
import { DEVICE_JA, DEVICE_ZH } from './labelsDevice';
import { DIAGRAM_JA, DIAGRAM_ZH } from './labelsDiagram';
import { DICE_JA, DICE_ZH } from './labelsDice';
import { DRAG_JA, DRAG_ZH } from './labelsDrag';
import { DRAW_JA, DRAW_ZH } from './labelsDraw';
import { EVENTS_JA, EVENTS_ZH } from './labelsEvents';
import { FILES_JA, FILES_ZH } from './labelsFiles';
import { GUIDE_JA, GUIDE_ZH } from './labelsGuide';
import { ICONS_JA, ICONS_ZH } from './labelsIcons';
import { NAMES_JA } from './labelsJa';
import { MAPS_JA, MAPS_ZH } from './labelsMaps';
import { MEDIA_JA, MEDIA_ZH } from './labelsMedia';
import { MESSAGES_JA, MESSAGES_ZH } from './labelsMessages';
import { MODEL_JA, MODEL_ZH } from './labelsModel';
import { PHONE_JA, PHONE_ZH } from './labelsPhone';
import { RUNNER_JA, RUNNER_ZH } from './labelsRunner';
import { SHARE_JA, SHARE_ZH } from './labelsShare';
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
    'Card wallet': 'カード入れ',
    'Small app': '小さいアプリ',
    'Manage a team': 'チームの管理',
    'File storage': 'ファイルの保管',
    'Shop overview': '店のダッシュボード',
    'Messaging app': 'メッセージアプリ',
    'Installable app': 'インストールできるアプリ',
    'Sign in': 'ログイン',
    'Sign up': '新規登録',
    'Two-step verification': '2 段階認証',
    'Company sign-in': '会社のログイン（SSO）',
    'Password reset': 'パスワードの再設定',
    'Accounts and sessions': 'アカウントの選択とセッション',
    'Account settings': 'アカウントの設定',
    'Account emails': 'アカウントのメール',
    'Change the look': '見た目を変える',
    Components: '部品',
    Charts: 'チャート',
    Code: 'コード',
    Diagrams: '図',
    PDF: 'PDF',
    '3D': '3D',
    Office: 'Excel と Word',
    Maps: '地図',
    'States and provinces': '州や省',
  },
  zh: {
    Welcome: '欢迎',
    Icons: '图标',
    'Design system': '设计系统',
    'All components': '组件一览',
    Tokens: '设计令牌',
    Accessibility: '无障碍',
    Examples: '示例',
    'Card wallet': '卡包',
    'Small app': '小型应用',
    'Manage a team': '团队管理',
    'File storage': '文件存储',
    'Shop overview': '商店仪表板',
    'Messaging app': '消息应用',
    'Installable app': '可安装的应用',
    'Sign in': '登录',
    'Sign up': '注册',
    'Two-step verification': '两步验证',
    'Company sign-in': '公司登录（SSO）',
    'Password reset': '重置密码',
    'Accounts and sessions': '账号选择与会话',
    'Account settings': '账号设置',
    'Account emails': '账号邮件',
    'Change the look': '改变外观',
    Components: '组件',
    Charts: '图表',
    Code: '代码',
    Diagrams: '绘图',
    PDF: 'PDF',
    '3D': '3D',
    Office: 'Excel 和 Word',
    Maps: '地图',
    'States and provinces': '州和省',
  },
};

/** Names of stories. */
export const NAMES: Readonly<Record<string, Words>> = {
  ja: {
    ...NAMES_JA,
    ...MAPS_JA,
    ...MEDIA_JA,
    ...MESSAGES_JA,
    ...DASHBOARD_JA,
    ...DEVICE_JA,
    ...DICE_JA,
    ...GUIDE_JA,
    ...ICONS_JA,
    ...BUSY_JA,
    ...CALCULATOR_JA,
    ...MODEL_JA,
    ...CARDS_JA,
    ...CODE_JA,
    ...CODES_JA,
    ...RUNNER_JA,
    ...COMMENTS_JA,
    ...DIAGRAM_JA,
    ...DRAG_JA,
    ...DRAW_JA,
    ...EVENTS_JA,
    ...FILES_JA,
    ...PHONE_JA,
    ...ASSISTANT_JA,
    ...SHARE_JA,
  },
  zh: {
    ...NAMES_ZH,
    ...MAPS_ZH,
    ...MEDIA_ZH,
    ...MESSAGES_ZH,
    ...DASHBOARD_ZH,
    ...DEVICE_ZH,
    ...DICE_ZH,
    ...GUIDE_ZH,
    ...ICONS_ZH,
    ...BUSY_ZH,
    ...CALCULATOR_ZH,
    ...MODEL_ZH,
    ...CARDS_ZH,
    ...CODE_ZH,
    ...CODES_ZH,
    ...RUNNER_ZH,
    ...COMMENTS_ZH,
    ...DIAGRAM_ZH,
    ...DRAG_ZH,
    ...DRAW_ZH,
    ...EVENTS_ZH,
    ...FILES_ZH,
    ...PHONE_ZH,
    ...ASSISTANT_ZH,
    ...SHARE_ZH,
  },
};
