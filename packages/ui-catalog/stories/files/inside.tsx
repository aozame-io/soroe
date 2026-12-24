/** @jsxImportSource #jsx */
import { XlsxViewer } from '@soroe/office/preact';
import { PdfViewer } from '@soroe/pdf/preact';
import { Card, fileKind, Image } from '@soroe/ui/preact';

import type { ReactNode } from '#jsx';

import { WORKBOOK } from '../office/files';
import { REPORT, samplePdf } from '../samplePdf';
import type { Stored } from './data';

import s from './filesApp.module.css';

const PDF = samplePdf(REPORT);

/** What is in a file, for the preview. Your app gives the address of the file here. */
export function insideOf({ name, src }: Stored): ReactNode {
  const kind = fileKind(name);
  if (kind === 'image' && src !== undefined) return <Image src={src} alt={name} />;
  if (kind === 'pdf')
    return <PdfViewer className={s['pdf']} src={PDF} label={name} assets="pdfjs/" />;
  if (name.endsWith('.xlsx'))
    return <XlsxViewer className={s['pdf']} src={WORKBOOK} label={name} />;
  if (name.endsWith('.md'))
    return (
      <Card className={s['text']}>
        <p>The shelves come on Monday. Ben asks the printer about the sign.</p>
        <p>We open on March 6.</p>
      </Card>
    );
  return undefined;
}
