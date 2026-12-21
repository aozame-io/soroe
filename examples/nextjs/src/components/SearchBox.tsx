'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';

/** 検索語を URL（`?q=`）に載せて商品一覧へ移る。Tailwind のクラスで書いた部品 */
export function SearchBox({ placeholder = '商品を探す' }: { placeholder?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };
  return (
    <form role="search" onSubmit={submit} className="flex max-w-md gap-2">
      <label className="sr-only" htmlFor="search-q">
        検索語
      </label>
      <input
        id="search-q"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="flex-1 rounded-md border border-gray-300 px-3 py-2"
      />
      <button type="submit" className="bg-brand rounded-md px-4 py-2 font-bold text-white">
        検索
      </button>
    </form>
  );
}
