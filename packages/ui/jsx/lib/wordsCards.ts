/** The words of the cards that are turned by hand. They are part of `Words` (./words.ts). */
export type CardWords = {
  /** The button below the card. */
  showBack: string;
  showFront: string;
  /** What a card is called when the app gives it no name. */
  paymentCard: string;
  memberCard: string;
  /** Above what is written on it. */
  cardHolder: string;
  cardExpires: string;
  /** The three or four digits beside the signature. */
  securityCode: string;
  memberNumber: string;
  /** For screen readers, in place of the dots: `Number ending in 4242`. */
  cardEnding: (digits: string) => string;
  /** The stamp on a ticket that was let in. */
  ticketUsed: string;
};

export const enCards: CardWords = {
  showBack: 'Show the back',
  showFront: 'Show the front',
  paymentCard: 'Payment card',
  memberCard: 'Member card',
  cardHolder: 'Name',
  cardExpires: 'Expires',
  securityCode: 'Security code',
  memberNumber: 'Member no.',
  cardEnding: (digits) => `Number ending in ${digits}`,
  ticketUsed: 'Used',
};

export const jaCards: CardWords = {
  showBack: '裏を見る',
  showFront: '表を見る',
  paymentCard: '支払いカード',
  memberCard: '会員証',
  cardHolder: '名義',
  cardExpires: '有効期限',
  securityCode: 'セキュリティコード',
  memberNumber: '会員番号',
  cardEnding: (digits) => `末尾が ${digits} の番号`,
  ticketUsed: '使用済み',
};

export const zhHansCards: CardWords = {
  showBack: '查看背面',
  showFront: '查看正面',
  paymentCard: '支付卡',
  memberCard: '会员卡',
  cardHolder: '持卡人',
  cardExpires: '有效期至',
  securityCode: '安全码',
  memberNumber: '会员号',
  cardEnding: (digits) => `尾号为 ${digits} 的卡号`,
  ticketUsed: '已使用',
};
