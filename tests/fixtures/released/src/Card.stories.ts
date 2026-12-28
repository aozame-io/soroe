type Args = { label: string; big: boolean };

/** 高さは、スクロールが揃うかを見られるだけ取る */
function render({ label, big }: Args, { globals }: { globals: Record<string, unknown> }) {
  const card = document.createElement('div');
  card.style.height = '3000px';
  card.textContent = `${label} / ${big ? 'big' : 'small'} / ${String(globals['tone'])}`;
  return card;
}

export default { title: 'Card', render, args: { label: 'Hello', big: false } };

export const Primary = {};
export const Second = { args: { label: 'Second' } };
