/** @jsxImportSource #jsx */
import {
  AvatarUpload,
  BusyArea,
  Card,
  Fieldset,
  FormField,
  Heading,
  Stack,
  TextArea,
  TextField,
  UnsavedBar,
} from '@soroe/ui/preact';

import { useContext, useState } from '#jsx';

import {
  focusOn,
  later,
  ShellContext,
  useDraft,
  valueOf,
  type FieldEvent,
  type SubmitEvent,
} from './shared';

const FIRST = {
  name: 'Aoi Tanaka',
  about: 'Designer in Tokyo. I draw icons and small tools.',
  site: 'https://example.com/aoi',
};

/**
 * Fields that are saved together: nothing is sent until the button in the bar is pressed, and the
 * bar is there only while something is changed.
 */
export function Profile({
  saving = false,
  edited = false,
}: {
  saving?: boolean | undefined;
  edited?: boolean | undefined;
}) {
  const { draft, set, isUnsaved, isSaving, error, save, reset } = useDraft(FIRST, {
    edited: edited || saving ? { ...FIRST, name: 'Aoi T.' } : FIRST,
    saving,
  });
  const { fails } = useContext(ShellContext);
  const [nameError, setNameError] = useState('');
  /** Put the request here: the `Blob` that `onSave` gives goes to where the app keeps pictures. */
  const sendPicture = (): Promise<void> =>
    new Promise((resolve, reject) => {
      later(() => (fails ? reject(new Error('Not saved')) : resolve()));
    });
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    if (draft.name.trim() === '') {
      setNameError('Write a name.');
      focusOn('profile-name');
      return;
    }
    setNameError('');
    save();
  };
  return (
    <Stack gap="xl">
      <Heading level={1}>Profile</Heading>
      {/* Saved in its own dialog, so outside the form: a button there must not send the fields */}
      <Card title="Picture" level={2}>
        <AvatarUpload
          name={draft.name.trim() === '' ? FIRST.name : draft.name}
          hint="PNG, JPEG or WebP"
          onSave={sendPicture}
          onRemove={sendPicture}
        />
      </Card>
      <form noValidate onSubmit={submit}>
        <Stack gap="xl">
          {/* While it is saved nothing can be changed: what is sent is what the fields show. No label:
            the button in the bar says that it is saved */}
          <BusyArea busy={isSaving}>
            <Card>
              <Fieldset legend="Shown to others">
                <Stack>
                  <FormField
                    id="profile-name"
                    label="Name"
                    required="Required"
                    hint="Shown beside what you write."
                    error={nameError}
                  >
                    {(control) => (
                      <TextField
                        {...control}
                        name="name"
                        autoComplete="name"
                        value={draft.name}
                        onInput={(event: FieldEvent) => set({ name: valueOf(event) })}
                      />
                    )}
                  </FormField>
                  <FormField label="About you" hint="Up to 160 characters.">
                    {(control) => (
                      <TextArea
                        {...control}
                        name="about"
                        maxLength={160}
                        value={draft.about}
                        onInput={(event: FieldEvent) => set({ about: valueOf(event) })}
                      />
                    )}
                  </FormField>
                  <FormField label="Website">
                    {(control) => (
                      <TextField
                        {...control}
                        name="site"
                        type="url"
                        autoComplete="url"
                        value={draft.site}
                        onInput={(event: FieldEvent) => set({ site: valueOf(event) })}
                      />
                    )}
                  </FormField>
                </Stack>
              </Fieldset>
            </Card>
          </BusyArea>
          <UnsavedBar
            open={isUnsaved}
            busy={isSaving}
            error={error}
            onReset={() => {
              reset();
              setNameError('');
            }}
          />
        </Stack>
      </form>
    </Stack>
  );
}
