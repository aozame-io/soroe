import { t } from '../i18n';

/** "2 minutes ago", as Storybook words it. */
export function relativeTime(ms: number): string {
  const minutes = Math.floor(Math.round(ms / 1000) / 60);
  if (minutes < 1) return t('just now');
  if (minutes < 60) return minutes === 1 ? t('a minute ago') : t('{n} minutes ago', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? t('an hour ago') : t('{n} hours ago', { n: hours });
  const days = Math.floor(hours / 24);
  return days === 1 ? t('yesterday') : t('{n} days ago', { n: days });
}
