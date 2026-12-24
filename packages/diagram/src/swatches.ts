/** The colors that are offered first: a soft and a strong one of each, which can be told apart in print. */
const COLORS = [
  { value: '#ffffff', name: 'white' },
  { value: '#e8eaed', name: 'lightGray' },
  { value: '#fdeccf', name: 'lightOrange' },
  { value: '#fbf3c0', name: 'lightYellow' },
  { value: '#d8f0dc', name: 'lightGreen' },
  { value: '#d6e8fb', name: 'lightBlue' },
  { value: '#e6defa', name: 'lightPurple' },
  { value: '#fadcdf', name: 'lightRed' },
  { value: '#000000', name: 'black' },
  { value: '#5f6673', name: 'gray' },
  { value: '#b45f06', name: 'orange' },
  { value: '#8a6d00', name: 'yellow' },
  { value: '#1e7a3c', name: 'green' },
  { value: '#1f5fbf', name: 'blue' },
  { value: '#6b3fc4', name: 'purple' },
  { value: '#c0303d', name: 'red' },
] as const;
export type ColorName = (typeof COLORS)[number]['name'];

export const swatchesOf = (
  names: Readonly<Record<ColorName, string>>,
): { value: string; title: string }[] =>
  COLORS.map(({ value, name }) => ({ value, title: names[name] }));
