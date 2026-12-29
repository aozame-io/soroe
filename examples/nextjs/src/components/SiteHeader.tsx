'use client';

import { Inter } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import logo from '@/assets/logo.svg';

import styles from './SiteHeader.module.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-inter',
  // Inter に無い日本語の書体
  fallback: ['Noto Sans JP Variable', 'sans-serif'],
});

const LINKS = [
  { href: '/', label: 'ホーム' },
  { href: '/products', label: '商品' },
  { href: '/about', label: '会社概要' },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className={`${styles['header']} ${inter.variable} ${inter.className}`}>
      <Link href="/" className={styles['brand']}>
        <Image src={logo} alt="" priority />
        <span>{process.env.NEXT_PUBLIC_SITE_NAME}</span>
      </Link>
      <nav aria-label="メイン">
        <ul className={styles['links']}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={pathname === l.href ? 'page' : undefined}
                className={styles['link']}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
