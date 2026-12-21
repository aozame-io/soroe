import { getCurrentUser } from '../lib/session';

/** Greets the signed-in user. */
export function Greeting() {
  const user = getCurrentUser();
  return <p>{user === undefined ? 'Hello, guest' : `Hello, ${user.name}`}</p>;
}
