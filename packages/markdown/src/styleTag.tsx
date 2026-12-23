/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */

/** A `<style>` with this CSS, or nothing where there is no CSS to write. */
export function StyleTag({ text, nonce }: { text: string; nonce: string | undefined }) {
  if (text === '') return null;
  // oxlint-disable-next-line react/no-danger -- the Markdown parts' own CSS, put in by the build
  return <style nonce={nonce} dangerouslySetInnerHTML={{ __html: text }} />;
}
