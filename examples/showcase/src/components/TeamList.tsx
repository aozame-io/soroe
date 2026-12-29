import { useTranslation } from 'react-i18next';

import type { Member } from '../lib/tasks';
import { Initials } from './Initials';

export type TeamListProps = {
  members: Member[];
  onOpen?: ((name: Member['name']) => void) | undefined;
};

/** Who works here. Each name leads to the page of that person. */
export function TeamList({ members, onOpen }: TeamListProps) {
  const { t } = useTranslation();
  return (
    <ul className="team">
      {members.map(({ name, role }) => (
        <li key={name}>
          <a
            className="team__link"
            href="#root"
            onClick={(e) => {
              e.preventDefault();
              onOpen?.(name);
            }}
          >
            <Initials name={name} />
            <span>
              <strong className="team__name">{name}</strong>
              <small>{t(role)}</small>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
