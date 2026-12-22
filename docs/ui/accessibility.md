# Accessibility

_Added after 0.0.3 ([what's new](../whats-new.md))._

The goal of Soroe UI is **WCAG 2.2, level AA**, and four criteria of level AAA: text at 7:1 (1.4.6; the accent color
stays at 4.5:1), everything by keyboard without exception (2.1.3), a focus line that is easy to see (2.4.13),
and no motion for people who ask for less (2.3.3).

Components can only do a part of it. A page made of accessible components can still be hard to use.

## What the components do

- **Names**: a component that needs a name for screen readers has a required prop for it, most often `label`
- **Keys**: arrows, Home, End, Enter, Space and Escape work as in the
  [ARIA patterns](https://www.w3.org/WAI/ARIA/apg/patterns/). The Tab key goes to a group once, not to each of its items
- **Focus**: a dialog keeps it inside, and gives it back to the button that opened it
- **Messages**: errors, toasts and the number of results are read out without moving the focus
- **Size**: everything that can be pressed is at least 24px wide and high
- **High contrast**: what is on, chosen or focused is still visible when the system takes the colors away

## What you do

- Write labels that make sense on their own. "Delete the report" is better than "Delete" in a list of reports
- Do not skip a `level` of `Heading`, and have one `level={1}` on each page
- Never say something only with a color. A `Badge` with `tone="danger"` still needs a word that says what is wrong
- After a form fails, move the focus to the first field to correct; see [Forms](./forms.md#check-and-send)
- Keep `NoticeArea` on the page while it is empty. A screen reader does not notice an area that appears together with its message
- Do not put what the user has to know into a `Tooltip` or a `Toast`. The one does not show on touch screens, and the other goes away
- Put a `SkipLink` first on the page, when there is a menu before the content

## What is checked

Every story of the components is checked with axe. The tests also go through the components with the keyboard, in light, in dark and with high contrast,
at a width of 320px, and with wide letter spacing. They run in Chrome.

**Not checked yet:** nobody has tried all the components with a real screen reader (NVDA, VoiceOver), with voice control, or in Safari
and Firefox. Automatic tests find only a part of the problems. If your app has to meet a legal requirement, test it with people who use these tools.

Found a problem? [Open an issue](https://github.com/aozame-io/soroe/issues), with the browser and the screen reader.

## Test your own pages

Write a story for each of your screens, and let Soroe run axe on it: see
[Accessibility tests](../writing-tests/accessibility-testing.md). For keys and focus, write a
[play function](../writing-stories/play-function.md).
