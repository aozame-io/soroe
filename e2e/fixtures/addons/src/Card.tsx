import { useTranslation } from 'react-i18next';

export function Card({ label }: { label: string }) {
  const { t } = useTranslation();
  return (
    <div className="card">
      <p>{t('hello')}</p>
      <button type="button">{label}</button>
    </div>
  );
}
