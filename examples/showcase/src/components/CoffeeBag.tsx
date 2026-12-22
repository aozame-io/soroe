/** The picture of a bag of coffee, drawn in its color. */
export function CoffeeBag({ color }: { color: string }) {
  return (
    <svg className="bag" viewBox="0 0 160 130" aria-hidden="true">
      <circle cx="80" cy="66" r="56" fill={color} opacity="0.16" />
      <path d="M52 28h56l6 82a6 6 0 0 1-6 6H52a6 6 0 0 1-6-6z" fill={color} />
      <path d="M52 28h56l1 12H51z" fill="#000" opacity="0.18" />
      <rect x="60" y="58" width="40" height="38" rx="4" fill="#fff" opacity="0.92" />
      <ellipse cx="80" cy="77" rx="9" ry="13" fill={color} transform="rotate(28 80 77)" />
      <path d="M75 66c6 6 1 12 9 21" fill="none" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
