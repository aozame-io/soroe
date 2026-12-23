/** `en_US` is how some i18n libraries write `en-US`. */
function parse(tag: string): Intl.Locale | undefined {
  try {
    return new Intl.Locale(tag.replaceAll('_', '-')).maximize();
  } catch {
    return undefined;
  }
}

/**
 * The offered language closest to what a reader wants (`navigator.languages`, the preferred one
 * first). The script has to be the same: someone who reads zh-TW is not served by zh-CN. Among several
 * of one language (`en-US`, `en-GB`) the region decides, then the order of the project.
 */
export function closestLocale(
  wanted: readonly string[],
  offered: readonly string[],
): string | undefined {
  const parsed = offered.map((tag) => ({ tag, locale: parse(tag) }));
  for (const want of wanted) {
    const w = parse(want);
    if (w === undefined) continue;
    const readable = parsed.filter(
      ({ locale }) => locale?.language === w.language && locale.script === w.script,
    );
    const found = readable.find(({ locale }) => locale?.region === w.region) ?? readable[0];
    if (found !== undefined) return found.tag;
  }
  return undefined;
}
