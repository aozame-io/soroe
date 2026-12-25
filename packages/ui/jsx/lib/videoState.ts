import { useEffect, useMemo, useState } from '#jsx';

type Switch = { can: boolean; on: boolean; toggle: () => void };

/** The browser may refuse, as before the video has loaded: then it stays as it was, and nothing is wrong. */
async function ask(action: () => Promise<unknown>): Promise<void> {
  try {
    await action();
  } catch {
    // What shows is read off the events, not off this answer
  }
}

type WebkitVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/** Full screen for the whole player, so that its own buttons stay. An iPhone can only show the video itself. */
export function useFullscreen(root: HTMLElement | null, video: HTMLVideoElement | null): Switch {
  const [on, setOn] = useState(false);
  const [can, setCan] = useState(false);
  useEffect(() => {
    if (root === null || video === null) return undefined;
    const own = typeof root.requestFullscreen === 'function' && document.fullscreenEnabled;
    setCan(own || typeof (video as WebkitVideo).webkitEnterFullscreen === 'function');
    const changed = (): void => setOn(document.fullscreenElement === root);
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, [root, video]);
  const toggle = useMemo(
    () => (): void => {
      if (root === null || video === null) return;
      if (document.fullscreenElement === root) void ask(() => document.exitFullscreen());
      else if (typeof root.requestFullscreen === 'function' && document.fullscreenEnabled)
        void ask(() => root.requestFullscreen());
      else (video as WebkitVideo).webkitEnterFullscreen?.();
    },
    [root, video],
  );
  return { can, on, toggle };
}

/** The browser's own small window above all other windows. Not there in every browser. */
export function usePictureInPicture(video: HTMLVideoElement | null): Switch {
  const [on, setOn] = useState(false);
  const [can, setCan] = useState(false);
  useEffect(() => {
    if (video === null) return undefined;
    setCan(document.pictureInPictureEnabled && typeof video.requestPictureInPicture === 'function');
    const enter = (): void => setOn(true);
    const leave = (): void => setOn(false);
    video.addEventListener('enterpictureinpicture', enter);
    video.addEventListener('leavepictureinpicture', leave);
    return () => {
      video.removeEventListener('enterpictureinpicture', enter);
      video.removeEventListener('leavepictureinpicture', leave);
    };
  }, [video]);
  const toggle = useMemo(
    () => (): void => {
      if (video === null) return;
      if (document.pictureInPictureElement === video)
        void ask(() => document.exitPictureInPicture());
      else void ask(() => video.requestPictureInPicture());
    },
    [video],
  );
  return { can, on, toggle };
}

/** Which of the video's caption tracks shows: its place in the list, or -1 for none. */
export function useCaptions(
  video: HTMLVideoElement | null,
  count: number,
): { shown: number; show: (index: number) => void } {
  const [shown, setShown] = useState(-1);
  useEffect(() => {
    if (video === null) return undefined;
    const read = (): void =>
      setShown([...video.textTracks].findIndex((track) => track.mode === 'showing'));
    read();
    video.textTracks.addEventListener('change', read);
    return () => video.textTracks.removeEventListener('change', read);
  }, [video, count]);
  const show = useMemo(
    () =>
      (index: number): void => {
        if (video === null) return;
        [...video.textTracks].forEach((track, at) => {
          track.mode = at === index ? 'showing' : 'disabled';
        });
        setShown(index);
      },
    [video],
  );
  return { shown, show };
}
