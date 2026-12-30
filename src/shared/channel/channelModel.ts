/**
 * The models of the channel's messages (./channel.ts). The types there are plain and written by hand,
 * since users' types reach them: what these models give must fit them, or it does not compile.
 *
 * A message that is dropped leaves the canvas or the UI waiting for it, so only what names a thing (an
 * id, an event) is refused. Texts are cut, numbers are brought within their limits, and extras are left
 * out. What belongs to the user or to an addon (args, globals, parameters) is not looked into.
 */
import {
  array,
  boolean,
  custom,
  fallback,
  literal,
  object,
  optional,
  picklist,
  pipe,
  transform,
  unknown,
  variant,
} from '#vendor/valibot.js';

import type { ThemeVars } from '../../theming';
import { isRecord } from '../guards';
import { listOf, tableOf } from '../model/lists';
import { LOCALES } from '../model/locale';
import { ChannelEvent, ShownDescription, ShownTitle, StoryId, Word } from '../model/names';
import { amount, nearest, shownText, text } from '../model/text';
import type { ArgType, Args, GlobalType } from '../types';
import { MAX_CODE } from './writtenCode';

const Open = custom<Args>(isRecord);
/** What a catalog of an older version did not send yet is empty. */
const Values = fallback(Open, {});

/** A table whose values are objects; the ones that are not are left out. */
const tableOfObjects = <Item extends object>() =>
  pipe(
    Values,
    transform((table) =>
      Object.fromEntries(
        Object.entries(table).filter((pair): pair is [string, Item] => isRecord(pair[1])),
      ),
    ),
  );
const ArgTypes = tableOfObjects<ArgType>();
const GlobalTypes = tableOfObjects<GlobalType>();
const Theme = fallback(optional(custom<ThemeVars>(isRecord)), undefined);

const Mode = picklist(['light', 'dark']);
const Shade = fallback(optional(picklist(['off-white', 'white'])), undefined);
const ViewMode = picklist(['story', 'docs']);
const Milliseconds = nearest('Milliseconds', { min: 0, max: 8.64e15, or: 0 });
const StepIndex = amount('StepIndex', { min: 0, max: 1_000_000, whole: true });
const Key = text('Key', { min: 0, max: 100 });
const shown = optional(ShownDescription);

/** Code that is run is refused when it is too long, never cut. */
const StoryCode = text('StoryCode', { min: 0, max: 1_000_000 });

const Reveal = object({ id: StoryId, words: listOf(Word), under: ShownTitle });

const AddonEvent = object({
  type: literal('addonEvent'),
  event: ChannelEvent,
  args: fallback(array(unknown()), []),
});

/** Code that someone wrote in Controls: refused when it is too long, as a cut one is another program. */
const Written = text('Written', { min: 0, max: MAX_CODE });
const WrittenArgs = fallback(
  optional(tableOf(Word, object({ text: Written, error: shown }))),
  undefined,
);

export const ToPreviewModel = variant('type', [
  object({
    type: literal('selectStory'),
    id: StoryId,
    viewMode: ViewMode,
    given: optional(Open),
    args: optional(Open),
    urlArgs: optional(Open),
    code: fallback(optional(tableOf(Word, Written)), undefined),
    autoplay: optional(boolean()),
    storyCode: optional(StoryCode),
    globals: optional(Open),
    locale: fallback(optional(picklist(LOCALES)), undefined),
    colorMode: fallback(optional(Mode), undefined),
    colorShade: Shade,
    colorTheme: Theme,
    reveal: fallback(optional(Reveal), undefined),
  }),
  object({ type: literal('updateArgs'), args: Open }),
  object({ type: literal('setCode'), arg: Word, code: Written }),
  object({ type: literal('resetArgs'), keys: optional(listOf(Word)) }),
  object({ type: literal('editCode'), id: StoryId, code: optional(StoryCode) }),
  object({ type: literal('setGlobals'), globals: Open }),
  object({ type: literal('setColorMode'), mode: Mode, shade: Shade, theme: Theme }),
  object({ type: literal('rerun'), autoplay: optional(boolean()) }),
  object({ type: literal('indexChanged') }),
  object({
    type: literal('playControl'),
    action: picklist(['start', 'back', 'next', 'end', 'goto']),
    index: optional(StepIndex),
  }),
  object({ type: literal('setA11y'), enabled: boolean() }),
  AddonEvent,
]);

/** The code of a story is shown and copied: longer than any file someone wrote, and never cut in use. */
const Code = shownText('Code', { max: 10_000_000 });
const Source = fallback(
  optional(
    object({
      code: Code,
      language: ShownTitle,
      editable: fallback(optional(boolean()), undefined),
    }),
  ),
  undefined,
);

const PlayStep = object({
  label: ShownDescription,
  status: picklist(['running', 'passed', 'failed', 'pending']),
  depth: optional(nearest('Depth', { min: 0, max: 1000, or: 0 })),
  ms: optional(Milliseconds),
  error: shown,
});

const Violation = object({
  id: Word,
  impact: ShownTitle,
  help: ShownDescription,
  helpUrl: ShownDescription,
  nodes: listOf(object({ target: ShownDescription, html: ShownDescription })),
});
const Violations = listOf(Violation);

export const ToManagerModel = variant('type', [
  object({
    type: literal('previewReady'),
    globalTypes: GlobalTypes,
    initialGlobals: Values,
    locales: optional(tableOf(Word, ShownTitle)),
    parameters: optional(Open),
  }),
  object({ type: literal('previewFailed'), message: ShownDescription }),
  object({ type: literal('storiesUpdated') }),
  object({
    type: literal('storyPrepared'),
    id: StoryId,
    args: Values,
    code: WrittenArgs,
    initialArgs: Values,
    argTypes: ArgTypes,
    parameters: Values,
    storyGlobals: Values,
    source: Source,
  }),
  object({ type: literal('codeChecked'), id: StoryId, error: shown }),
  object({ type: literal('storyRendered'), id: StoryId, ms: Milliseconds }),
  object({ type: literal('storyError'), id: StoryId, message: ShownDescription, stack: shown }),
  object({
    type: literal('docsRendered'),
    id: StoryId,
    ms: Milliseconds,
    parameters: optional(Open),
  }),
  object({
    type: literal('action'),
    id: StoryId,
    name: ShownTitle,
    args: fallback(array(unknown()), []),
    time: Milliseconds,
    limit: optional(nearest('ActionLimit', { min: 0, max: 1e9, or: 50 })),
    keep: optional(literal(true)),
  }),
  object({
    type: literal('playStatus'),
    id: StoryId,
    status: picklist(['running', 'paused', 'passed', 'failed']),
    steps: listOf(PlayStep),
    error: shown,
    stack: shown,
  }),
  object({
    type: literal('argsUpdated'),
    id: StoryId,
    args: Values,
    code: WrittenArgs,
    source: Source,
    argTypes: optional(ArgTypes),
  }),
  object({ type: literal('navigate'), id: StoryId }),
  object({
    type: literal('shortcut'),
    key: Key,
    code: optional(Key),
    shift: boolean(),
    alt: boolean(),
    meta: boolean(),
  }),
  object({
    type: literal('a11yResults'),
    id: StoryId,
    mode: picklist(['error', 'todo', 'off']),
    violations: Violations,
    passes: Violations,
    incomplete: Violations,
  }),
  AddonEvent,
]);
