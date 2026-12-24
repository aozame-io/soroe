/** A mouse and eyes for a page in a real Chrome. */
export function handsOn(view: () => Bun.WebView) {
  /** What the page says about itself, once `ready` is true there. */
  async function seen<T>(ready: string, value: string): Promise<T> {
    const look = async (tries: number): Promise<T> => {
      if (await view().evaluate<boolean>(`Boolean(${ready})`)) return view().evaluate<T>(value);
      if (tries === 0)
        throw new Error(
          `never true in the page: ${ready}\n${await view().evaluate<string>('window.file')}`,
        );
      await Bun.sleep(50);
      return look(tries - 1);
    };
    return look(200);
  }
  /** The middle of an element on the screen. */
  const spotOf = async (selector: string): Promise<[number, number]> => {
    const element = `document.querySelector('${selector}')`;
    return seen(
      element,
      `(() => { const box = ${element}.getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2]; })()`,
    );
  };
  const click = async (selector: string): Promise<void> => {
    const [x, y] = await spotOf(selector);
    await view().click(x, y);
  };
  /** For what lies below the edge of the window, where the mouse of WebView does not reach. */
  const press = (selector: string): Promise<unknown> => {
    const element = `document.querySelector('${selector}')`;
    return seen(element, `(${element}.click(), 1)`);
  };
  /** The mouse goes down on one place and up on another. WebView has a click, but no drag of its own. */
  const drag = async (
    from: readonly [number, number],
    to: readonly [number, number],
  ): Promise<void> => {
    const at = (
      [x, y]: readonly [number, number],
      type: string,
      buttons: number,
    ): Promise<unknown> =>
      view().cdp('Input.dispatchMouseEvent', {
        type,
        x,
        y,
        button: 'left',
        buttons,
        clickCount: 1,
      });
    await at(from, 'mousePressed', 1);
    await at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], 'mouseMoved', 1);
    await at(to, 'mouseMoved', 1);
    await at(to, 'mouseReleased', 0);
  };
  return { seen, spotOf, click, press, drag };
}
