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
  const closest = wanted.flatMap((want) => {
    const w = parse(want);
    if (w === undefined) return [];
    const readable = parsed.filter(
      ({ locale }) => locale?.language === w.language && locale.script === w.script,
    );
    return readable.find(({ locale }) => locale?.region === w.region) ?? readable.slice(0, 1);
  });
  return closest[0]?.tag;
}
