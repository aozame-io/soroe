import { ButtonLink, Card } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

export type PromoBannerProps = {
  title: string;
  /** Percent off, 0 to 70 */
  discount: number;
  /** Background. Pick a dark one: the text is white */
  backgroundColor: string;
  align: 'start' | 'center';
  /** Who sees the banner */
  audience: ('Free plan' | 'Team plan' | 'Enterprise')[];
  showDeadline: boolean;
  /** Last day of the offer */
  endsAt?: Date | number;
  /** Text and link of the button */
  action: { label: string; href: string };
};

/** Announces an offer at the top of the app. */
export function PromoBanner({
  title,
  discount,
  backgroundColor,
  align,
  audience,
  showDeadline,
  endsAt,
  action,
}: PromoBannerProps) {
  const { t, i18n } = useTranslation();
  return (
    <Card
      role="region"
      className="promo"
      style={{ backgroundColor, textAlign: align }}
      aria-label={title}
    >
      <p className="promo__audience">{audience.join(' · ')}</p>
      <h2 className="promo__title">{title}</h2>
      <p className="promo__discount">{t('percentOff', { discount })}</p>
      {showDeadline && endsAt !== undefined ? (
        <p>
          {t('offerUntil', {
            date: new Intl.DateTimeFormat(i18n.language, {
              dateStyle: 'long',
              timeZone: 'UTC',
            }).format(endsAt),
          })}
        </p>
      ) : null}
      <ButtonLink className="promo__action" size="l" href={action.href}>
        {action.label}
      </ButtonLink>
    </Card>
  );
}
