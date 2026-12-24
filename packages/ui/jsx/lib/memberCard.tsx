/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { CardDetails, type CardDetail } from './cardDetails';
import { useWords } from './context';
import { TurnedCard, type CardLook } from './turnedCard';

import s from './cardParts.module.css';

export type MemberCardProps = CardLook & {
  /** What the card is, for screen readers. Else `Member card`. */
  label?: string;
  /** Whose members they are: the name of a shop, a gym, a library. */
  organization: ReactNode;
  /** Its sign, before the name. */
  logo?: ReactNode;
  /** The name of the member. */
  holder: string;
  /** A picture of the member. */
  photo?: string | undefined;
  /** The number of the member. */
  number?: string | undefined;
  /** What kind of member: `Gold`. */
  rank?: ReactNode;
  /** What else is on it: since when, until when. */
  details?: readonly CardDetail[] | undefined;
  /** What is held to a scanner, on the back: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it. */
  code?: ReactNode;
  /** Small print on the back. */
  children?: ReactNode;
};

/** The card of a member, a student or an employee, with what a scanner reads on its back. */
export function MemberCard({
  label,
  organization,
  logo,
  holder,
  photo,
  number,
  rank,
  details,
  code,
  children,
  color = 'color-mix(in oklab, var(--soroe-accent) 45%, black)',
  ...look
}: MemberCardProps) {
  const words = useWords();
  const numbered = number === undefined ? [] : [{ label: words.memberNumber, value: number }];
  const hasBack = code !== undefined || children !== undefined;
  return (
    <TurnedCard
      {...look}
      color={color}
      label={label ?? words.memberCard}
      front={
        <div className={s['face']}>
          <div className={s['row']}>
            <span className={s['name']}>
              {logo}
              <strong>{organization}</strong>
            </span>
            {rank !== undefined && <span className={s['rank']}>{rank}</span>}
          </div>
          <div className={s['person']}>
            {photo !== undefined && <img className={s['photo']} src={photo} alt="" />}
            <strong className={s['holder']}>{holder}</strong>
          </div>
          <CardDetails items={[...numbered, ...(details ?? [])]} />
        </div>
      }
      back={
        hasBack ? (
          <div className={s['reverse']}>
            {code !== undefined && <div className={s['code']}>{code}</div>}
            {children !== undefined && <div className={s['print']}>{children}</div>}
          </div>
        ) : undefined
      }
    />
  );
}
