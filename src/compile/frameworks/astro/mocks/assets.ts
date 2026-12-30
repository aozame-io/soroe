/** `astro:assets` for components rendered in the catalog (no image service: images are used as-is). */
type ImageSource = string | { src: string; width?: number; height?: number };

export { default as Image, default as Picture } from './Image.astro';

export function getImage(options: { src: ImageSource; width?: number; height?: number }): Promise<{
  src: string;
  attributes: { width: number | undefined; height: number | undefined };
}> {
  const src = typeof options.src === 'string' ? options.src : options.src.src;
  return Promise.resolve({
    src,
    attributes: { width: options.width, height: options.height },
    options,
  });
}
