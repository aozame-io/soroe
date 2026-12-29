/** The app's mark, after Soroe's own: a tall part and a round one, side by side on a shelf. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 16 16" aria-hidden="true">
      <rect className="mark__tile" width="16" height="16" rx="4" />
      <rect x="3" y="3" width="4" height="7" rx="0.75" />
      <circle cx="10.5" cy="7.5" r="2.5" opacity="0.65" />
      <rect x="3" y="11" width="10" height="2" rx="0.75" />
    </svg>
  );
}
