/** The first page of every themed catalog: what the theme sets, drawn with the theme itself. */
import type { ThemeVars } from '@soroe/soroe/theming';

import { type ThemeId, THEMES } from './themes';

import './welcome.css';

const COLORS = [
  'colorPrimary',
  'colorSecondary',
  'appBg',
  'appContentBg',
  'appHoverBg',
  'appPreviewBg',
  'appBorderColor',
  'textColor',
  'textMutedColor',
  'textInverseColor',
  'barBg',
  'barTextColor',
  'barHoverColor',
  'barSelectedColor',
  'buttonBg',
  'buttonBorder',
  'booleanBg',
  'booleanSelectedBg',
  'inputBg',
  'inputBorder',
  'inputTextColor',
] as const satisfies readonly (keyof ThemeVars)[];

type Props = {
  id: ThemeId;
  tagline: string;
  /** One theme, or the pair the dark mode button switches between. */
  themes: ThemeVars[];
  /** File → what it changes. */
  files: [file: string, what: string][];
};

/** `code` between backticks, as in Markdown. */
function Text({ children }: { children: string }) {
  return children
    .split('`')
    .map((part, index) => (index % 2 === 1 ? <code key={part}>{part}</code> : part));
}

function Palette({ theme }: { theme: ThemeVars }) {
  return (
    <section
      className="tw-palette"
      style={{
        color: theme.textColor,
        background: theme.appBg,
        borderColor: theme.appBorderColor,
        borderRadius: theme.appBorderRadius,
      }}
    >
      <p className="tw-palette-title">
        base: {theme.base} · appBorderRadius: {theme.appBorderRadius} · inputBorderRadius:{' '}
        {theme.inputBorderRadius}
      </p>
      <ul className="tw-swatches">
        {COLORS.map((key) => (
          <li key={key}>
            <span
              className="tw-swatch"
              style={{ background: theme[key], borderColor: theme.appBorderColor }}
            />
            <span className="tw-name">{key}</span>
            <span style={{ color: theme.textMutedColor }}>{theme[key]}</span>
          </li>
        ))}
      </ul>
      <p style={{ fontFamily: theme.fontBase }}>fontBase: The quick brown fox jumps over 123</p>
      <p style={{ fontFamily: theme.fontCode }}>fontCode: const answer = 42;</p>
    </section>
  );
}

export function Welcome({ id, tagline, themes, files }: Props) {
  const name = THEMES.find((theme) => theme.id === id)?.name ?? id;
  return (
    <div className="tw">
      <p className="tw-kicker">Soroe theme example</p>
      <h1 className="tw-title">{name}</h1>
      <p className="tw-tagline">{tagline}</p>

      <h2>What this catalog changes</h2>
      <table>
        <thead>
          <tr>
            <th>File</th>
            <th>What it does</th>
          </tr>
        </thead>
        <tbody>
          {files.map(([file, what]) => (
            <tr key={file}>
              <td>
                <code>{file}</code>
              </td>
              <td>
                <Text>{what}</Text>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>The theme</h2>
      {themes.map((theme) => (
        <Palette key={theme.base} theme={theme} />
      ))}

      <h2>More themes</h2>
      <p>
        The same stories in other clothes. These links work on the website, where the catalogs sit
        side by side.
      </p>
      <ul className="tw-more">
        {THEMES.filter((theme) => theme.id !== id).map((theme) => (
          <li key={theme.id}>
            <a href={`../theme-${theme.id}/`} target="_top">
              {theme.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
