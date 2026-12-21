import Image from 'next/image';
import Link from 'next/link';

import { formatPrice } from '@/lib/format';

export type ProductCardProps = {
  id: string;
  name: string;
  price: number;
  image: string;
  soldOut?: boolean;
};

export function ProductCard({ id, name, price, image, soldOut = false }: ProductCardProps) {
  return (
    <article className="w-56 overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="relative h-36 bg-gray-100">
        <Image src={image} alt={name} fill style={{ objectFit: 'contain' }} />
      </div>
      <div className="flex flex-col gap-1 p-3">
        <Link href={{ pathname: `/products/${id}` }} className="font-bold text-gray-900">
          {name}
        </Link>
        <p className="text-gray-700">{formatPrice(price)}</p>
        {soldOut ? <p className="text-sm font-bold text-red-700">売り切れ</p> : null}
      </div>
    </article>
  );
}
