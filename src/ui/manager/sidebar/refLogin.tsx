/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * Private composed catalogs in the sidebar, as in Storybook: a catalog that answers with a `loginUrl`
 * shows a "Sign in" button, which opens that page in a window of its own. When the window closes,
 * the catalog is loaded again (Storybook reloads the whole page).
 *
 * A catalog that could not be loaded is named here too, with where it was looked for and a button
 * to try again (Storybook: "Oh no! Something went wrong loading this Storybook").
 */
import { LockIcon } from '#ui/icons';
import { Button, Link } from '#ui/jsx';

import { t } from '../../common/i18n';
import { Icon } from '../icon';
import { notify } from '../ui';
import { refFailures, refLogins } from './refs';

import s from './refLogin.module.css';

/** How often to look whether the login window was closed (another origin's window sends no event). */
const POLL_MS = 500;

function signIn(id: string, loginUrl: string, onClosed: () => void): void {
  const child = window.open(loginUrl, `soroe_auth_${id}`, 'resizable,scrollbars');
  if (child === null) {
    notify(t('The browser blocked the sign-in window. Allow pop-ups for this page.'), 4000);
    return;
  }
  const timer = setInterval(() => {
    if (!child.closed) return;
    clearInterval(timer);
    onClosed();
  }, POLL_MS);
}

/** One block for each catalog that needs a login, and for each that could not be loaded. */
export function RefLogins({ onSignedIn }: { onSignedIn: () => void }) {
  return (
    <>
      {refLogins().map(({ ref, loginUrl }) => (
        <section key={ref.id} class={s['ref-login']} aria-label={ref.title}>
          <h3>{ref.title}</h3>
          <p>{t('Sign in to browse this catalog.')}</p>
          <Button onClick={() => signIn(ref.id, loginUrl, onSignedIn)}>
            <Icon name={LockIcon} />
            {t('Sign in')}
          </Button>
        </section>
      ))}
      {refFailures().map((ref) => (
        <section key={ref.id} class={s['ref-login']} aria-label={ref.title}>
          <h3>{ref.title}</h3>
          <p>
            {t('This catalog could not be loaded.')} <Link href={ref.url}>{ref.url}</Link>
          </p>
          <Button onClick={onSignedIn}>{t('Try again')}</Button>
        </section>
      ))}
    </>
  );
}
