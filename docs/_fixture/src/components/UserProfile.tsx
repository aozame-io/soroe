import { useEffect, useState } from 'react';

import { fetchUser, type Profile } from '../lib/api';

export type UserProfileProps = { userId: string };

/** Loads a user from `/api/users/:id` and shows their name. */
export function UserProfile({ userId }: UserProfileProps) {
  const [user, setUser] = useState<Profile | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const load = async () => {
      try {
        setUser(await fetchUser(userId));
      } catch {
        setFailed(true);
      }
    };
    void load();
  }, [userId]);
  if (failed) return <p role="alert">Could not load the user</p>;
  if (user === undefined) return <p>Loading…</p>;
  return <h2>{user.name}</h2>;
}
