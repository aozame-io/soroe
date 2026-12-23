import createMDX from '@next/mdx';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withMDX = createMDX({});
const withNextIntl = createNextIntlPlugin('./src/lib/request.ts');

export default async function config(): Promise<NextConfig> {
  await Promise.resolve();
  return withNextIntl(
    withMDX({
      env: { APP_NAME: 'Rich' },
      pageExtensions: ['ts', 'tsx', 'mdx'],
      sassOptions: { additionalData: '$brand: rgb(1, 2, 3);' },
      trailingSlash: true,
      images: { remotePatterns: [{ protocol: 'https', hostname: 'images.example.com' }] },
    }),
  );
}
