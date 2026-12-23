/** The customers of a made-up shop, by state or province, for the maps of one country. */
const rows = (customers: Record<string, number>): { state: string; customers: number }[] =>
  Object.entries(customers).map(([state, count]) => ({ state, customers: count }));

const inAll = (prefix: string, text: string): { state: string; customers: number }[] =>
  rows(
    Object.fromEntries(
      text.split(' ').map((one) => {
        const [code = '', count = ''] = one.split(':');
        return [`${prefix}${code}`, Number(count)];
      }),
    ),
  );

export const US_CUSTOMERS = inAll(
  'US-',
  'AK:70 AL:510 AR:300 AZ:740 CA:3900 CO:580 CT:360 DC:68 DE:100 FL:2250 GA:1090 HI:143 IA:320 ID:195 IL:1250 IN:685 KS:294 KY:452 LA:457 MA:700 MD:618 ME:140 MI:1003 MN:574 MO:620 MS:294 MT:113 NC:1080 ND:78 NE:197 NH:140 NJ:930 NM:211 NV:320 NY:1957 OH:1180 OK:405 OR:423 PA:1296 RI:110 SC:537 SD:92 TN:713 TX:3050 UT:342 VA:871 VT:65 WA:781 WI:591 WV:177 WY:58',
);
export const CHINA_CUSTOMERS = inAll(
  'CN-',
  'AH:612 BJ:2180 CQ:320 FJ:418 GD:1270 GS:246 GX:502 GZ:386 HA:981 HB:584 HE:742 HI:104 HK:750 HL:306 HN:657 JL:234 JS:853 JX:451 LN:418 MO:68 NM:240 NX:73 QH:59 SC:837 SD:1012 SH:2480 SN:395 SX:346 TJ:136 XJ:260 XZ:36 YN:467 ZJ:663',
);
export const UK_CUSTOMERS = rows({
  E12000001: 268,
  E12000002: 752,
  E12000003: 554,
  E12000004: 493,
  E12000005: 602,
  E12000006: 640,
  E12000007: 890,
  E12000008: 938,
  E12000009: 576,
  N92000002: 191,
  S92000003: 549,
  W92000004: 316,
});
export const FRANCE_CUSTOMERS = inAll(
  'FR-',
  '20R:35 971:38 972:35 973:30 974:88 976:32 ARA:816 BFC:280 BRE:345 CVL:257 GES:556 HDF:599 IDF:1236 NAQ:608 NOR:332 OCC:608 PAC:518 PDL:389',
);
export const GERMANY_CUSTOMERS = inAll(
  'DE-',
  'BB:255 BE:368 BW:1123 BY:1325 HB:70 HE:628 HH:186 MV:158 NI:801 NW:1803 RP:413 SH:296 SL:101 SN:404 ST:214 TH:211',
);
