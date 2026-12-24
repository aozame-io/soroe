/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { TurnedCard, type CardLook } from './turnedCard';

import s from './tiltCard.module.css';

export type TiltCardProps = CardLook & {
  /** What the card is, for screen readers: `Library card`. */
  label: string;
  /** What is on its front. */
  children: ReactNode;
  /** What is on its back. Without one it cannot be turned over, and only leans. */
  back?: ReactNode;
};

/**
 * A card with nothing on it but what you put there, that is turned by dragging: it stays under the
 * finger, swings back when let go, and a flick turns it over. `PaymentCard`, `MemberCard` and `Ticket`
 * are made with it.
 */
export function TiltCard({ children, back, ...card }: TiltCardProps) {
  return (
    <TurnedCard
      {...card}
      front={<div className={s['content']}>{children}</div>}
      back={back === undefined ? undefined : <div className={s['content']}>{back}</div>}
    />
  );
}
