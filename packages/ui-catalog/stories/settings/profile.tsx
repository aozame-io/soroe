/** @jsxImportSource #jsx */
import {
  Avatar,
  BusyArea,
  Button,
  Card,
  Fieldset,
  FormField,
  Heading,
  SettingRow,
  Stack,
  TextArea,
  TextField,
  UnsavedBar,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import { focusOn, useDraft, valueOf, type FieldEvent, type SubmitEvent } from './shared';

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
  const [nameError, setNameError] = useState('');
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
    <form noValidate onSubmit={submit}>
      <Stack gap="xl">
        <Heading level={1}>Profile</Heading>
        <Card>
          <SettingRow
            title="Picture"
            description="A square picture of at least 200 by 200 pixels. PNG, JPEG or WebP."
          >
            <Avatar name={draft.name} size="l" isNamed />
            <Button>Change the picture…</Button>
          </SettingRow>
        </Card>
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
  );
}
