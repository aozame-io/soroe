import { useDevice } from '@najimu/ui/react';

/** Read once, when the file is loaded, as many libraries do. */
const atImport = navigator.userAgent;

export function DeviceCard() {
  const { type, os } = useDevice();
  return (
    <dl>
      <dt>useDevice</dt>
      <dd data-testid="device">{`${type} ${os}`}</dd>
      <dt>at import</dt>
      <dd data-testid="at-import">{atImport}</dd>
    </dl>
  );
}
