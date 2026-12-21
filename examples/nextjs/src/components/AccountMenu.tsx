import Link from 'next/link';

import { Greeting } from './Greeting';

/** 普通のコンポーネントの中に async のサーバーコンポーネント（Greeting）がある */
export function AccountMenu() {
  return (
    <nav aria-label="アカウント" className="flex items-center gap-4">
      <Greeting />
      <Link href="/account">設定</Link>
    </nav>
  );
}
