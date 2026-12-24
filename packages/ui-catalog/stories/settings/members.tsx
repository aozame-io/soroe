/** @jsxImportSource #jsx */
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  DialogActions,
  FormField,
  Heading,
  Select,
  SettingRow,
  Stack,
  TextArea,
  useToast,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { translated } from '../language';
import { focusOn, dialog, valueOf, type FieldEvent, type SubmitEvent } from './shared';

type Role = 'owner' | 'admin' | 'member' | 'viewer';
type Member = { id: string; name: string; email: string; role: Role };
type Invitation = { id: string; email: string; role: Role };

const MEMBERS: readonly Member[] = [
  { id: 'aoi', name: 'Aoi Tanaka', email: 'aoi@example.com', role: 'owner' },
  { id: 'ben', name: 'Ben Okafor', email: 'ben@example.com', role: 'admin' },
  { id: 'chloe', name: 'Chloé Martin', email: 'chloe@example.com', role: 'member' },
  { id: 'dai', name: 'Dai Nguyen', email: 'dai@example.com', role: 'viewer' },
];

const INVITED: readonly Invitation[] = [{ id: 'emi', email: 'emi@example.com', role: 'member' }];

function Roles(props: {
  'aria-label'?: string;
  id?: string;
  value: Role;
  onRole: (role: Role) => void;
}) {
  const { value, onRole, ...named } = props;
  return (
    <Select
      {...named}
      value={value}
      onChange={(event: FieldEvent) => {
        const next = valueOf(event);
        if (next === 'admin' || next === 'member' || next === 'viewer') onRole(next);
      }}
    >
      <option value="admin">Admin</option>
      <option value="member">Member</option>
      <option value="viewer">Viewer</option>
    </Select>
  );
}

/** Several addresses at once, one role for all. Addresses that cannot be right are named, not dropped. */
function Invite({ onInvite }: { onInvite: (emails: string[], role: Role) => void }) {
  const [emails, setEmails] = useState('');
  const [role, setRole] = useState<Role>('member');
  const [error, setError] = useState('');
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const all = emails.split(/[\s,;]+/u).filter((email) => email !== '');
    const wrong = all.filter((email) => !/^\S+@\S+\.\S+$/u.test(email));
    if (all.length === 0 || wrong.length > 0) {
      setError(all.length === 0 ? 'Write at least one address.' : `Check: ${wrong.join(', ')}`);
      focusOn('invite-emails');
      return;
    }
    setError('');
    setEmails('');
    onInvite(all, role);
    dialog('invite')?.close();
  };
  return (
    <Dialog id="invite" title="Invite members">
      <form noValidate onSubmit={submit}>
        <Stack>
          <FormField
            id="invite-emails"
            label="Email addresses"
            hint="One on each line, or with commas between them."
            required="Required"
            error={error}
          >
            {(control) => (
              <TextArea
                {...control}
                value={emails}
                onInput={(event: FieldEvent) => setEmails(valueOf(event))}
              />
            )}
          </FormField>
          <FormField label="Role" hint="Admins invite and remove members. Viewers only read.">
            {(control) => <Roles id={control.id} value={role} onRole={setRole} />}
          </FormField>
          <DialogActions>
            <Button closes="invite">Cancel</Button>
            <Button type="submit" tone="primary">
              Send the invitations
            </Button>
          </DialogActions>
        </Stack>
      </form>
    </Dialog>
  );
}

/**
 * Roles change at once, with a way back in the toast. The owner has no list: a team without an
 * owner could not be managed by anyone. Removing someone asks first.
 */
export function Members() {
  const toast = useToast();
  const [members, setMembers] = useState(MEMBERS);
  const [invited, setInvited] = useState(INVITED);
  const [asked, setAsked] = useState<Member>();
  const setRole = (member: Member, role: Role): void => {
    const before = members;
    setMembers((all) => all.map((one) => (one.id === member.id ? { ...one, role } : one)));
    toast('The role is changed.', {
      action: { label: 'Undo', onPress: () => setMembers(before) },
    });
  };
  return (
    <Stack gap="xl">
      <Stack row align="between">
        <Heading level={1}>Members</Heading>
        <Button tone="primary" opens="invite">
          Invite…
        </Button>
      </Stack>
      {/* Rows, not a table: on a phone the role and the button stay in reach below the name */}
      <Card>
        {members.map((member) => (
          <SettingRow
            key={member.id}
            title={
              <Stack row gap="s">
                <Avatar name={member.name} isNamed />
                {member.name}
              </Stack>
            }
            description={member.email}
          >
            {member.role === 'owner' ? (
              <Badge>Owner of the team</Badge>
            ) : (
              <>
                <Roles
                  aria-label={`${translated('Role')}: ${member.name}`}
                  value={member.role}
                  onRole={(role) => setRole(member, role)}
                />
                <Button
                  aria-label={`${translated('Remove…')} ${member.name}`}
                  opens="remove-member"
                  onClick={() => setAsked(member)}
                >
                  Remove…
                </Button>
              </>
            )}
          </SettingRow>
        ))}
      </Card>
      {invited.length === 0 ? null : (
        <Card title="Invitations" level={2}>
          {invited.map((invitation) => (
            <SettingRow
              key={invitation.id}
              title={invitation.email}
              description="Invited today. The invitation works for 7 days."
            >
              <Button onClick={() => toast('The invitation is sent again.')}>Send again</Button>
              <Button
                onClick={() => setInvited((all) => all.filter(({ id }) => id !== invitation.id))}
              >
                Take back
              </Button>
            </SettingRow>
          ))}
        </Card>
      )}
      <Invite
        onInvite={(emails, role) => {
          setInvited((all) => [...all, ...emails.map((email) => ({ id: email, email, role }))]);
          toast('The invitations are sent.', { tone: 'success' });
        }}
      />
      <ConfirmDialog
        id="remove-member"
        title="Remove the member?"
        description={asked?.name ?? ''}
        confirmLabel="Remove"
        tone="danger"
        onConfirm={() => setMembers((all) => all.filter(({ id }) => id !== asked?.id))}
      />
    </Stack>
  );
}
