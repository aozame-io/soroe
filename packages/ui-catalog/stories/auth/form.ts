/** What the sign-in screens share that is not a component: reading a form, and their types. */
import type { ReactNode } from '#jsx';

/** The event of a form that is sent, as React, Preact and hono/jsx all give it. */
export type Sent = { preventDefault: () => void; currentTarget: unknown };

/** The fields of the form by `name`, trimmed, except passwords and codes that are sent as typed. */
export function valuesOf(event: Sent): Record<string, string> {
  event.preventDefault();
  const form = event.currentTarget;
  const values: Record<string, string> = {};
  if (!(form instanceof HTMLFormElement)) return values;
  new FormData(form).forEach((value, name) => {
    if (typeof value === 'string') values[name] = /password/iu.test(name) ? value : value.trim();
  });
  return values;
}

/** What is wrong with a field, by its `name`. Say what to do, not only that it is wrong. */
export type Mistakes = Readonly<Record<string, string | undefined>>;

/**
 * Another service that signs the user in. The drawing is the app's own to give: the logos of such
 * services have rules of their own, and none comes with Soroe UI.
 */
export type Provider = {
  id: string;
  /** The whole text of the button, so that it can be translated as one sentence. */
  label: string;
  icon?: ReactNode;
};

/** `a•••@example.com`: enough to know the address again, not enough to learn it from the screen. */
export function masked(email: string): string {
  const at = email.indexOf('@');
  return at < 1 ? email : `${email.slice(0, 1)}•••${email.slice(at)}`;
}
