'use client';
import dynamic from 'next/dynamic';

const Chart = dynamic(() => import('@ui/Chart').then((m) => m.Chart), {
  ssr: false,
  loading: () => <p>loading</p>,
});
export function Lazy() {
  return <Chart />;
}
