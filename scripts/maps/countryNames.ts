/**
 * The names of the states and provinces by their code: English, Japanese, Chinese, and the language
 * of the country where that is another one (German, French). Natural Earth has names too, but
 * mixes long and short ones, simplified and traditional characters, and has a few of a city in place
 * of its state.
 */
type Names = { languages: readonly string[]; names: Record<string, readonly string[]> };

/** One line for each: the code, then the names, divided by `|`. */
const table = (languages: readonly string[], text: string): Names => ({
  languages,
  names: Object.fromEntries(
    text
      .trim()
      .split('\n')
      .map((line) => {
        const [id = '', ...names] = line.trim().split('|');
        return [id, names] as const;
      }),
  ),
});

export const NAMES: Record<string, Names> = {
  'united-states': table(
    ['ja', 'zh'],
    `
    US-AK|Alaska|アラスカ州|阿拉斯加州
    US-AL|Alabama|アラバマ州|亚拉巴马州
    US-AR|Arkansas|アーカンソー州|阿肯色州
    US-AZ|Arizona|アリゾナ州|亚利桑那州
    US-CA|California|カリフォルニア州|加利福尼亚州
    US-CO|Colorado|コロラド州|科罗拉多州
    US-CT|Connecticut|コネチカット州|康涅狄格州
    US-DC|District of Columbia|ワシントンD.C.|华盛顿哥伦比亚特区
    US-DE|Delaware|デラウェア州|特拉华州
    US-FL|Florida|フロリダ州|佛罗里达州
    US-GA|Georgia|ジョージア州|佐治亚州
    US-HI|Hawaii|ハワイ州|夏威夷州
    US-IA|Iowa|アイオワ州|艾奥瓦州
    US-ID|Idaho|アイダホ州|爱达荷州
    US-IL|Illinois|イリノイ州|伊利诺伊州
    US-IN|Indiana|インディアナ州|印第安纳州
    US-KS|Kansas|カンザス州|堪萨斯州
    US-KY|Kentucky|ケンタッキー州|肯塔基州
    US-LA|Louisiana|ルイジアナ州|路易斯安那州
    US-MA|Massachusetts|マサチューセッツ州|马萨诸塞州
    US-MD|Maryland|メリーランド州|马里兰州
    US-ME|Maine|メイン州|缅因州
    US-MI|Michigan|ミシガン州|密歇根州
    US-MN|Minnesota|ミネソタ州|明尼苏达州
    US-MO|Missouri|ミズーリ州|密苏里州
    US-MS|Mississippi|ミシシッピ州|密西西比州
    US-MT|Montana|モンタナ州|蒙大拿州
    US-NC|North Carolina|ノースカロライナ州|北卡罗来纳州
    US-ND|North Dakota|ノースダコタ州|北达科他州
    US-NE|Nebraska|ネブラスカ州|内布拉斯加州
    US-NH|New Hampshire|ニューハンプシャー州|新罕布什尔州
    US-NJ|New Jersey|ニュージャージー州|新泽西州
    US-NM|New Mexico|ニューメキシコ州|新墨西哥州
    US-NV|Nevada|ネバダ州|内华达州
    US-NY|New York|ニューヨーク州|纽约州
    US-OH|Ohio|オハイオ州|俄亥俄州
    US-OK|Oklahoma|オクラホマ州|俄克拉何马州
    US-OR|Oregon|オレゴン州|俄勒冈州
    US-PA|Pennsylvania|ペンシルベニア州|宾夕法尼亚州
    US-RI|Rhode Island|ロードアイランド州|罗得岛州
    US-SC|South Carolina|サウスカロライナ州|南卡罗来纳州
    US-SD|South Dakota|サウスダコタ州|南达科他州
    US-TN|Tennessee|テネシー州|田纳西州
    US-TX|Texas|テキサス州|得克萨斯州
    US-UT|Utah|ユタ州|犹他州
    US-VA|Virginia|バージニア州|弗吉尼亚州
    US-VT|Vermont|バーモント州|佛蒙特州
    US-WA|Washington|ワシントン州|华盛顿州
    US-WI|Wisconsin|ウィスコンシン州|威斯康星州
    US-WV|West Virginia|ウェストバージニア州|西弗吉尼亚州
    US-WY|Wyoming|ワイオミング州|怀俄明州`,
  ),
  china: table(
    ['ja', 'zh'],
    `
    CN-AH|Anhui|安徽省|安徽省
    CN-BJ|Beijing|北京市|北京市
    CN-CQ|Chongqing|重慶市|重庆市
    CN-FJ|Fujian|福建省|福建省
    CN-GD|Guangdong|広東省|广东省
    CN-GS|Gansu|甘粛省|甘肃省
    CN-GX|Guangxi|広西チワン族自治区|广西壮族自治区
    CN-GZ|Guizhou|貴州省|贵州省
    CN-HA|Henan|河南省|河南省
    CN-HB|Hubei|湖北省|湖北省
    CN-HE|Hebei|河北省|河北省
    CN-HI|Hainan|海南省|海南省
    CN-HK|Hong Kong|香港|香港
    CN-HL|Heilongjiang|黒竜江省|黑龙江省
    CN-HN|Hunan|湖南省|湖南省
    CN-JL|Jilin|吉林省|吉林省
    CN-JS|Jiangsu|江蘇省|江苏省
    CN-JX|Jiangxi|江西省|江西省
    CN-LN|Liaoning|遼寧省|辽宁省
    CN-MO|Macau|マカオ|澳门
    CN-NM|Inner Mongolia|内モンゴル自治区|内蒙古自治区
    CN-NX|Ningxia|寧夏回族自治区|宁夏回族自治区
    CN-QH|Qinghai|青海省|青海省
    CN-SC|Sichuan|四川省|四川省
    CN-SD|Shandong|山東省|山东省
    CN-SH|Shanghai|上海市|上海市
    CN-SN|Shaanxi|陝西省|陕西省
    CN-SX|Shanxi|山西省|山西省
    CN-TJ|Tianjin|天津市|天津市
    CN-TW|Taiwan|台湾|台湾
    CN-XJ|Xinjiang|新疆ウイグル自治区|新疆维吾尔自治区
    CN-XZ|Tibet|チベット自治区|西藏自治区
    CN-YN|Yunnan|雲南省|云南省
    CN-ZJ|Zhejiang|浙江省|浙江省`,
  ),
  'united-kingdom': table(
    ['ja', 'zh'],
    `
    E12000001|North East|ノース・イースト|英格兰东北部
    E12000002|North West|ノース・ウェスト|英格兰西北部
    E12000003|Yorkshire and The Humber|ヨークシャー・アンド・ザ・ハンバー|约克郡-亨伯
    E12000004|East Midlands|イースト・ミッドランズ|东米德兰兹
    E12000005|West Midlands|ウェスト・ミッドランズ|西米德兰兹
    E12000006|East of England|イースト・オブ・イングランド|英格兰东部
    E12000007|London|ロンドン|伦敦
    E12000008|South East|サウス・イースト|英格兰东南部
    E12000009|South West|サウス・ウェスト|英格兰西南部
    N92000002|Northern Ireland|北アイルランド|北爱尔兰
    S92000003|Scotland|スコットランド|苏格兰
    W92000004|Wales|ウェールズ|威尔士`,
  ),
  france: table(
    ['ja', 'zh', 'fr'],
    `
    FR-20R|Corsica|コルシカ|科西嘉|Corse
    FR-971|Guadeloupe|グアドループ|瓜德罗普|Guadeloupe
    FR-972|Martinique|マルティニーク|马提尼克|Martinique
    FR-973|French Guiana|フランス領ギアナ|法属圭亚那|Guyane
    FR-974|Réunion|レユニオン|留尼汪|La Réunion
    FR-976|Mayotte|マヨット|马约特|Mayotte
    FR-ARA|Auvergne-Rhône-Alpes|オーヴェルニュ＝ローヌ＝アルプ|奥弗涅-罗讷-阿尔卑斯|Auvergne-Rhône-Alpes
    FR-BFC|Bourgogne-Franche-Comté|ブルゴーニュ＝フランシュ＝コンテ|勃艮第-弗朗什-孔泰|Bourgogne-Franche-Comté
    FR-BRE|Brittany|ブルターニュ|布列塔尼|Bretagne
    FR-CVL|Centre-Val de Loire|サントル＝ヴァル・ド・ロワール|中央-卢瓦尔河谷|Centre-Val de Loire
    FR-GES|Grand Est|グラン・テスト|大东部|Grand Est
    FR-HDF|Hauts-de-France|オー＝ド＝フランス|上法兰西|Hauts-de-France
    FR-IDF|Île-de-France|イル＝ド＝フランス|法兰西岛|Île-de-France
    FR-NAQ|Nouvelle-Aquitaine|ヌーヴェル＝アキテーヌ|新阿基坦|Nouvelle-Aquitaine
    FR-NOR|Normandy|ノルマンディー|诺曼底|Normandie
    FR-OCC|Occitania|オクシタニー|奥克西塔尼|Occitanie
    FR-PAC|Provence-Alpes-Côte d'Azur|プロヴァンス＝アルプ＝コート・ダジュール|普罗旺斯-阿尔卑斯-蓝色海岸|Provence-Alpes-Côte d'Azur
    FR-PDL|Pays de la Loire|ペイ・ド・ラ・ロワール|卢瓦尔河地区|Pays de la Loire`,
  ),
  germany: table(
    ['ja', 'zh', 'de'],
    `
    DE-BB|Brandenburg|ブランデンブルク州|勃兰登堡州|Brandenburg
    DE-BE|Berlin|ベルリン|柏林|Berlin
    DE-BW|Baden-Württemberg|バーデン＝ヴュルテンベルク州|巴登-符腾堡州|Baden-Württemberg
    DE-BY|Bavaria|バイエルン州|巴伐利亚州|Bayern
    DE-HB|Bremen|ブレーメン州|不来梅州|Bremen
    DE-HE|Hesse|ヘッセン州|黑森州|Hessen
    DE-HH|Hamburg|ハンブルク|汉堡|Hamburg
    DE-MV|Mecklenburg-Western Pomerania|メクレンブルク＝フォアポンメルン州|梅克伦堡-前波美拉尼亚州|Mecklenburg-Vorpommern
    DE-NI|Lower Saxony|ニーダーザクセン州|下萨克森州|Niedersachsen
    DE-NW|North Rhine-Westphalia|ノルトライン＝ヴェストファーレン州|北莱茵-威斯特法伦州|Nordrhein-Westfalen
    DE-RP|Rhineland-Palatinate|ラインラント＝プファルツ州|莱茵兰-普法尔茨州|Rheinland-Pfalz
    DE-SH|Schleswig-Holstein|シュレースヴィヒ＝ホルシュタイン州|石勒苏益格-荷尔斯泰因州|Schleswig-Holstein
    DE-SL|Saarland|ザールラント州|萨尔州|Saarland
    DE-SN|Saxony|ザクセン州|萨克森州|Sachsen
    DE-ST|Saxony-Anhalt|ザクセン＝アンハルト州|萨克森-安哈尔特州|Sachsen-Anhalt
    DE-TH|Thuringia|テューリンゲン州|图林根州|Thüringen`,
  ),
};
