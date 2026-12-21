/** Reads the signed-in user from a cookie. Stories mock this module. */
export function getCurrentUser(): { name: string } | undefined {
  const match = /(?:^|;\s*)user=([^;]+)/u.exec(document.cookie);
  return match?.[1] === undefined ? undefined : { name: decodeURIComponent(match[1]) };
}
