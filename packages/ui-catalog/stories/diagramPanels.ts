/** What the stories of the diagram editor do alike. */
type Panels = {
  queryByRole: (role: string, options: { name: string }) => HTMLElement | null;
  getByRole: (role: string, options: { name: string }) => HTMLElement;
};

/** Shows the format panel. On a phone it is closed at first. */
export async function openFormat(
  canvas: Panels,
  user: { click: (element: HTMLElement) => Promise<void> },
): Promise<void> {
  if (canvas.queryByRole('complementary', { name: 'Format' }) === null)
    await user.click(canvas.getByRole('button', { name: 'Format' }));
}
