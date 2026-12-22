export type PromoBannerProps = {
  title: string;
  /** Percent off, 0 to 70 */
  discount: number;
  /** Background. Pick a dark one: the text is white */
  backgroundColor: string;
  align: 'start' | 'center';
  /** Who sees the banner */
  audience: ('Members' | 'New customers' | 'Wholesale')[];
  showDeadline: boolean;
  /** Last day of the offer */
  endsAt?: Date | number;
  /** Text and link of the button */
  action: { label: string; href: string };
};

/** Announces an offer at the top of the shop. */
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
  return (
    <section className="promo" style={{ backgroundColor, textAlign: align }} aria-label={title}>
      <svg className="promo__art" viewBox="0 0 200 200" aria-hidden="true">
        {[100, 76, 52, 28].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="#fff" opacity="0.07" />
        ))}
      </svg>
      <p className="promo__audience">{audience.join(' · ')}</p>
      <h2 className="promo__title">{title}</h2>
      <p className="promo__discount">{`${String(discount)}% off`}</p>
      {showDeadline && endsAt !== undefined ? (
        <p>
          {`Until ${new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(endsAt)}`}
        </p>
      ) : null}
      <a className="promo__action" href={action.href}>
        {action.label}
      </a>
    </section>
  );
}
