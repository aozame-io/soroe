// next/image-types/global と同じ：画像の静的インポートは { src, width, height, blurDataURL }
declare module '*.svg' {
  const image: { src: string; width: number; height: number; blurDataURL?: string };
  export default image;
}
declare module '*.png' {
  const image: { src: string; width: number; height: number; blurDataURL?: string };
  export default image;
}
