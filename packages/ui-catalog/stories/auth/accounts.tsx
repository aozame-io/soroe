/** @jsxImportSource #jsx */
import { LogOutIcon, UserIcon, UserPlusIcon } from '@soroe/icons';
import {
  Avatar,
  Button,
  List,
  Menu,
  MenuItem,
  MenuSeparator,
  Muted,
  Stack,
} from '@soroe/ui/preact';

import { useId, type ReactNode } from '#jsx';

import { masked } from './form';
import { AuthFrame } from './frame';

export type Account = {
  id: string;
  name: string;
  email: string;
  picture?: string;
  /** Still signed in on this device: choosing it needs no password. */
  signedIn?: boolean;
};

type RowProps = {
  name: string;
  note: ReactNode;
  picture?: string | undefined;
  square?: boolean;
  /** The words of the button at the end of the row. Screen readers hear the name after them. */
  action: string;
  onAction: () => void;
};

/** A person or a team with one thing to do about it. */
function Row({ name, note, picture, square = false, action, onAction }: RowProps) {
  const id = useId();
  return (
    <Stack row align="between" gap="m">
      <Stack row gap="m">
        <Avatar
          name={name}
          {...(picture === undefined ? {} : { src: picture })}
          square={square}
          isNamed
        />
        <Stack gap="s">
          <strong id={`${id}-name`}>{name}</strong>
          <Muted>{note}</Muted>
        </Stack>
      </Stack>
      <Button id={`${id}-do`} aria-labelledby={`${id}-do ${id}-name`} onClick={onAction}>
        {action}
      </Button>
    </Stack>
  );
}

export type ChooseAccountProps = {
  /** The accounts that were used on this device and not taken off the list. */
  accounts: readonly Account[];
  onChoose: (account: Account) => void;
  /** Goes to the sign-in screen with empty fields. */
  onOther: () => void;
  /** Shows the list with a button to take each one off. */
  onEdit: () => void;
};

/**
 * The accounts used on this device. The address is shown with most of it hidden: on a shared
 * computer the next person should not read who was here. Where devices are shared as a rule, do
 * not keep the list at all.
 */
export function ChooseAccount({ accounts, onChoose, onOther, onEdit }: ChooseAccountProps) {
  return (
    <AuthFrame title="Choose an account">
      <Stack>
        <List label="Accounts" items={accounts}>
          {(account) => (
            <Row
              name={account.name}
              picture={account.picture}
              note={masked(account.email)}
              action={account.signedIn === true ? 'Continue' : 'Sign in'}
              onAction={() => onChoose(account)}
            />
          )}
        </List>
        <Button onClick={onOther}>
          <UserPlusIcon />
          Use another account
        </Button>
        <Button quiet onClick={onEdit}>
          Remove an account from this device
        </Button>
      </Stack>
    </AuthFrame>
  );
}

export type RemoveAccountsProps = {
  accounts: readonly Account[];
  /** Takes it off the list and signs it out here. The account itself stays. */
  onRemove: (account: Account) => void;
  onDone: () => void;
};

/** The same list, to take accounts off this device. */
export function RemoveAccounts({ accounts, onRemove, onDone }: RemoveAccountsProps) {
  return (
    <AuthFrame
      title="Remove an account"
      lead="It is signed out here and taken off this list. The account itself stays."
    >
      <Stack>
        <List label="Accounts" items={accounts} empty={<Muted>No accounts on this device.</Muted>}>
          {(account) => (
            <Row
              name={account.name}
              picture={account.picture}
              note={masked(account.email)}
              action="Remove"
              onAction={() => onRemove(account)}
            />
          )}
        </List>
        <Button tone="primary" onClick={onDone}>
          Done
        </Button>
      </Stack>
    </AuthFrame>
  );
}

export type AccountMenuProps = {
  /** Who is signed in now. */
  current: Account;
  /** The other accounts on this device. */
  others: readonly Account[];
  onSwitch: (account: Account) => void;
  onAdd: () => void;
  onSignOut: () => void;
  onSignOutAll: () => void;
};

/** In the bar of the app, once signed in: going to another account without signing out. */
export function AccountMenu(props: AccountMenuProps) {
  const { current, others, onSwitch, onAdd, onSignOut, onSignOutAll } = props;
  return (
    <Menu label={current.name} align="end">
      {others.map((account) => (
        <MenuItem
          key={account.id}
          icon={<UserIcon />}
          title={account.name}
          onClick={() => onSwitch(account)}
        />
      ))}
      <MenuItem icon={<UserPlusIcon />} title="Add another account" onClick={onAdd} />
      <MenuSeparator />
      <MenuItem icon={<LogOutIcon />} title="Sign out" onClick={onSignOut} />
      {others.length === 0 ? null : (
        <MenuItem icon={<LogOutIcon />} title="Sign out of all accounts" onClick={onSignOutAll} />
      )}
    </Menu>
  );
}

export type Organization = { id: string; name: string; role: string };

export type ChooseOrganizationProps = {
  /** The teams or companies this account belongs to. */
  organizations: readonly Organization[];
  onChoose: (organization: Organization) => void;
};

/** After signing in, for an account that is in more than one team: which one to open. */
export function ChooseOrganization({ organizations, onChoose }: ChooseOrganizationProps) {
  return (
    <AuthFrame title="Choose a team" lead="You can go to another one later, from the menu.">
      <List label="Teams" items={organizations}>
        {(organization) => (
          <Row
            name={organization.name}
            note={organization.role}
            square
            action="Choose"
            onAction={() => onChoose(organization)}
          />
        )}
      </List>
    </AuthFrame>
  );
}
