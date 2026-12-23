import Image from 'next/image';
import Link from 'next/link';

import badge from './badge.png';

import styles from './hero.module.scss';

export function Hero() {
  return (
    <section className={`${styles.hero} p-4`}>
      <h2>
        {process.env.APP_NAME} at {process.env.NEXT_PUBLIC_API}
      </h2>
      <Image src={badge} alt="imported" />
      <Image src="/badge.png" alt="public" width={20} height={20} />
      <Link href="/about">About</Link>
      <style jsx>{`
        h2 {
          text-decoration: underline;
        }
      `}</style>
    </section>
  );
}
