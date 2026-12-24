# Diagram editor

`@soroe/diagram` is an editor for diagrams in the look of Soroe UI: shapes that are joined by lines, on one page
or several. It has a form of its own for files, and opens and saves `.drawio` files as well. It is a package of its
own, so an app without diagrams carries none of it.

> `@soroe/diagram` is not on npm yet, and its name may still change. Until its first version it is in the
> repository, in `packages/diagram`.

```sh
bun add @soroe/diagram @soroe/ui
```

```tsx file=src/Plan.tsx
import { DiagramEditor, newDiagram, writeDiagram } from '@soroe/diagram/react';

export default function Plan() {
  return (
    <DiagramEditor
      label="Sign-in flow"
      defaultDiagram={newDiagram('Sign in')}
      onSave={(diagram) => {
        void fetch('/plan.soroe', { method: 'PUT', body: writeDiagram(diagram) });
      }}
    />
  );
}
```

The [catalog](https://aozame-io.github.io/soroe/demo/ui/) shows the editor with a small flow, empty, and to look
at only.

## Opening and saving

`readDiagram` reads a file and `writeDiagram` writes one. In between, the drawing is a value that never changes: an
edit makes a new one, and `onChange` passes it on, once for each step that can be undone and not while something is
dragged.

```tsx file=src/OpenPlan.tsx
import { DiagramEditor, readDiagram, writeDiagram, type Diagram } from '@soroe/diagram/react';
import { useEffect, useState } from 'react';

export default function OpenPlan() {
  const [diagram, setDiagram] = useState<Diagram>();
  useEffect(() => {
    const open = async () => {
      const answer = await fetch('/plan.soroe');
      setDiagram(await readDiagram(await answer.blob()));
    };
    void open();
  }, []);
  if (diagram === undefined) return <p>Loading…</p>;
  return (
    <DiagramEditor
      label="Sign-in flow"
      diagram={diagram}
      onChange={setDiagram}
      onSave={(now) => {
        void fetch('/plan.soroe', { method: 'PUT', body: writeDiagram(now) });
      }}
    />
  );
}
```

With `onSave`, Ctrl+S (⌘S) on the drawing and “Save” in the File menu call it. The same menu opens a file from the
device; with `onOpen`, the app opens one in a way of its own instead.

`readDiagram` takes the text of a file or the file itself (a `Blob`): one of our own, a `.drawio` file, also with
compressed pages, a page alone (`<mxGraphModel>`), and an SVG or PNG that carries its drawing. For anything else it
throws a `DiagramError`. Its `isNewer` is true when the file was made by a later version of the editor: such a file
is refused as a whole, so that saving it here takes nothing out of it.

## Two forms of files

A drawing is saved in the form it came in. One that began in this editor is saved in our own form, `.soroe`, and one
that was opened from a `.drawio` file stays one, so that the others who have the file can go on with it.

|                      | `.soroe`                                                          | `.drawio`                                |
| -------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| What it is           | JSON, with one line for each shape and line                       | The XML of diagrams.net                  |
| Good for             | Drawings beside code: a review shows which shape was changed      | Exchange with diagrams.net and its users |
| What it knows        | Everything this editor can do, also what `.drawio` has no way for | What diagrams.net can do                 |
| Who else can open it | Only this editor so far                                           | Many programs                            |

`formatOf` says which form a drawing is in (`'json'` or `'drawio'`), and `writeDiagram` takes one as its second
argument: `writeDiagram(diagram, 'drawio')`. `DIAGRAM_FILES` has the end of the name and the type of the files in each
form. The File menu downloads both.

A drawing that goes from one form to the other and back is the same drawing, with the same shapes, lines, layers,
pages and looks. What came from a `.drawio` file and is not known here goes along into the `.soroe` file, and is there
again when the drawing is saved as `.drawio`. Only elements that do not belong to a page or a shape are left behind.

> The extension `.soroe` may still change before the first version.

## Templates

“Insert a template” in the File menu has fifteen drawings to begin with: flows, the parts and steps of software, and
ideas and plans, such as a mind map, a board of tasks and a timeline. The one you press goes on the page below what is
there already, in the language of the editor, and is made of ordinary shapes and lines.

With `templates` the app adds its own, which come first. `drawing` is the text of a `.drawio` file, of which the first
page is taken:

```tsx file=src/OurTemplates.tsx
import { DiagramEditor, diagramFromText, writeDiagram } from '@soroe/diagram/react';

const answer = diagramFromText(`flowchart LR
  ask[Question] --> look[Look it up] --> tell[Answer]`);
const templates = [{ name: 'Answering a customer', drawing: writeDiagram(answer, 'drawio') }];

export default function OurTemplates() {
  return <DiagramEditor label="New diagram" templates={templates} />;
}
```

## From a text

“Insert from text” in the File menu makes shapes and lines of a text, and puts them below what is on the page. They are
like any others from then on: they can be moved, written on and joined. The text itself is not kept. It can be

- a diagram of [Mermaid](https://mermaid.js.org): a flowchart, a state diagram, a class diagram, an entity
  relationship diagram or a sequence diagram
- `CREATE TABLE` of SQL, with `ALTER TABLE … ADD FOREIGN KEY` for keys that are added later. Each table becomes a box with
  its columns, and each foreign key a line
- a table with commas (CSV), or rows that are copied from a spreadsheet. Each row becomes a shape with what its `name`
  column says, or its first one

Lines with a `#` before the table say more, in the words that diagrams.net has for them. `%name%` stands for what a row
has in that column:

```csv
# label: %name%<br>%job%
# style: rounded=1;fillColor=%color%;
# connect: {"from": "boss", "to": "name", "invert": true, "style": "endArrow=block;"}
# layout: verticalflow
name,job,boss,color
Ann,CFO,,#dae8fc
Bo,IT,Ann,#d5e8d4
Cy,HR,Ann,#d5e8d4
```

| Word                                                         | What it says                                                                                                                                            |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`, `style`                                             | The text of a shape, and its look as in a `.drawio` file                                                                                                |
| `stylename`, `styles`, `unknownstyle`, `labelname`, `labels` | A look or a text by what a column says                                                                                                                  |
| `connect`                                                    | A line to each row that is named in the `from` column, looked up in the `to` column. `label`, `fromlabel`, `tolabel`, `style` and `invert` are optional |
| `parent`, `parentstyle`, `identity`                          | The column that names the row it lies in, and the look of that one                                                                                      |
| `width`, `height`, `padding`                                 | A number, `auto`, or `@` and the name of a column                                                                                                       |
| `layout`                                                     | `auto`, `verticalflow`, `horizontalflow`, `organic`, `circle`, or `none` with the columns of `left` and `top`                                           |
| `levelspacing`                                               | The least space between two rows of a flow                                                                                                              |
| `ignore`, `link`                                             | Columns that are not kept with the shape, and the one with its address                                                                                  |

`list`, `container`, `nodespacing` and `edgespacing` do nothing. A picture with an address of another server is not
loaded.

What is written wrong is not guessed at: the window says which line it could not read. Names of forms that the editor
does not know are left out. So are links, icons, pictures and the theme of a Mermaid diagram.

In code, `diagramFromText` makes a new drawing. It works on a server too, and throws a `DiagramError` with the number of
the line in `line`:

```tsx nocheck
import { diagramFromText, drawSvg } from '@soroe/diagram/react';

const diagram = diagramFromText('flowchart LR\n  A[Order] --> B{Paid?}');
const svg = drawSvg(diagram);
```

## Pictures, printing and PDF

The File menu downloads the page as PNG or SVG. Both also come in a kind that can be edited again (`.drawio.png` and
`.drawio.svg`): they look like any other picture in a README or a wiki, and carry the whole drawing, which this editor
and diagrams.net open. Whoever gets such a picture gets every page of the drawing with it.

“Print or save as PDF…” opens the browser's window for printing. Each page of the drawing is on a sheet of its own
size, and texts and lines stay sharp at any zoom. Choose “Save as PDF” there to get a file.

`name` is the name of all these files, without the end.

## What is kept in a file

What this editor does not know stays in the file. Saving a file without an edit gives the same elements and
attributes back, and an edit changes only the things it is about.

Some of it looks different here than in the program the file comes from:

- Shapes from libraries, such as the icons of cloud services, are drawn as rectangles with their text.
- Pictures are shown when they are inside the file. One that is only linked to is not fetched.
- A label with several looks in it (one bold word, for example) becomes one look when its text is edited here.
- Formulas are drawn as plain text, unless the app brings [MathJax](#formulas).

## With a mouse

| To do this                      | Do this                                                                    |
| ------------------------------- | -------------------------------------------------------------------------- |
| Add a shape                     | Press it in the list, or drag it to its place                              |
| Join two shapes                 | Choose one and drag from the arrow beside it to the other                  |
| Add a joined shape              | Press the arrow beside a shape                                             |
| Write on a shape or a line      | Double-click it; Esc or a press elsewhere ends it                          |
| Add a text                      | Double-click an empty place                                                |
| Choose several                  | Drag a frame around them, or hold Shift                                    |
| Move a copy                     | Hold Alt while you drag                                                    |
| Move along one axis             | Hold Shift while you drag                                                  |
| Move freely                     | Hold Ctrl or ⌘ while you drag: past the grid and the guide lines           |
| Keep the proportions of a shape | Hold Shift while you drag a corner; with Alt its middle stays              |
| Move the view                   | The wheel, the middle button, or Space and drag                            |
| Zoom                            | Ctrl or ⌘ and the wheel, or a pinch; what is under the pointer stays there |

A line that ends at a shape follows it, and finds its way around the two shapes. Let go near the middle of a side,
it stays fixed there. A line that you let go beside every shape ends at that point.

While you drag, a shape stops where an edge or a middle of it is in line with another shape, and a guide line
shows with which.

On a touch screen a tap chooses, and what is chosen can then be dragged. One finger on anything else moves the
view, and two fingers zoom.

## The list of shapes

The list has the shapes in seven kinds: general ones, containers, the signs of flowcharts, those of
UML, those of BPMN, the devices of a network, and arrows.
“Find a shape” above them looks through all kinds, also by what a shape stands for (“decision”, “database”) and by its
English name in any language.

A class comes with its title, a row for its fields and one for its methods. They are texts in a container, so press one
twice to write in it, and copy a row for the next field.

For a sequence diagram, place lifelines side by side and draw the messages between their dashed stems. A message stays
at the height where you let its end go, and moves with the lifeline.

## A process in BPMN

“BPMN” in the list has events, tasks, gateways, data and conversations. Choose one on the page, and “BPMN” in the format
panel changes what it says:

- **Event**: where it stands (start, intermediate, on the edge of a task, end) and its sign, such as a message or a
  timer. An event that sends something has a filled sign, and one that does not interrupt its task has a dashed edge.
- **Task**: who or what does it, its edge (call, transaction, event subprocess), and the marks at its foot, such as
  “Repeats” or “Has steps inside”.
- **Gateway**: exclusive, parallel, inclusive, by event, or complex.
- **Data**: input or output, and whether there are several.

Pools and lanes are under “Containers”. The editor does not check whether a process follows the rules of BPMN, and it
neither reads nor writes `.bpmn` files. In a `.drawio` file, these shapes are the ones that draw.io has.

## The devices of a network

“Network” in the list has computers, servers, routers, switches, firewalls and more. The text of a device stands under
it, and lines end at the box around its picture. The colors are those of “Look”, as for any other shape.

The pictures are Soroe's own. A file of draw.io with its network shapes shows the picture that comes closest to each, and
keeps the name it had: opened in draw.io again, it has the pictures of draw.io.

## Bending a line

A chosen line can be taken by the dots on it. Drag the dot on a piece of a line with right angles to move that piece
across, and the dot in the middle of a straight piece to make a corner there. A corner that you drag back to the
straight way is gone. The dot below its text moves the text along the line, or beside it.

The format panel does the same without a mouse. “Way of the line” has the place of each corner in numbers, and
buttons that add a corner, turn the line around, and let it find its own way again.

## Lines that go around shapes

“Route” in the format panel says how a line goes: around shapes, with right angles, straight or curved. A line around
shapes keeps 10 pixels away from the shapes that are not its own ends, or less where there is less room. It takes the way with the fewest corners, and looks
for another one as soon as a shape is moved into it. Where the shapes leave no way out, it goes across them.

New lines go around shapes. In a drawing that came from a `.drawio` file they have right angles, since diagrams.net
does not know this kind of line: there, a line around shapes is drawn with right angles, straight across what is in
between. The file keeps the choice, and here the line goes around again.

A line goes across groups and lifelines, and does not avoid what its ends lie in, or what lies in its ends.

## Lines on which something moves

“Flow” in the format panel lets dashes, dots or rings move along a line, to show which way something goes. “Flows backward”
turns the way around. The files say it as diagrams.net does, and what they say of the time, the number and the size of the
dots is kept to.

The button “Stop the flow” above the drawing holds everything still. For a person whose system asks for less motion,
nothing moves in the first place. An SVG file moves too, and follows the same setting. In a PNG file and on paper, the dots
stand still on the line.

## Hand-drawn shapes

“Hand-drawn” in the format panel draws a shape or a line with strokes that are a little uneven. “Filling” says how the
inside is filled: hatched, cross-hatched, with a zigzag, with dashes or dots, or solid. Through all but the last, what lies
behind the shape can be seen. A shape is drawn the same each time, and its text stays as it is.

In `.drawio` files this is the sketch style of diagrams.net. The strokes are not the same ones as there. The gap, the angle
and the width of the lines of the filling, and how much the hand shakes, are taken from the file. The older comic style is
drawn as a plain shape.

## Lining up, groups and layers

With two or more things chosen, the buttons at the top of the format panel line up their edges or middles, make the
gaps between them equal (from three on), or give them one size. They go by the outermost edges of what is chosen,
and the size is that of the largest.

The menu “Order and groups” makes a group and takes it apart. A press chooses the whole group, and a second press
the shape in it. The menu also locks what is chosen: it stays visible, and cannot be chosen or moved until “Unlock
everything”.

With nothing chosen, the format panel lists the layers of the page. New things go to the marked one. A layer can be
hidden, locked, named, moved in front of or behind another, and deleted with everything on it. With something
chosen, the same panel moves it to another layer.

## Arranging by the lines

With two or more shapes chosen, the buttons under “Arrange by the lines” find new places for them all at once:

- “Flow down” and “Flow to the right” put each shape after those whose lines lead to it, in rows or in columns.
  Where the lines go in a circle, some of them lead back.
- “Rings around the first one” puts the shape where the lines begin in the middle, and the others on rings around it.
- “One circle” puts all of them on a circle.
- “Groups by their lines” brings together what many lines join, which shows the groups in a large drawing.
- “Move apart what overlaps” only moves shapes that lie on each other or have less than 10 pixels
  between them, by as little as it can.

With nothing chosen, all of the marked layer is arranged. With one container chosen, it is what lies in the container,
which keeps its size. What is locked stays, and so do lifelines. What lies in a container goes along with it, and
a line to such a shape counts as a line to the container.

The lines between the shapes find new ways, without the corners that were put in by hand. Moving apart leaves those
as they are. One press of “Undo” brings everything back.

## Containers

A container holds shapes under a title: a lane of a flow, for example, or the parts of a system. The list of shapes
has one with its title on top and one with its title on the left side. Any other shape becomes a container with “Holds
shapes” in the format panel.

Drag a shape over a container, and an outline shows that it would go in; let go beside it, and the shape comes out.
What lies in a container moves with it, is copied with it, and is deleted with it. Take hold of the container by its
title: a press below that is for what lies in it.

The sign at the title folds a container to its title and opens it again. A line to something in a folded container ends
at the container for that time.

Without a mouse, choose a shape and pick its container under “Lies in” in the format panel. The panel also folds a
container, and has the side and the size of its title and the color below it. The size of a container does not follow
what lies in it: make it larger yourself when you need room.

## Tables

The list of shapes has a table, one with a title, and one of lanes for a flow through several departments. The first
press chooses the whole table, the next one a cell. Hold Shift and press another cell to choose all cells up to it.

With the whole table chosen, the format panel has the number of its rows and columns, and a color goes to all cells.
With cells chosen it has buttons that add, move, delete and select rows and columns, and that merge cells or split them
again. A merged cell shows the text of its first cell; the others come back when it is split.

Pull a cell at its right or lower edge to make its column or row larger, and the table grows with it. A table that is
pulled itself shares its new size among its cells. Dragging a cell moves the whole table.

Tab ends the writing in a cell and goes on in the next; after the last cell it adds a row. The arrow keys go from cell to
cell, and Delete empties the cells that are chosen. Tables are written to `.drawio` files as diagrams.net has them.

## Pictures

Paste a picture, let its file go over the drawing, or press “Picture from a file” in the list of shapes. PNG, JPEG,
GIF, WebP, AVIF and SVG can be shown. A picture larger than 400 pixels is made smaller on the page, and goes into the
file as it is, so large pictures make large files. The text of a picture stands below it.

## Shapes of your own

“My shapes”, below the list of shapes, keeps what you use often. Choose something on the page, several things with the
lines between them too, and press the button with the plus sign. What is kept goes on the page like the other shapes:
press it, or drag it to its place. The menu beside it opens and downloads a library, the `.xml` file in which
diagrams.net keeps shapes as well.

The editor forgets these shapes with the page, unless the app keeps them:

```tsx file=src/OwnShapes.tsx
import { DiagramEditor, type OwnShape } from '@soroe/diagram/react';
import { useState } from 'react';

const KEY = 'my-shapes';
const saved = (): OwnShape[] => JSON.parse(localStorage.getItem(KEY) ?? '[]') as OwnShape[];

export default function OwnShapes() {
  const [shapes, setShapes] = useState<readonly OwnShape[]>(saved);
  return (
    <DiagramEditor
      label="Sign-in flow"
      ownShapes={shapes}
      onOwnShapesChange={(next) => {
        localStorage.setItem(KEY, JSON.stringify(next));
        setShapes(next);
      }}
    />
  );
}
```

`readLibrary` and `writeLibrary` read and write the library files in an app or a script.

## Links and data

At the end of the format panel, a shape or a line can be given a link, a tooltip and data.

- A link goes to an address, or to another page of the drawing. Only `http`, `https` and `mailto` links are opened;
  `example.com` counts as `https://example.com`. Any other link stays in the file and does nothing. While you edit, the
  button beside the link opens it. With `readOnly`, a click on the shape does, and so does Enter once it is chosen. An
  address opens in a new tab.
- A tooltip comes up while the pointer rests on the shape. Without one, the data comes up.
- Data are values with a name, such as `owner` and `Mika`. A name begins with a letter and has no spaces.

With “Fill in %name% in the text”, the data stands in the text: `Shop: %owner%` is drawn as `Shop: Mika`. A name that the
shape does not have is looked up in the containers around it. `%page%` is the name of the page, `%id%` the id of the shape,
and `%%owner%` is drawn as `%owner%`.

`drawSvg` and the download as SVG put the links that may be opened and the tooltips into the picture. Data goes there only
as a part of a text or a tooltip. In a `.drawio` file, all of it is where diagrams.net has it.

## Style rules

Rules change the look of shapes and lines by their data: a service whose `state` is `down` turns red, and turns back once
its data says otherwise. With nothing chosen, “Edit the rules…” in the format panel opens the rules of the page.

- A rule names a piece of data and a condition, such as `state` is `down`, and says which fill, line and text color what
  matches gets, and whether it is dashed or bold. `label` and `link` stand for the text and the link.
- Texts are compared without regard to capitals. “Is less than” and the like only match numbers; `50%` is not one.
- What does not have the data counts as empty, so “is not” and “is empty” match it too.
- “Colors by number” gives each number between two ends a color, along two colors or more.
- Where two rules set the same thing, the upper one wins. The first 100 rules of a page count.

The rules only change what is drawn. The look you gave a shape stays in the file, and comes back when no rule matches.
“Add a legend to the page” draws what the colors mean, as shapes that no rule changes. A legend does not follow later
changes of the rules.

A `.drawio` file has the rules where diagrams.net has them. Rules made there can change more than this window offers, such
as the width of a line or the rotation, and can ask for a tag. The window names what else they change. It is drawn too,
except for pictures, the border of a text, and an opacity of the fill, the line or the text alone, which only stay in the
file.

## Formulas

A text can have formulas in it, written as in diagrams.net. [MathJax](https://www.mathjax.org) draws them. The app installs
it and passes `mathjax` on:

```sh
bun add mathjax-full
```

```tsx file=src/Proof.tsx
import { mathjax } from '@soroe/diagram/math';
import { DiagramEditor, type Diagram } from '@soroe/diagram/react';

export default function Proof({ diagram }: { diagram: Diagram }) {
  return <DiagramEditor label="Proof" defaultDiagram={diagram} formulas={mathjax} />;
}
```

With nothing chosen, the format panel then has “Formulas”, which turns them on for the page. MathJax is about 600 KB when
it is sent compressed, and is loaded with the first page that has them turned on. Without `formulas`, and when MathJax
cannot be loaded, they stay as they are written.

| Written as            | What it is                                                            |
| --------------------- | --------------------------------------------------------------------- |
| `\(a^2 + b^2\)`       | TeX in the line                                                       |
| `$$\frac{a}{b}$$`     | TeX on a line of its own; also between `\[` and `\]`                  |
| `` `sum_(i=1)^n i` `` | [AsciiMath](https://asciimath.org) in the line, between two backticks |

A formula has the color and the size of the text around it, and is never broken over two lines. While you write on a shape,
you see what is written. What MathJax cannot read stays as it is written too. TeX has the commands of AMS, `\ce` for
chemistry, `\cancel` and `\boldsymbol`. There is no `\newcommand`, `\href` or `\color`.

Pictures and prints from the File menu show the formulas too, as shapes that need no font. Only letters that MathJax
has no shapes for, such as Japanese ones, are in a font of the reader's. In code, pass on what `mathjax` gives:

```tsx nocheck
import { mathjax } from '@soroe/diagram/math';
import { drawSvg } from '@soroe/diagram/react';

const svg = drawSvg(diagram, { formulas: await mathjax() });
```

## Finding your way

Ctrl+F on the drawing, or “Find a text”, looks through the texts of every page, whatever their case. Enter goes to
the next one, Shift+Enter to the one before, and Esc closes the search. What is hidden or locked is not found.

“Overview” shows the whole page small in the corner, with a frame around the part in sight. Press or drag in it to
move the view.

## The keyboard

Everything on the page can be reached and moved with the keyboard. Tab brings you to the drawing.

| Key                        | What it does                                                      |
| -------------------------- | ----------------------------------------------------------------- |
| Enter                      | Chooses the first shape, then writes on the one that is chosen    |
| Tab, Shift+Tab             | The next one, the one before; after the last, on through the page |
| Arrow keys                 | Move by one step of the grid, with Shift by 1                     |
| Alt+Shift+arrow            | Adds a shape on that side, joined with a line                     |
| F2, or a letter            | Writes on the chosen shape                                        |
| Ctrl+Enter, Esc            | Ends the writing; Esc also ends a drag, and then chooses nothing  |
| Delete, Backspace          | Takes away what is chosen, with the lines that end there          |
| Ctrl+Z, Ctrl+Shift+Z       | Undo, redo                                                        |
| Ctrl+C, Ctrl+X, Ctrl+V     | Copy, cut, paste                                                  |
| Ctrl+D, Ctrl+A             | Duplicate, choose everything                                      |
| Ctrl+Shift+F, Ctrl+Shift+B | To the front, to the back                                         |
| Ctrl+G, Ctrl+Shift+U       | Group, ungroup                                                    |
| Ctrl+L                     | Locks what is chosen                                              |
| Ctrl+F                     | Finds a text                                                      |
| Shift+1                    | Shows everything                                                  |

On a Mac, ⌘ is used in place of Ctrl. The keys with Ctrl also work while a button of the editor has the focus. With an input method for Japanese or Chinese, begin with Enter or F2: a letter
that opens the field itself comes before the input method. Copies go through the clipboard as the text of a
`.drawio` file.

A screen reader reads what is chosen, with its text and its place among the others.

## To look at only

`readOnly` leaves the zoom, the overview, the search, the pages, the button that stops the flow and the downloads, and takes
the rest away.

```tsx file=src/Shown.tsx
import { DiagramEditor, type Diagram } from '@soroe/diagram/react';

export default function Shown({ diagram }: { diagram: Diagram }) {
  return <DiagramEditor label="Sign-in flow" diagram={diagram} readOnly />;
}
```

## A picture without the editor

`drawSvg` gives a page as the text of an SVG file. It also runs on a server, where the widths of texts are
estimated, since there are no fonts to measure; `measure` takes a function of your own.

```ts file=picture.ts
import { drawSvg, readDiagram } from '@soroe/diagram/react';

const drawing = await readDiagram(Bun.file('plan.soroe'));
await Bun.write('plan.svg', drawSvg(drawing, { page: 0, margin: 20 }));
```

`drawPng` gives a page as a PNG file (a `Blob`), with two pixels for each one of the drawing; `scale` changes that. It
needs a browser. With `embed: true`, both `drawSvg` and `drawPng` put the drawing into the picture, for a `.drawio.svg`
or a `.drawio.png`.

## Size, words and theme

The editor is 640 pixels high unless `className` gives it another height. Below a width of 720 pixels the list of
shapes and the format panel lie over the drawing, and are closed at first.

The words follow `UiProvider`: English, Japanese or Chinese. `locale` sets the language for one editor, and
`words` replaces single words: `words={{ save: 'Publish' }}`.

In the dark theme the paper is dark too, and each color of the drawing gets one that stands out from it about as much as
before: white fills become dark, black lines light, and a blue stays a blue. The file keeps its colors, and so do the color
fields in the format panel. Where a `.drawio` file has a dark color of its own, that one is used. A page whose background
is dark by itself looks the same in both themes, and pictures are not changed.

With nothing chosen, the format panel has “White paper in the dark theme”, which shows the drawing as it is in the light
one. `paper="white"` does the same from the app. Downloads and prints are always on white; for a picture on a dark page, use
`drawSvg(diagram, { theme: 'dark' })` or the same with `drawPng`.

## Large drawings

From 300 shapes and lines on, only those in and around the part in sight are put on the page. The others follow as
the view comes near them. The overview, the search and the saved files always have everything. In a test of your own,
bring a shape into sight before you look for its element.

## Where WebAssembly is not allowed

The ways of the lines are worked out by a small program in WebAssembly, which is part of the script: there is no file
to put anywhere. A page whose Content-Security-Policy names `script-src` has to allow it with `'wasm-unsafe-eval'`.

Without it, and in a browser that cannot start the program, the editor works all the same, but lines go around their
own two shapes only, and “Groups by their lines” takes longer in a large drawing. The files stay as they are.

## On a server

The styles come with the editor when a bundler builds the app. A page that hono/jsx draws on a server without a
bundler for CSS puts `<DiagramStyles />` on the page once. A page without a build links `@soroe/diagram/styles.css`
after `@soroe/ui/styles.css`.

## Not here yet

The icons of cloud services, and working on a drawing together.

## Props

<!-- props: DiagramEditorProps -->
