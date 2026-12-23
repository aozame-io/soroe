import { useState } from 'react';
export function ReactCounter({ start = 0 }: { start?: number }) {
  const [n, setN] = useState(start);
  return (
    <button className="react-counter" onClick={() => setN(n + 1)}>
      react {n}
    </button>
  );
}
