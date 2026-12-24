/** Class names joined; what is not a name is left out. */
export function cx(...names: (string | false | undefined)[]): string | undefined {
  const set = names.filter((name) => typeof name === 'string' && name !== '');
  return set.length === 0 ? undefined : set.join(' ');
}
