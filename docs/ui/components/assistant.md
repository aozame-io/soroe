# Chat with an assistant

What a chat with an assistant shows besides the messages: what it thought, the tools it used and the
ones it asks about first, the pages of its answer, and the buttons below a reply. They go into the
[`ChatMessage`](./chat.md) of the assistant. None of them talks to a model. The app gives them what
its model sent, whichever service or library it uses.

```tsx file=src/Reply.tsx live=460
import {
  ChatBranch,
  ChatFeedback,
  ChatMessage,
  ChatReasoning,
  ChatSources,
  ChatTool,
  CopyButton,
  type ChatRating,
  type ChatToolState,
} from '@soroe/ui/react';
import { useState } from 'react';

const ANSWERS = [
  'Sencha first, then oolong, then Assam.',
  'From the lightest tea to the strongest.',
];

export default function Reply() {
  const [calendar, setCalendar] = useState<ChatToolState>('waiting');
  const [version, setVersion] = useState(0);
  const [rating, setRating] = useState<ChatRating | undefined>(undefined);
  const answer = ANSWERS[version] ?? '';
  return (
    <ChatMessage
      name="Assistant"
      plain
      actions={
        <>
          <ChatBranch index={version} count={ANSWERS.length} onChange={setVersion} />
          <CopyButton text={answer} />
          <ChatFeedback value={rating} onChange={setRating} />
        </>
      }
    >
      <ChatReasoning label="Thought for 4 seconds">
        The tasting is on Friday. I need the order of the teas and a free hour.
      </ChatReasoning>
      <ChatTool name="Search the web" detail="tea tasting order">
        Two pages were found.
      </ChatTool>
      <ChatTool
        name="Add to the calendar"
        detail="Friday, 3 pm"
        state={calendar}
        question="Add “Tea tasting” to your calendar on Friday at 3 pm?"
        onAllow={() => setCalendar('done')}
        onDeny={() => setCalendar('denied')}
      />
      <p>{answer}</p>
      <ChatSources
        items={[
          { title: 'Water temperature for green tea', href: 'https://example.com/green' },
          { title: 'How long to steep oolong', href: 'https://example.org/oolong' },
        ]}
      />
    </ChatMessage>
  );
}
```

What was there before does the rest of such a screen:

- the answer itself is drawn by [`Markdown`](../markdown.md), also while it comes in
- stopping a reply, files, suggestions, and a message that failed with its button to try again are
  in [Chat](./chat.md)
- the model is chosen in a `Select` or a `Menu`, and the list of chats is a `NavList`
- writing a reply again is an `IconButton` in `actions`, beside the `CopyButton`

## What the assistant thought

`ChatReasoning` folds the thought away below one line. With `streaming` it is open and its line says
`Thinking`. When that is over it closes, unless the person opened or closed it themselves. Say how
long it took in `label`.

<!-- props: ChatReasoning -->

## Tools

A `ChatTool` is one thing the assistant does besides writing: a search, a calculation, a call to
another service. `name` says it in words, and `detail` what it was called with. Its `state` is one
of five:

- `running`: it turns
- `waiting`: it runs only after the person allows it
- `done`, the state it has when nothing is said
- `failed`
- `denied`: the person did not allow it, so it did not run

What went in and what came out goes into the children, and is folded away until the tool is pressed.

### Asking first

Give a `waiting` tool `onAllow` and `onDeny`, and it shows the two buttons below the `question`. The
component does not run anything and keeps no answer: the app tells its model, and sets the next
`state`. Ask before whatever cannot be undone, sends something to other people, or costs money.

The buttons go away with the answer, so the focus goes to the tool. Inside `ChatMessages`, a screen
reader hears the name of the tool and that it waits as soon as it asks, not at the end of the reply,
and then what became of it.

<!-- props: ChatTool -->

## Sources

`ChatSources` lists the pages an answer was taken from, in the order of the numbers the answer uses
for them. A model can write any address. Only one of the web (`https:`, `http:`) or of the site
itself becomes a link, and the rest is shown as text. With `newTab` the conversation stays open.

<!-- props: ChatSources -->

## Below a reply

`ChatBranch` goes through the versions of one message: the replies that were written when the person
asked again, or the texts of a question that was changed. The app keeps the versions and shows the
one at `index`. With one version nothing is drawn. `ChatFeedback` is the two buttons for a good and
a bad reply. A press on the chosen one takes the choice back.

<!-- props: ChatBranch ChatFeedback -->

## Changing a question

`ChatEdit` takes the place of a message of the person while it is changed. The focus starts in the
field. Ctrl or ⌘ with Enter sends, and Escape leaves the message as it was. In `onSave` the app
usually drops what came after the message and asks its model again.

```tsx file=src/Question.tsx
import { PencilIcon } from '@soroe/icons/react';
import { ChatEdit, ChatMessage, IconButton } from '@soroe/ui/react';
import { useState } from 'react';

export default function Question({ ask }: { ask: (text: string) => void }) {
  const [text, setText] = useState('Plan a tea tasting');
  const [isEdited, setIsEdited] = useState(false);
  if (!isEdited) {
    return (
      <ChatMessage
        name="You"
        mine
        actions={
          <IconButton
            icon={<PencilIcon />}
            label="Edit message"
            onClick={() => setIsEdited(true)}
          />
        }
      >
        {text}
      </ChatMessage>
    );
  }
  return (
    <ChatEdit
      label="Edit message"
      value={text}
      onCancel={() => setIsEdited(false)}
      onSave={(next) => {
        setText(next);
        setIsEdited(false);
        ask(next);
      }}
    />
  );
}
```

<!-- props: ChatEdit -->

## From what a model sends

Services name the pieces of a reply in their own ways, and most send the same few kinds. Keep them
in the app as a list, and draw each kind with its component:

```tsx file=src/Parts.tsx
import { ChatReasoning, ChatTool, type ChatToolState } from '@soroe/ui/react';

export type Part =
  | { kind: 'thought'; text: string; isComing: boolean }
  | { kind: 'tool'; id: string; name: string; input: string; state: ChatToolState; output?: string }
  | { kind: 'text'; text: string };

type Props = {
  parts: Part[];
  /** Tells the model the answer to a tool that asked first. */
  onAnswer: (id: string, isAllowed: boolean) => void;
};

export default function Parts({ parts, onAnswer }: Props) {
  return (
    <>
      {parts.map((part, at) => {
        if (part.kind === 'thought') {
          return (
            <ChatReasoning key={at} streaming={part.isComing}>
              {part.text}
            </ChatReasoning>
          );
        }
        if (part.kind === 'tool') {
          return (
            <ChatTool
              key={part.id}
              name={part.name}
              detail={part.input}
              state={part.state}
              onAllow={() => onAnswer(part.id, true)}
              onDeny={() => onAnswer(part.id, false)}
            >
              {part.output}
            </ChatTool>
          );
        }
        return <p key={at}>{part.text}</p>;
      })}
    </>
  );
}
```

Give the `ChatMessage` around them `streaming` while the text comes in. Screen readers then get the
whole reply once, at its end.
