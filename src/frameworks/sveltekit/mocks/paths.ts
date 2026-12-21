/** `$app/paths` with an empty `base`. */
export const base = '';
export const assets = '';

/** `resolve('/blog/[slug]', { slug: 'hello' })` → `/blog/hello` */
export function resolve(path: string, params: Record<string, string> = {}): string {
  return path.replaceAll(
    /\[(?:\.\.\.)?(\w+)(?:=\w+)?\]/gu,
    (_, name: string) => params[name] ?? '',
  );
}

export function asset(file: string): string {
  return file;
}

export function resolveRoute(path: string, params: Record<string, string> = {}): string {
  return resolve(path, params);
}
