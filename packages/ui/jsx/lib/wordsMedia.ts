/** The words of slides, galleries and the small window. They are part of `Words` (./words.ts). */
export type MediaWords = {
  /** Carousel and Gallery: the buttons that turn to the one before and after, and what the parts are called. */
  previous: string;
  next: string;
  carousel: string;
  slide: string;
  goToSlide: (place: number) => string;
  stopSlides: string;
  startSlides: string;
  backToPlace: string;
  moveCorner: string;
  larger: string;
  smaller: string;
  goTo: (title: string) => string;
  inSmallWindow: (title: string) => string;
};

export const enMedia: MediaWords = {
  previous: 'Previous',
  next: 'Next',
  carousel: 'carousel',
  slide: 'slide',
  goToSlide: (place) => `Slide ${String(place)}`,
  stopSlides: 'Stop the slides',
  startSlides: 'Start the slides',
  backToPlace: 'Back to its place',
  moveCorner: 'Move to another corner',
  larger: 'Larger',
  smaller: 'Smaller',
  goTo: (title) => `Go to ${title}`,
  inSmallWindow: (title) => `${title} is in the small window`,
};

export const jaMedia: MediaWords = {
  previous: '前へ',
  next: '次へ',
  carousel: 'カルーセル',
  slide: 'スライド',
  goToSlide: (place) => `スライド ${String(place)}`,
  stopSlides: '自動の切り替えを止める',
  startSlides: '自動の切り替えを始める',
  backToPlace: '元の場所に戻す',
  moveCorner: '別の隅へ動かす',
  larger: '大きくする',
  smaller: '小さくする',
  goTo: (title) => `${title}へ移る`,
  inSmallWindow: (title) => `${title}は小さいウィンドウにあります`,
};

export const zhHansMedia: MediaWords = {
  previous: '上一个',
  next: '下一个',
  carousel: '轮播',
  slide: '幻灯片',
  goToSlide: (place) => `第 ${String(place)} 张`,
  stopSlides: '停止自动切换',
  startSlides: '开始自动切换',
  backToPlace: '回到原处',
  moveCorner: '移到另一个角',
  larger: '变大',
  smaller: '变小',
  goTo: (title) => `转到${title}`,
  inSmallWindow: (title) => `${title}在小窗口中`,
};
