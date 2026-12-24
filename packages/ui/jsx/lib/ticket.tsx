/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { CardDetails, type CardDetail } from './cardDetails';
import { CardLight } from './cardLight';
import { useWords } from './context';
import { TurnedCard, type CardLook } from './turnedCard';

import parts from './cardParts.module.css';
import s from './ticket.module.css';

export type TicketProps = Omit<CardLook, 'image'> & {
  /** What it lets in to: the name of the event, or `Tokyo → Kyoto`. */
  title: string;
  /** Above the title: `Admit one`, the name of the airline. */
  kind?: ReactNode;
  /** A picture at the top of the ticket. */
  image?: string | undefined;
  /** Date, gate, seat. */
  details?: readonly CardDetail[] | undefined;
  /** What is held to a scanner, on the stub: a `QrCode`, a `Barcode` or a picture of one. It lies on white, and no light moves over it. */
  code?: ReactNode;
  /** Below the code: the number of the ticket. */
  stub?: ReactNode;
  /** It was let in: the stub is torn off, and it has a stamp. */
  used?: boolean;
  /** What is on the back: the way there, the rules. Without it the ticket only leans. */
  children?: ReactNode;
};

/**
 * A ticket with a stub at the bottom that is torn off at the gate, for an event, a train or a flight.
 */
export function Ticket({
  title,
  kind,
  image,
  details,
  code,
  stub,
  used = false,
  children,
  finish = 'matte',
  ...look
}: TicketProps) {
  const words = useWords();
  const light = <CardLight finish={finish} />;
  return (
    <TurnedCard
      {...look}
      bare
      label={title}
      sideClass={cx(s['ticket'], used && s['is-used'])}
      front={
        <>
          <div className={s['main']}>
            {image !== undefined && <img className={s['image']} src={image} alt="" />}
            <div className={s['text']}>
              {kind !== undefined && <span className={parts['label']}>{kind}</span>}
              <strong className={s['title']}>{title}</strong>
              <CardDetails items={details ?? []} />
            </div>
            {used ? <span className={s['stamp']}>{words.ticketUsed}</span> : null}
            {light}
          </div>
          <div className={s['stub']}>
            {code !== undefined && <div className={parts['code']}>{code}</div>}
            {stub !== undefined && <span className={s['number']}>{stub}</span>}
            {light}
          </div>
        </>
      }
      back={
        children === undefined ? undefined : (
          <>
            <div className={s['main']}>
              <div className={s['text']}>{children}</div>
              {light}
            </div>
            <div className={s['stub']}>{light}</div>
          </>
        )
      }
    />
  );
}
