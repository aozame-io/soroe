/** @jsxImportSource #jsx */
import {
  Card,
  Heading,
  Muted,
  SegmentedControl,
  Select,
  SettingRow,
  Stack,
  useUi,
} from '@soroe/ui/preact';

import { useContext } from '#jsx';

import { ShellContext, valueOf, type FieldEvent } from './shared';

const SIZES = [
  { id: '13', title: 'Small' },
  { id: '14', title: 'Medium' },
  { id: '16', title: 'Large' },
  { id: '18', title: 'Largest' },
] as const;

/**
 * Settings that work at once: there is no button to save them and no bar, and the page says so.
 * The theme and the language go to the `UiProvider` around the app, the text size is a token of it.
 */
export function Appearance() {
  const { theme, locale, setTheme, setLocale } = useUi();
  const { textSize, setTextSize } = useContext(ShellContext);
  return (
    <Stack gap="xl">
      <Heading level={1}>Appearance</Heading>
      <Muted>Changes on this page apply at once, on this device.</Muted>
      <Card>
        <SettingRow title="Theme" description="System follows the setting of your device.">
          <SegmentedControl
            label="Theme"
            items={[
              { id: 'system', title: 'System' },
              { id: 'light', title: 'Light' },
              { id: 'dark', title: 'Dark' },
            ]}
            selected={theme}
            onSelect={setTheme}
          />
        </SettingRow>
        <SettingRow title="Language" description="Also decides how dates and numbers are written.">
          {(control) => (
            <Select
              {...control}
              value={locale ?? 'en-US'}
              onChange={(event: FieldEvent) => setLocale(valueOf(event))}
            >
              {/* Each language in its own words: the one who needs it cannot read the others */}
              <option value="en-US" lang="en">
                English
              </option>
              <option value="ja-JP" lang="ja">
                日本語
              </option>
              <option value="zh-CN" lang="zh-Hans">
                简体中文
              </option>
            </Select>
          )}
        </SettingRow>
        <SettingRow title="Text size">
          <SegmentedControl
            label="Text size"
            items={SIZES}
            selected={SIZES.find(({ id }) => Number(id) === textSize)?.id}
            onSelect={(id) => setTextSize(Number(id))}
          />
        </SettingRow>
      </Card>
    </Stack>
  );
}
