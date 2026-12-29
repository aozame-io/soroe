import { Avatar, List } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

import type { Member } from '../lib/tasks';
import { opens } from './opens';

export type TeamListProps = {
  members: Member[];
  onOpen?: ((name: Member['name']) => void) | undefined;
};

/** Who works here. Each name leads to the page of that person. */
export function TeamList({ members, onOpen }: TeamListProps) {
  const { t } = useTranslation();
  return (
    <List label={t('team')} items={members.map((member) => ({ id: member.name, ...member }))}>
      {({ name, role }) => (
        <a className="team__link" {...opens(() => onOpen?.(name))}>
          <Avatar name={name} isNamed square />
          <span>
            <strong className="team__name">{name}</strong>
            <small>{t(role)}</small>
          </span>
        </a>
      )}
    </List>
  );
}
