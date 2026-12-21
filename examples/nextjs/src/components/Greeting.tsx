import { cookies } from 'next/headers';

/** サーバーコンポーネント（async）。cookie の名前で挨拶する */
export async function Greeting({ fallback = 'ゲスト' }: { fallback?: string }) {
  const jar = await cookies();
  const name = jar.get('name')?.value ?? fallback;
  return <p className="text-lg">ようこそ、{name}さん</p>;
}
