/** @jsxImportSource #jsx */
/** The codes on the cards. The paper around them is white, so they need less of an edge of their own. */
import { QrCode } from '@soroe/ui/preact';

export function MemberCode() {
  return <QrCode value="M-2048-1177" label="QR code: M-2048-1177" margin={2} width={124} />;
}
export function TicketCode() {
  return <QrCode value="NL-0731-A12" label="QR code: NL-0731-A12" margin={2} width={124} />;
}
