'use client';
import { useTranslations } from 'next-intl';
import { useParams, usePathname } from 'next/navigation';

export function Nav({ name }: { name: string }) {
  const t = useTranslations('Nav');
  const path = usePathname();
  const { id } = useParams<{ id?: string }>();
  return (
    <nav>
      {t('home')} | {t('hello', { name })} | {path} | {id ?? '-'}
    </nav>
  );
}
