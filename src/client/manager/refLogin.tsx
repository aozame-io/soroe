/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * Private composed catalogs in the sidebar, as in Storybook: a catalog that answers with a `loginUrl`
 * shows a "Sign in" button, which opens that page in a window of its own. When the window closes,
 * the catalog is loaded again (Storybook reloads the whole page).
 */
import { Button, Icon } from '#ui/jsx';

import { t } from '../i18n';
import { refLogins } from './refs';
import { notify } from './ui';

import s from './refLogin.module.css';

const LOCK = {
  svg: '<rect x="3" y="7" width="10" height="7" rx="1"/><path d="M5 7V5a3 3 0 0 1 6 0v2"/>',
};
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

/** One block for each catalog that needs a login. */
export function RefLogins({ onSignedIn }: { onSignedIn: () => void }) {
  return refLogins().map(({ ref, loginUrl }) => (
    <section key={ref.id} class={s['ref-login']} aria-label={ref.title}>
      <h3>{ref.title}</h3>
      <p>{t('Sign in to browse this catalog.')}</p>
      <Button onClick={() => signIn(ref.id, loginUrl, onSignedIn)}>
        <Icon name={LOCK} />
        {t('Sign in')}
      </Button>
    </section>
  ));
}
