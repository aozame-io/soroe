/** The signed-in user's id. Automocked in the catalog (`sb.mock` in the preview file). */
export function currentUserId(): string | undefined {
  const match = /(?:^|;\s*)uid=([^;]+)/u.exec(document.cookie);
  return match?.[1];
}
