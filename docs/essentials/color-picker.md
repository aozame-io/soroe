# Color picker

_Added after 0.0.3 ([what's new](../whats-new.md))._

Press the **Pick a color** button in the toolbar (shortcut `C`) and click anywhere on the screen. You see:

- the color as HEX, RGB and OKLCH, each with a copy button;
- the CSS variables of your project that have this color where the story stands, ready to copy as
  `var(--name)`. Variables that begin with `--tw-` or `--soroe-` are left out;
- its contrast on white, on black and on the color you picked before, with the WCAG level it reaches. To
  check a text, pick its background first and then the text.

![The color picker after a click on a badge: the text color as HEX, RGB and OKLCH, the CSS variable --good, and its contrast on white and on black](../images/color-picker.webp)

AA asks for 4.5:1, and for 3:1 with large text (24px, or 18.66px in bold) and the parts of controls. AAA
asks for 7:1.

## Browsers

Chrome, Edge and other Chromium browsers have an eyedropper, which reads any pixel: images, gradients and
shadows too. It needs `https` or `localhost`.

In Firefox and Safari, and on a plain `http` address, you point at an element in the canvas instead. A click
on its text picks the text color, and elsewhere the background color. With the keyboard, go to an element with
Tab and press Enter. Esc cancels. Images and gradients cannot be read this way.

Colors are given in sRGB, so a more vivid color of a wide-gamut screen is brought into that range.

## Turning it off

`features: { colorPicker: false }` in `soroe.config.ts` removes the button.

**Differs from Storybook:** Storybook has no color picker for the canvas. The `color` control, which changes
an arg, is on the [Controls](./controls.md) page. To see the styles of an element in place, use Inspect of the
[DevTools addon](../addons/bundled/devtools.md).
