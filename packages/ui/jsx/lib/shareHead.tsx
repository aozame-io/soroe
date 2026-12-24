/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { shareTags, type ShareInfo } from '../../src/shareTags';

export type ShareTagsProps = ShareInfo;

/**
 * What other sites show when the link of the page is pasted there: elements for the `<head>`. They have to
 * be in the HTML that the server sends, because those sites run no JavaScript.
 */
export function ShareTags(props: ShareTagsProps) {
  return (
    <>
      {shareTags(props).map(({ tag: Tag, attributes }) => (
        <Tag key={attributes['property'] ?? Tag} {...attributes} />
      ))}
    </>
  );
}
