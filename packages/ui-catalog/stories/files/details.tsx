/** @jsxImportSource #jsx */
import {
  AvatarGroup,
  Button,
  DataList,
  FileThumbnail,
  formatBytes,
  Heading,
  Muted,
  Stack,
  useUi,
} from '@soroe/ui/preact';

import { AOI, type Stored } from './data';

type DetailsProps = { files: readonly Stored[]; shareId: string; onShare: () => void };

/** What is known of the chosen file, beside the list. */
export function Details({ files, shareId, onShare }: DetailsProps) {
  const { locale } = useUi();
  const [file] = files;
  if (file === undefined || files.length > 1)
    return <Muted>Choose one file to see more about it.</Muted>;
  const date = (day: unknown): string =>
    typeof day === 'string'
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
          new Date(day),
        )
      : '';
  return (
    <Stack>
      <FileThumbnail name={file.name} kind={file.kind} src={file.src} size="l" />
      <Heading level={2}>{file.name}</Heading>
      <DataList
        items={[
          { name: 'Owned by', value: file.owner },
          { name: 'Modified', value: date(file.modified) },
          ...(file.size === undefined
            ? []
            : [{ name: 'Size', value: formatBytes(file.size, locale) }]),
        ]}
      />
      <Stack row align="between">
        <AvatarGroup label="People who can open it" people={file.people ?? [AOI]} />
        <Button opens={shareId} onClick={onShare}>
          Share…
        </Button>
      </Stack>
    </Stack>
  );
}
