# Choosing

Which one fits depends on how many things there are, and on when the choice takes effect:

- On or off, at once: `Switch`
- On or off, in a form that is sent: `Choice` with `type="checkbox"`
- One of 2 to 5, at once: `SegmentedControl`
- One or more of up to about 7, in a form: `Choices` with `Choice`
- One of up to about 15, plain text: `Select`
- One, with icons or a second line: `RichSelect`, or `ListBox` when the list should always be open
- One out of items that hold others: `TreeSelect`
- One of many: `ComboBox`
- Several of many: `MultiSelect`
- About right is enough: `Slider`, `RangeSlider`

If two fit, take the plainer one. Everyone knows how a `Select` works, and phones show their own list for it.

## On or off

```tsx file=src/Settings.tsx live
import { Stack, Switch } from '@soroe/ui/react';
import { useState } from 'react';

export default function Settings() {
  const [mail, setMail] = useState(true);
  return (
    <Stack>
      <Switch checked={mail} onChange={(event) => setMail(event.target.checked)}>
        Email me about new orders
      </Switch>
      <Switch disabled={!mail}>Also at the weekend</Switch>
    </Stack>
  );
}
```

<!-- props: Switch -->

## Radio buttons and checkboxes

`Choice` is one of them, `Choices` puts them together. Give the group its name with a [`Fieldset`](../forms.md#several-controls-one-question).

```tsx file=src/Toppings.tsx live
import { Choice, Choices, Fieldset } from '@soroe/ui/react';
import { useState } from 'react';

const TOPPINGS = ['Cheese', 'Mushrooms', 'Olives'];

export default function Toppings() {
  const [chosen, setChosen] = useState(['Cheese']);
  return (
    <Fieldset legend="Toppings">
      <Choices inline>
        {TOPPINGS.map((name) => (
          <Choice
            key={name}
            type="checkbox"
            name="topping"
            value={name}
            checked={chosen.includes(name)}
            onChange={(on) =>
              setChosen((all) => (on ? [...all, name] : all.filter((other) => other !== name)))
            }
          >
            {name}
          </Choice>
        ))}
      </Choices>
    </Fieldset>
  );
}
```

<!-- props: Choice Choices -->

## Choices as cards

`ChoiceCard` is a radio button or a checkbox as a card, for a few choices that need a line of explanation each. The whole card can be pressed, and the keys are those of the control in it.

```tsx file=src/Plans.tsx live
import { ChoiceCard, Choices, Fieldset } from '@soroe/ui/react';
import { useState } from 'react';

const PLANS = [
  { id: 'free', title: 'Free', more: 'Three projects, one member.' },
  { id: 'team', title: 'Team', more: 'Any number of projects, ten members.' },
];

export default function Plans() {
  const [plan, setPlan] = useState('team');
  return (
    <Fieldset legend="Plan">
      <Choices inline>
        {PLANS.map(({ id, title, more }) => (
          <ChoiceCard
            key={id}
            type="radio"
            name="plan"
            value={id}
            title={title}
            checked={plan === id}
            onChange={() => setPlan(id)}
          >
            {more}
          </ChoiceCard>
        ))}
      </Choices>
    </Fieldset>
  );
}
```

<!-- props: ChoiceCard -->

## One of a few

```tsx file=src/Period.tsx live
import { SegmentedControl } from '@soroe/ui/react';
import { useState } from 'react';

const PERIODS = [
  { id: 'day', title: 'Day' },
  { id: 'week', title: 'Week' },
  { id: 'month', title: 'Month' },
] as const;

export default function Period() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['id']>('week');
  return <SegmentedControl label="Period" items={PERIODS} selected={period} onSelect={setPeriod} />;
}
```

To switch between views of a page, use [`Tabs`](./navigation.md#views-of-one-page).

<!-- props: SegmentedControl -->

## One out of a list

`Select` takes `<option>`s, as in HTML. `RichSelect` takes items, which can have an icon, a second line and a group.

```tsx file=src/Plan.tsx live=320
import { FormField, RichSelect, Select, Stack, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const PLANS: ListItem[] = [
  { id: 'free', title: 'Free', description: 'For one person' },
  { id: 'team', title: 'Team', description: 'Up to 20 people' },
  { id: 'company', title: 'Company', description: 'With single sign-on' },
];

export default function Plan() {
  const [plan, setPlan] = useState<string>();
  return (
    <Stack>
      <FormField label="Country">
        {(control) => (
          <Select {...control} name="country" defaultValue="jp">
            <option value="ca">Canada</option>
            <option value="jp">Japan</option>
            <option value="us">United States</option>
          </Select>
        )}
      </FormField>
      <FormField label="Plan">
        {(control) => (
          <RichSelect
            {...control}
            items={PLANS}
            value={plan}
            onChange={setPlan}
            placeholder="Choose one"
            name="plan"
          />
        )}
      </FormField>
    </Stack>
  );
}
```

<!-- props: Select RichSelect ListItem -->

## One out of a tree

`TreeSelect` is a field that opens a tree: a folder to move a file to, a category with categories in it. The way to what is chosen is open, and the keys are those of [`Tree`](./data.md#folders). With `leavesOnly`, an item that holds others only opens and closes.

```tsx file=src/MoveTo.tsx live
import { FolderIcon } from '@soroe/icons/react';
import { FormField, TreeSelect, type TreeItem } from '@soroe/ui/react';
import { useState } from 'react';

const FOLDERS: TreeItem[] = [
  {
    id: 'docs',
    title: 'Docs',
    icon: <FolderIcon />,
    children: [
      { id: 'guide', title: 'Guide', icon: <FolderIcon />, children: [] },
      { id: 'drafts', title: 'Drafts', icon: <FolderIcon />, children: [] },
    ],
  },
  { id: 'pictures', title: 'Pictures', icon: <FolderIcon />, children: [] },
];

export default function MoveTo() {
  const [folder, setFolder] = useState<string | undefined>('guide');
  return (
    <FormField label="Move to">
      {(field) => (
        <TreeSelect
          {...field}
          items={FOLDERS}
          value={folder}
          onChange={setFolder}
          placeholder="Choose a folder"
        />
      )}
    </FormField>
  );
}
```

<!-- props: TreeSelect -->

## A list that is always open

```tsx file=src/Views.tsx live
import { FileTextIcon, GridIcon, MapPinIcon } from '@soroe/icons/react';
import { ListBox, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const VIEWS: ListItem[] = [
  { id: 'list', title: 'List', icon: <FileTextIcon />, description: 'One below the other' },
  { id: 'grid', title: 'Grid', icon: <GridIcon />, description: 'With pictures' },
  { id: 'map', title: 'Map', icon: <MapPinIcon />, description: 'Where they are', disabled: true },
];

export default function Views() {
  const [selected, setSelected] = useState(['list']);
  return <ListBox label="View" items={VIEWS} selected={selected} onSelect={setSelected} />;
}
```

<!-- props: ListBox -->

## Find by typing

`ComboBox` finds one item, `MultiSelect` finds several. Full-width and half-width, capital and small letters are the same to
them, and they wait while a Japanese or Chinese word is being converted.

```tsx file=src/Countries.tsx live=380
import { ComboBox, FormField, MultiSelect, Stack, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

const COUNTRIES: ListItem[] = [
  { id: 'br', title: 'Brazil' },
  { id: 'ca', title: 'Canada' },
  { id: 'fr', title: 'France' },
  { id: 'jp', title: 'Japan', keywords: 'Nippon 日本' },
  { id: 'ke', title: 'Kenya' },
  { id: 'us', title: 'United States', keywords: 'America USA' },
];

const texts = {
  items: COUNTRIES,
  placeholder: 'Type to find',
};

export default function Countries() {
  const [home, setHome] = useState<ListItem>();
  const [visited, setVisited] = useState<ListItem[]>([]);
  return (
    <Stack>
      <FormField label="Home">
        {(control) => <ComboBox {...control} {...texts} value={home} onChange={setHome} />}
      </FormField>
      <FormField label="Visited">
        {(control) => <MultiSelect {...control} {...texts} value={visited} onChange={setVisited} />}
      </FormField>
    </Stack>
  );
}
```

Only what is in the list can be chosen. When the focus leaves the field, other words are gone. For free text use a
`TextField`.

When the list is on your server, search there: `onSearch` gives you the words at each change, `items` takes what
you found, and `loading` says that you are still looking. Wait a moment before you ask the server, and ignore answers that come
back too late. When the search fails, give `error` the sentence for the user and `onRetry` the way to search again: the list shows both,
and Enter tries again. More in [Feedback](./feedback.md#loading-and-failing-inside-a-component).

```tsx file=src/PersonField.tsx
import { ComboBox, FormField, type ListItem } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

export function PersonField({ find }: { find: (text: string) => Promise<ListItem[]> }) {
  const [person, setPerson] = useState<ListItem>();
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ text: string; items: ListItem[] }>({ text: '', items: [] });

  useEffect(() => {
    let isLate = false;
    const timer = setTimeout(async () => {
      const items = await find(text);
      if (!isLate) setFound({ text, items });
    }, 200);
    return () => {
      isLate = true;
      clearTimeout(timer);
    };
  }, [find, text]);

  return (
    <FormField label="Person">
      {(control) => (
        <ComboBox
          {...control}
          items={found.items}
          onSearch={setText}
          loading={found.text === text ? undefined : 'Searching…'}
          value={person}
          onChange={setPerson}
        />
      )}
    </FormField>
  );
}
```

Pass a `find` that stays the same between renders, such as a function outside of the component.

<!-- props: ComboBox MultiSelect -->

## Sliders

```tsx file=src/Budget.tsx live
import { RangeSlider, Slider, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Budget() {
  const [volume, setVolume] = useState(40);
  const [price, setPrice] = useState<[number, number]>([20, 80]);
  return (
    <Stack>
      <Slider
        aria-label="Volume"
        value={volume}
        onChange={setVolume}
        format={(value) => `${value}%`}
      />
      <RangeSlider
        label="Price"
        value={price}
        onChange={setPrice}
        step={5}
        format={(value) => `$${value}`}
      />
    </Stack>
  );
}
```

For an exact number, use a [`NumberField`](./text-fields.md).

<!-- props: Slider RangeSlider -->

## A rating

`Rating` is a rating in stars. Each star is a radio button, so the arrow keys change it and a form sends it under `name`. With
`readOnly` it shows a rating somebody else gave, and draws a value such as 3.5 as it is. Write the number beside the stars.

```tsx file=src/Review.tsx live
import { Rating, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Review() {
  const [stars, setStars] = useState(4);
  return (
    <Stack>
      <Rating label="Your rating" value={stars} onChange={setStars} />
      <Stack row gap="s">
        <Rating label="Average rating" value={3.5} readOnly /> 3.5 (128)
      </Stack>
    </Stack>
  );
}
```

<!-- props: Rating -->

## Colors

```tsx file=src/BrandColor.tsx live
import { ColorPicker } from '@soroe/ui/react';
import { useState } from 'react';

const SWATCHES = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
];

export default function BrandColor() {
  const [color, setColor] = useState('#5b5bd6');
  return <ColorPicker label="Brand color" value={color} onChange={setColor} swatches={SWATCHES} />;
}
```

<!-- props: ColorPicker -->
