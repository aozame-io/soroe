# Diagram app

The [diagram editor](./diagram.md) is also an app for a Mac or a Windows PC: a window of its own, a place in the
Dock or the Start menu, and `.soroe` and `.drawio` files that open with a double-click. It is free, needs no account,
and your files stay on your computer.

**<https://aozame-io.github.io/soroe/apps/diagram/>**

## Install it

Open the address above in Chrome or Edge and press “Install the app”. The same is in the menu of the browser:

| Browser | Menu                                                |
| ------- | --------------------------------------------------- |
| Chrome  | ⋮ → Cast, save, and share → Install page as app     |
| Edge    | … → More tools → Apps → Install this site as an app |

The app opens without a network from the second time on. A new version is fetched while the app is open, and is there
the next time you start it.

## Open a file

- Double-click a `.soroe` or `.drawio` file. The first time, choose the app: on a Mac with “Open With” in the menu of the file,
  on Windows with “Open with”. There you can also make it the app for all files of that kind. The browser asks once
  whether the app may open them.
- In a terminal, once the app is the one for these files:

  ```sh
  open plan.soroe    # Mac
  start plan.soroe   # Windows
  ```

- In the app, with “Open” or Ctrl+O (⌘O on a Mac). It also takes `.xml` files, and an SVG or a PNG that carries
  its drawing.

Several files open in several windows.

## Save

Ctrl+S (⌘S) writes to the file that you opened. The browser asks once for each file whether the app may change it.
“Save as”, or Ctrl+Shift+S, puts the drawing in another file.

- A new drawing is saved as a `.soroe` file. A `.drawio` file stays a `.drawio` file, so draw.io can still open it. To
  change from one to the other, choose the other kind in “Save as”.
- When another program has changed the file since you opened it, the app asks before it replaces those changes.
- A window with changes that are not saved asks before it closes.
- A drawing from an SVG or a PNG is saved as a file of its own, and the picture stays as it is.
- A file from a newer version of the app is not opened, so nothing in it is lost. Open the app again to update it.

## In other browsers

The app also runs as a page in Safari and Firefox, with less: they cannot open files with a double-click or write to
a file. “Open” reads a copy, and “Save” downloads a new file. On a Mac, Safari can still put the app in the Dock with
File → Add to Dock.

## Remove it

In Chrome, open the app and choose “Uninstall” in the menu ⋮ of its window. In Edge, go to `edge://apps` and choose
“Details”, then “Uninstall”. Your files stay.
