import { useState } from 'react';

/** Astro のページに `client:load` で載せるアイランド（React）。カタログでは React のレンダラーで動く */
export function LikeButton({
  initial = 0,
  onLike,
}: {
  initial?: number;
  onLike?: (n: number) => void;
}) {
  const [count, setCount] = useState(initial);
  return (
    <button
      type="button"
      onClick={() => {
        setCount(count + 1);
        onLike?.(count + 1);
      }}
    >
      いいね {count}
    </button>
  );
}
