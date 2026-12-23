/** The numbers of the chart stories: a small shop, by month and by day. */
export const MONTHS = [
  { month: 'Jan', orders: 420, returns: 31, online: 240, store: 130, phone: 50 },
  { month: 'Feb', orders: 380, returns: 24, online: 230, store: 110, phone: 40 },
  { month: 'Mar', orders: 510, returns: 40, online: 320, store: 150, phone: 40 },
  { month: 'Apr', orders: 560, returns: 38, online: 370, store: 150, phone: 40 },
  { month: 'May', orders: 610, returns: 52, online: 420, store: 160, phone: 30 },
  { month: 'Jun', orders: 590, returns: 47, online: 430, store: 140, phone: 20 },
];

/** What was earned and lost in each quarter: some numbers are below zero. */
export const QUARTERS = [
  { quarter: 'Q1', profit: 12_400 },
  { quarter: 'Q2', profit: -3200 },
  { quarter: 'Q3', profit: 8100 },
  { quarter: 'Q4', profit: -900 },
];

/** Thirty days of visits, with two days on which nothing was counted. */
export const DAYS = Array.from({ length: 30 }, (_, index) => {
  const visits = Math.round(900 + 260 * Math.sin(index / 3.2) + index * 14);
  const isLost = index === 12 || index === 13;
  return {
    day: String(index + 1),
    visits: isLost ? null : visits,
    signups: isLost ? null : Math.round(visits * (0.08 + (index % 5) * 0.006)),
  };
});

export const WEEKS = [120, 132, 128, 141, 150, 147, 139, 158, 163, 160, 171, 176];
