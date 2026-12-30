/** @jsxImportSource preact */
/**
 * トップページの、Soroe の全体を 1 分ほどで紹介する動画。押すまでは画面写真だけを出し、動画は読み込まない。
 */
import { Link } from '@najimu/ui/preact';
import { useEffect, useRef, useState } from 'preact/hooks';

import { ENGLISH, LOCALES } from '../locales';
import { DEMO_DIR } from '../meta';
import { aboutVideo, SHOTS } from './images';

type Props = { base: string; language: string };

async function start(video: HTMLVideoElement | null): Promise<void> {
  // 押したボタンが無くなるので、キーボードの位置を動画に移す
  video?.focus();
  try {
    await video?.play();
  } catch {
    // 声の入った動画は、autoplay だけでは始まらないブラウザ（Safari）がある。始まらなくても、再生のボタンは残る
  }
}

export function Overview({ base, language }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const locale = LOCALES[language];
  const { alt, open, watch, more } = (locale ?? ENGLISH).screenshot;
  useEffect(() => {
    if (!isPlaying) return;
    void start(video.current);
  }, [isPlaying]);
  return (
    <div class="g-wide soroe-shot">
      {isPlaying ? (
        // oxlint-disable-next-line jsx-a11y/media-has-caption -- 字幕は映像の中に出ている（scripts/media/demo/stage.ts）
        <video
          ref={video}
          src={base + aboutVideo(language)}
          controls
          width={1280}
          height={720}
          playsInline
          aria-label={watch}
        />
      ) : (
        <button type="button" class="soroe-shot-play" onClick={() => setIsPlaying(true)}>
          <img class="is-light" src={base + SHOTS.light} alt={alt} width={1280} height={800} />
          <img class="is-dark" src={base + SHOTS.dark} alt={alt} width={1280} height={800} />
          <span>{watch}</span>
        </button>
      )}
      <p>
        <Link href={`${base}${locale === undefined ? '' : `${language}/`}get-started/video-tour`}>
          {more}
        </Link>
        <Link href={`${base}${DEMO_DIR}/showcase/`}>{open}</Link>
      </p>
    </div>
  );
}
