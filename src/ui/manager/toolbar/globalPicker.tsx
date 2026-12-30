/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The tool of a global that has a `toolbar`: a list, or one button for a light and a dark theme. */
import type { ComponentChildren } from '#preact';
import { LanguageIcon, MoonIcon, PaletteIcon, SunIcon } from '#ui/icons';
import { ToolButton, ToolSelect } from '#ui/jsx';
import { unknown } from '#vendor/valibot.js';

import { readJson } from '../../../shared/model/read';
import type { GlobalType } from '../../../shared/types';
import { lightAndDark, THEME_GLOBAL } from '../../addons/themes/shared';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { sameValue, updateChoice } from '../componentChoices';
import { Icon } from '../icon';
import { modeLabel } from '../modeLabel';
import { isLanguageGlobal, toolbarItems } from '../settings/componentSettings';
import { globalOf } from '../state';

const globalIcon = (name: string): ComponentChildren => {
  if (isLanguageGlobal(name)) return <Icon name={LanguageIcon} size="l" />;
  return name === THEME_GLOBAL ? <Icon name={PaletteIcon} size="l" /> : undefined;
};

export function GlobalPicker({ app, name, type }: { app: App; name: string; type: GlobalType }) {
  const { value: current, locked } = globalOf(name);
  const items = toolbarItems(type);
  const choose = (value: unknown): void => {
    updateChoice(name, value);
    app.setGlobals({ [name]: value });
  };
  const modes = lightAndDark(items);
  if (modes !== undefined) {
    const dark = sameValue(current, modes.dark.value);
    return (
      <ToolButton
        icon={dark ? <SunIcon /> : <MoonIcon />}
        label={modeLabel(dark, locked)}
        disabled={locked}
        onClick={() => choose((dark ? modes.light : modes.dark).value)}
      />
    );
  }
  const title = type.toolbar?.title;
  const icon = globalIcon(name);
  return (
    <ToolSelect
      label={title ?? name}
      title={locked ? t('Set by this story (globals)') : type.description}
      prefix={icon}
      iconOnly={icon !== undefined}
      labelled={title !== undefined}
      items={items.map((it) => ({ value: JSON.stringify(it.value), title: it.title }))}
      value={JSON.stringify(current)}
      disabled={locked}
      onChange={(v) => choose(readJson(unknown(), v))}
    />
  );
}
