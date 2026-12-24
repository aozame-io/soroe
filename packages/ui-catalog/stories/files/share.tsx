/** @jsxImportSource #jsx */
import {
  Avatar,
  Button,
  CopyButton,
  Dialog,
  DialogActions,
  FormField,
  List,
  Muted,
  Select,
  Separator,
  Stack,
  TextField,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { AOI, type Person, type Stored } from './data';

import s from './filesApp.module.css';

type Value = { target: EventTarget | null };
const valueOf = ({ target }: Value): string =>
  target instanceof HTMLSelectElement || target instanceof HTMLInputElement ? target.value : '';
const roleOf = (value: string): Person['role'] => (value === 'edit' ? 'edit' : 'view');

type ShareProps = {
  id: string;
  file: Stored | undefined;
  onPeople: (file: Stored, people: readonly Person[]) => void;
};

/** Who can open a file, and the link to it. What is changed here works at once. */
export function ShareDialog({ id, file, onPeople }: ShareProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState('people');
  const people = file?.people ?? [AOI];
  const change = (next: readonly Person[]): void => {
    if (file !== undefined) onPeople(file, next);
  };
  const invite = (): void => {
    const address = email.trim();
    if (!/^\S+@\S+\.\S+$/u.test(address)) {
      setError('Write an email address: name@example.com');
      return;
    }
    if (people.some((person) => person.email === address)) {
      setError('This person can open it already.');
      return;
    }
    change([...people, { id: address, name: address, email: address, role: 'view' }]);
    setEmail('');
    setError('');
  };
  return (
    <Dialog id={id} title="Share" description={file?.name ?? ''}>
      <Stack>
        <form
          noValidate
          onSubmit={(e: { preventDefault: () => void }) => {
            e.preventDefault();
            invite();
          }}
        >
          <FormField label="Add a person" error={error}>
            {(control) => (
              <Stack row gap="s">
                <TextField
                  {...control}
                  type="email"
                  className={s['email']}
                  autoComplete="off"
                  value={email}
                  onInput={(e: Value) => setEmail(valueOf(e))}
                />
                <Button type="submit">Add</Button>
              </Stack>
            )}
          </FormField>
        </form>
        <List label="People who can open it" items={people}>
          {(person) => (
            <>
              <Avatar name={person.name} />
              <Stack gap="s" className={s['person']}>
                <span>{person.name}</span>
                <Muted>{person.email}</Muted>
              </Stack>
              {person.role === 'owner' ? (
                <Muted>File owner</Muted>
              ) : (
                <Select
                  className={s['role']}
                  aria-label={person.name}
                  value={person.role}
                  onChange={(e: Value) => {
                    const role = valueOf(e);
                    change(
                      role === 'none'
                        ? people.filter((one) => one !== person)
                        : people.with(people.indexOf(person), { ...person, role: roleOf(role) }),
                    );
                  }}
                >
                  <option value="view">Can view</option>
                  <option value="edit">Can edit</option>
                  <option value="none">Remove</option>
                </Select>
              )}
            </>
          )}
        </List>
        <Separator />
        <FormField label="Who can open the link">
          {(control) => (
            <Select {...control} value={link} onChange={(e: Value) => setLink(valueOf(e))}>
              <option value="people">Only the people above</option>
              <option value="team">Everyone in the team</option>
              <option value="all">Everyone with the link</option>
            </Select>
          )}
        </FormField>
        <DialogActions>
          <CopyButton
            label="Copy the link"
            text={`https://files.example.com/f/${file?.id ?? ''}`}
          />
          <Button closes={id} tone="primary">
            Done
          </Button>
        </DialogActions>
      </Stack>
    </Dialog>
  );
}
