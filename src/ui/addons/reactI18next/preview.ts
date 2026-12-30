/**
 * react-i18next addon (preview): the i18n addon's canvas side, plus a decorator that puts the story
 * in an `I18nextProvider` for `parameters.i18n` (the project's i18next instance) and switches its
 * language to `globals.locale`, as `storybook-react-i18next` does.
 */
import { createElement, Fragment } from 'react';
import { I18nextProvider } from 'react-i18next';

import { isRecord } from '../../../shared/guards';
import type { Decorator, LoaderFunction } from '../../../shared/types';
import { definePreviewAddon } from '../../../story/run/addon';
import { useEffect, useGlobals, useState } from '../../../story/run/previewHooks';
import i18nPreview from '../i18n/preview';

/** The part of an i18next instance the decorator uses. */
type I18next = {
  language?: string;
  on: (event: 'languageChanged', listener: () => void) => void;
  off: (event: 'languageChanged', listener: () => void) => void;
  changeLanguage: (language: string) => unknown;
  cloneInstance?: (options: { lng: string }) => unknown;
};

function isI18next(value: unknown): value is I18next {
  return (
    isRecord(value) &&
    typeof value['on'] === 'function' &&
    typeof value['off'] === 'function' &&
    typeof value['changeLanguage'] === 'function'
  );
}

const MISSING = `The 'i18n' parameter is missing in 'parameters' configuration of preview.js. Define the 'i18n' parameter as follows:
parameters: {
    i18n,
},
`;

/** Per instance, its copies for docs pages by language. */
const copies = new WeakMap<I18next, Map<string, unknown>>();

/** A copy of the instance in `language`, with the same translations. */
function copyIn(language: string, i18n: I18next): unknown {
  const known = copies.get(i18n) ?? new Map<string, unknown>();
  copies.set(i18n, known);
  const copy = known.get(language) ?? i18n.cloneInstance?.({ lng: language }) ?? i18n;
  known.set(language, copy);
  return copy;
}

const useI18nextDecorator: Decorator = (Story, context) => {
  const value: unknown = context.parameters['i18n'];
  const i18n = isI18next(value) ? value : undefined;
  if (i18n === undefined) console.error(MISSING);
  const language = i18n?.language;
  const [{ locale }] = useGlobals();
  const [key, setKey] = useState(0);
  // The stories of a docs page are on screen together, each in its own locale, and effects do not
  // run there: each one gets a copy in its language instead of switching the shared instance.
  const copy =
    context.viewMode === 'docs' && i18n !== undefined && typeof locale === 'string' && locale !== ''
      ? copyIn(locale, i18n)
      : undefined;
  useEffect(() => {
    if (i18n === undefined) return undefined;
    const onLanguageChanged = (): void => {
      setKey(Date.now());
    };
    i18n.on('languageChanged', onLanguageChanged);
    return () => {
      i18n.off('languageChanged', onLanguageChanged);
    };
  }, [i18n]);
  useEffect(() => {
    if (
      i18n !== undefined &&
      copy === undefined &&
      typeof locale === 'string' &&
      locale !== '' &&
      language !== undefined &&
      locale !== language
    ) {
      void i18n.changeLanguage(locale);
    }
  }, [language, locale, i18n, copy]);
  // The provider takes any i18next instance; the guard above only checks what the decorator calls.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const instance = (copy ?? value) as never;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const provider = createElement(I18nextProvider, { i18n: instance }, Story() as never);
  return createElement(Fragment, { key }, provider);
};

/**
 * Before the story renders, so that it starts in its language. Switching afterwards renders it anew
 * (above), which would undo what its play function did by then.
 */
const inLocale: LoaderFunction = async ({ parameters, globals, viewMode }) => {
  const i18n: unknown = parameters['i18n'];
  const { locale } = globals;
  if (viewMode === 'docs' || !isI18next(i18n) || typeof locale !== 'string' || locale === '')
    return;
  if (i18n.language !== undefined && i18n.language !== locale) await i18n.changeLanguage(locale);
};

export default definePreviewAddon({
  loaders: [...(i18nPreview.loaders ?? []), inLocale],
  decorators: [
    ...(i18nPreview.decorators ?? []),
    (Story, context) => useI18nextDecorator(Story, context),
  ],
});
