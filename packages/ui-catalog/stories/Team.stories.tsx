/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { TeamApp } from './teamApp';

/**
 * 2 ページの小さいアプリです。枠（`AppLayout`）、ページの移動（`navigate`）、表の中のメニュー、ダイアログの中のフォーム、
 * トーストを、CSS を書かずに組み合わせています。キーと指での操作は `e2e/uiApp.spec.ts` が本物のブラウザーで確かめます。
 */
const meta: Meta = { title: '見本/チームの管理', id: 'samples-team', component: TeamApp };
export default meta;

export const Default: StoryObj = {};
