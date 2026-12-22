/** The value of an `aria-*` state, as text: hono/jsx writes `true` as an empty attribute. */
export const ariaBool = (on: boolean): 'true' | 'false' => (on ? 'true' : 'false');
