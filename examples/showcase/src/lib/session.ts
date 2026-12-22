export type Role = 'manager' | 'staff';

/** Who is signed in. The real one reads a cookie, which the catalog does not have. */
export function currentRole(): Role {
  return document.cookie.includes('role=manager') ? 'manager' : 'staff';
}
