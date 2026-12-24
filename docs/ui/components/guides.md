# Guides on the screen

`Guide` walks a person through a task on the screen itself: a card points at one thing after the other, and can wait until they have pressed it or filled it in. `GuideTips` explains single fields and buttons. With `GuideEditor`, people who write no code make guides on the screen.

Both find what they are about with a CSS selector, so the screen that they explain does not have to change.

```tsx file=src/FirstExpense.tsx live=320
import {
  Button,
  Dialog,
  DialogActions,
  FormField,
  Guide,
  Stack,
  TextField,
  type GuideStep,
} from '@soroe/ui/react';
import { useState } from 'react';

const STEPS: GuideStep[] = [
  { title: 'Your first expense', text: 'It takes a minute. You do it yourself.' },
  { target: '#new-expense', title: 'Start here', text: 'Press this button.', action: 'press' },
  { target: '#amount', title: 'How much was it?', text: 'With tax.', action: 'fill' },
  { target: '#send', title: 'Send it', text: 'Your manager gets it.', action: 'press' },
];

export default function FirstExpense() {
  const [open, setOpen] = useState(false);
  return (
    <Stack row>
      <Button id="new-expense" opens="expense">
        New expense
      </Button>
      <Button onClick={() => setOpen(true)}>Show me how</Button>
      <Dialog id="expense" title="New expense">
        <form method="dialog">
          <FormField id="amount" label="Amount">
            {(control) => <TextField {...control} inputMode="numeric" />}
          </FormField>
          <DialogActions>
            <Button id="send" type="submit" tone="primary">
              Send
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <Guide steps={STEPS} open={open} onEnd={() => setOpen(false)} />
    </Stack>
  );
}
```

- Nobody is locked in. The page works while the guide is open, also where it is darker. Escape or the cross ends it, and the focus goes back to where it was
- The card is beside what it explains, never over it while there is room. `side` says which side you would like
- When a step starts, the focus goes to the card, so that screen readers read it. Tab goes on to what the card is about, and Shift+Tab back. In an open menu the focus stays at the item
- A guide does not make up for a screen that is hard to use. If everybody needs it, change the screen

<!-- props: Guide -->

## What takes the person on

Each step says it with `action`:

- Without it the person reads, and presses `Next`
- `press`: they press the thing themselves, and the guide goes on. There is no `Next`
- `fill`: they fill it in. `Next` says what is missing, or what the browser says is wrong with it. The `target` can be the field, or something around several fields

A step without a `target` is in the middle of the window: a welcome, or a goodbye.

What a step is about may come later, such as in a dialog that the step before has opened. The guide waits for it. After 2 seconds the card says that it is not on the screen, and the person can go on.

## Over several pages

Where the pages of your app change without loading, put the `Guide` around them all, and it goes on. Where the browser loads each page, keep the step yourself:

```tsx file=src/PageGuide.tsx
import { Guide, type GuideStep } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

const KEY = 'guide-step';

export default function PageGuide({ steps }: { steps: GuideStep[] }) {
  const [step, setStep] = useState<number>();
  useEffect(() => {
    const kept = sessionStorage.getItem(KEY);
    if (kept !== null) setStep(Number(kept));
  }, []);
  const keep = (next: number) => {
    sessionStorage.setItem(KEY, String(next));
    setStep(next);
  };
  const end = () => {
    sessionStorage.removeItem(KEY);
    setStep(undefined);
  };
  return (
    <>
      <button type="button" onClick={() => keep(0)}>
        Show me how
      </button>
      <Guide steps={steps} open={step !== undefined} step={step} onStep={keep} onEnd={end} />
    </>
  );
}
```

A press on a link is told to `onStep` before the page is left.

## Keep guides out of the code

Steps with a selector and plain text are JSON. So they can come from a file or your server, and somebody who does not write the code can change them:

```json
[
  {
    "target": "#new-expense",
    "title": "Start here",
    "text": "Press this button.",
    "action": "press"
  },
  { "title": "That was all" }
]
```

A guide gets old when the screen changes. Three things help:

- Point at an `id` or a `data-` attribute that is there for the guide, not at classes or the place in the page
- Send what `onMissing` says to your logs: it is called with the step that points at nothing
- `onEnd` says whether the person got to the end (`done`) or had enough (`closed`), and at which step

A selector that is not valid finds nothing. It does not take the page down.

## Make guides on the screen

`GuideEditor` makes the steps on the screen itself, for the people in your team who write guides and not code. `Guide` does not need it: an app that only shows guides leaves it out.

```tsx file=src/GuideMaker.tsx live=560
import { Button, Guide, GuideEditor, Notice, Stack, type GuideDraft } from '@soroe/ui/react';
import { useState } from 'react';

const KEY = 'my-guide';

export default function GuideMaker() {
  const [steps, setSteps] = useState<GuideDraft[]>([]);
  const [shown, setShown] = useState<'editor' | 'guide'>();
  const keep = (next: GuideDraft[]) => {
    setSteps(next);
    // Or send it to your server
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  return (
    <Stack>
      <Stack row>
        <Button id="invite">Invite somebody</Button>
        <Button onClick={() => setShown('editor')}>Edit the guide</Button>
        <Button onClick={() => setShown('guide')}>Show the guide</Button>
      </Stack>
      <div id="members">
        <Notice>Nobody is here yet.</Notice>
      </div>
      <GuideEditor
        steps={steps}
        onChange={keep}
        open={shown === 'editor'}
        onClose={() => setShown(undefined)}
      />
      <Guide steps={steps} open={shown === 'guide'} onEnd={() => setShown(undefined)} />
    </Stack>
  );
}
```

- “Add a step”, then press what the step is about. The press chooses it, and the page does nothing. With Shift, a press opens a menu or a dialog as usual. With the keyboard, go there with Tab and press Enter
- The panel goes into the dialog that opens, so that its fields can be explained too
- “Try from here” shows the guide as others see it, from the step that is chosen
- `onChange` is called with every change, also while somebody types. Keeping the steps is up to your app: they are JSON
- Show the editor only to those who may write guides. It checks nobody

It names a place by its `id`, by `data-guide-target`, `data-testid`, `data-test` or `data-cy`, or by the `name` of a field. An `id` that a framework has counted up is left out. Where there is nothing of the kind, it takes the way to the place through the page, and the panel says that the guide may lose it. Give such a place a `data-guide-target`.

What is in an `<iframe>` or a shadow root cannot be chosen.

<!-- props: GuideEditor -->

## Explain single fields

`GuideTips` shows a few words while the pointer or the focus is on something. Once on the page is enough:

```tsx file=src/CostCenter.tsx live=140
import { FormField, GuideTips, TextField } from '@soroe/ui/react';

const TIPS = [{ target: '#cost-center', text: 'Four digits. It is on the back of your badge.' }];

export default function CostCenter() {
  return (
    <>
      <FormField id="cost-center" label="Cost center">
        {(control) => <TextField {...control} inputMode="numeric" />}
      </FormField>
      <GuideTips tips={TIPS} />
    </>
  );
}
```

- Screen readers read the words together with the name of the field. Escape takes them away
- On a touch screen the words of a field show once it is entered. Those of a button may never show, so nothing that everybody has to know goes there
- While a `Guide` is open, the tips keep quiet
- Where you write the field yourself, the `hint` of [`FormField`](../forms.md) is always in sight, and better

<!-- props: GuideTips -->
