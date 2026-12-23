import { addons } from '@soroe/soroe/manager';

import { theme } from './theme';

/** The stories keep their English titles; only what the sidebar shows is translated. */
const JAPANESE: Record<string, string> = {
  Welcome: 'はじめに',
  Components: '部品',
  Pages: '画面',
  Forms: '入力',
  Data: 'データ',
  Commerce: '商品',
  Button: 'ボタン',
  Modal: 'モーダル',
  StatusBadge: '状態バッジ',
  Tabs: 'タブ',
  TextField: '入力欄',
  Dashboard: 'ダッシュボード',
  LoginForm: 'ログイン',
  OrdersTable: '注文一覧',
  UserList: '利用者一覧',
  ProductCard: '商品カード',
};

addons.setConfig({
  theme,
  // The catalog UI itself in Japanese, whatever the browser says
  locale: 'ja',
  sidebar: { renderLabel: ({ name }) => JAPANESE[name] },
});
