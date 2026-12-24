/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { CardDetails } from './cardDetails';
import { cardGroups, HIDDEN } from './cardNumber';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { TurnedCard, type CardLook } from './turnedCard';

import parts from './cardParts.module.css';
import s from './paymentCard.module.css';

export type PaymentCardProps = CardLook & {
  /** What the card is, for screen readers. Else `Payment card`. */
  label?: string;
  /** Who gave it out: a name, or a picture of it. */
  issuer?: ReactNode;
  /** The sign of the network, such as Visa. None comes along: they belong to the networks. */
  logo?: ReactNode;
  /** What is typed so far, in a form. The digits that are missing are dots. */
  number?: string | undefined;
  /** The last four digits of a card that is kept: all an app should know of it. */
  last4?: string | undefined;
  /** The name on the card. */
  holder?: string;
  /** Until when it can be used, as it is written on the card: `09/29`. */
  expires?: string;
  /** The security code, on the back. */
  code?: string;
  /** With the sign that it pays without being put in. */
  contactless?: boolean;
  /** Small print on the back. */
  children?: ReactNode;
};

/** The gold contacts, drawn as lines between them. */
function Chip() {
  return (
    <svg className={s['chip']} viewBox="0 0 40 30" aria-hidden="true">
      <rect className={s['gold']} x="0.5" y="0.5" width="39" height="29" rx="5" />
      <path d="M0.5 10H13V20H0.5M39.5 10H27V20H39.5M13 10 16 5V0.5M27 10 24 5V0.5M13 20 16 25V29.5M27 20 24 25V29.5M13 15H27" />
    </svg>
  );
}

function Waves() {
  return (
    <svg className={s['waves']} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 5.5q1.5 2.5 0 5M7 4q2.5 4 0 8M10 2.5q3.5 5.5 0 11" />
    </svg>
  );
}

/** Dots for what is not typed yet. */
function Missing() {
  return <span aria-hidden="true">{HIDDEN.repeat(3)}</span>;
}

/**
 * A credit or debit card, for the one that is chosen, kept or being typed. It only shows: it keeps no
 * number and sends none.
 */
export function PaymentCard({
  label,
  issuer,
  logo,
  number,
  last4,
  holder = '',
  expires = '',
  code = '',
  contactless = false,
  children,
  color = 'color-mix(in oklab, var(--soroe-accent) 45%, black)',
  ...look
}: PaymentCardProps) {
  const words = useWords();
  const groups = cardGroups(number, last4);
  const isKept = (number ?? '') === '' && last4 !== undefined;
  return (
    <TurnedCard
      {...look}
      color={color}
      label={label ?? words.paymentCard}
      front={
        <div className={parts['face']}>
          <div className={parts['row']}>
            <strong className={parts['name']}>{issuer}</strong>
            {contactless ? <Waves /> : null}
          </div>
          <Chip />
          <div className={s['number']} dir="ltr">
            {isKept ? <VisuallyHidden>{words.cardEnding(last4)}</VisuallyHidden> : null}
            {groups.map((group, i) => (
              <span
                // oxlint-disable-next-line no-array-index-key -- a group is its place
                key={i}
                aria-hidden={isKept || group.startsWith(HIDDEN) ? 'true' : undefined}
              >
                {group}
              </span>
            ))}
          </div>
          <div className={parts['row']}>
            <CardDetails
              items={[
                { label: words.cardHolder, value: holder === '' ? <Missing /> : holder },
                { label: words.cardExpires, value: expires === '' ? <Missing /> : expires },
              ]}
            />
            <span className={s['logo']}>{logo}</span>
          </div>
        </div>
      }
      back={
        <div className={s['back']}>
          <div className={s['strip']} aria-hidden="true" />
          <div className={s['sign']}>
            <span className={s['signature']} aria-hidden="true">
              {holder}
            </span>
            <span className={s['code']} dir="ltr">
              <VisuallyHidden>{words.securityCode}</VisuallyHidden>
              {code === '' ? <Missing /> : code}
            </span>
          </div>
          <div className={s['print']}>{children}</div>
        </div>
      }
    />
  );
}
