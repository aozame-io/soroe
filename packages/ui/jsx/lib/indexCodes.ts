/** QR codes and barcodes: a part of the index (../index.ts), which has no room for more lines. */
export { barcodeError, type BarcodeKind, type NoCodeReason } from './barcodeBars';
export { Barcode, type BarcodeProps } from './barcode';
export {
  barcodeSvg,
  qrCodeError,
  qrCodeSvg,
  type BarcodeOptions,
  type QrCodeOptions,
} from './codeDrawing';
export { codeImage } from './codeImage';
export { QrCode, type QrCodeProps } from './qrCode';
export type { QrLevel } from './qrSizes';
