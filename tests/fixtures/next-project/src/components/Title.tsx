import { Inter } from 'next/font/google';
import localFont from 'next/font/local';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const mine = localFont({ src: './local.woff2', display: 'swap' });

export function Title({ text }: { text: string }) {
  return (
    <h1 className={`${inter.className} ${inter.variable}`}>
      {text} <small className={mine.className}>local</small>
    </h1>
  );
}
