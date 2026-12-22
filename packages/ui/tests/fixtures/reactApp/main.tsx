/** A React app as a user writes it, with the packed design system. pack.test.ts builds and opens it. */
import { TrashIcon } from '@soroe/icons/react';
import {
  Badge,
  Button,
  Card,
  FormField,
  Heading,
  Menu,
  MenuItem,
  Notice,
  NoticeArea,
  Stack,
  Switch,
  TextField,
  UiProvider,
} from '@soroe/ui/react';
import { StrictMode, useRef, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';

function App() {
  const [members, setMembers] = useState(['Aoi']);
  const [error, setError] = useState('');
  const [said, setSaid] = useState('');
  const [dark, setDark] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const invite = (form: FormData): void => {
    const name = form.get('name');
    if (typeof name !== 'string' || name.trim() === '') {
      setError('Write a name.');
      field.current?.focus();
      return;
    }
    setError('');
    setMembers((all) => [...all, name.trim()]);
    setSaid(`${name.trim()} was invited.`);
  };
  const switchTheme = (event: ChangeEvent<HTMLInputElement>): void => {
    setDark(event.target.checked);
    document.documentElement.dataset.soroeTheme = event.target.checked ? 'dark' : 'light';
  };

  return (
    <Stack gap="xl">
      <Stack row align="between">
        <Heading level={1}>Members</Heading>
        <Switch checked={dark} onChange={switchTheme}>
          Dark
        </Switch>
      </Stack>
      <Card>
        <form action={invite} noValidate>
          <Stack>
            <FormField label="Name" required="Required" error={error}>
              {(control) => <TextField {...control} ref={field} name="name" />}
            </FormField>
            <Stack row>
              <Button type="submit" tone="primary">
                Invite
              </Button>
            </Stack>
          </Stack>
        </form>
      </Card>
      {members.map((name) => (
        <Stack key={name} row align="between">
          <span>
            {name} <Badge>Member</Badge>
          </span>
          <Menu label={`Actions for ${name}`} align="end">
            <MenuItem
              title="Remove"
              icon={<TrashIcon />}
              onClick={() => setMembers((all) => all.filter((other) => other !== name))}
            />
          </Menu>
        </Stack>
      ))}
      <NoticeArea>{said === '' ? null : <Notice tone="success">{said}</Notice>}</NoticeArea>
    </Stack>
  );
}

const root = document.querySelector('#root');
if (root !== null)
  createRoot(root).render(
    <StrictMode>
      <UiProvider>
        <App />
      </UiProvider>
    </StrictMode>,
  );
