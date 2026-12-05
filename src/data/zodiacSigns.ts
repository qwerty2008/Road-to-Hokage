/**
 * Exact 12 class labels exported by the Teachable Machine model in:
 * https://github.com/ben-tiki/naruto-handsign-recognition
 */
export type ModelSignId =
  | 'Ne'
  | 'Ushi'
  | 'Tora'
  | 'U'
  | 'Tatsu'
  | 'Mi'
  | 'Uma'
  | 'Release'
  | 'Saru'
  | 'Tori'
  | 'Inu'
  | 'I';

export interface ZodiacSign {
  /** Exact class name produced by the ben-tiki Teachable Machine model */
  id: ModelSignId;
  /** Order in the 12 Vietnamese Zodiac cycle (1..12) */
  order: number;
  /** Short Vietnamese zodiac name (Tý, Sửu, Dần, ...) */
  zodiacShort: string;
  /** Vietnamese animal name (Chuột, Trâu, Hổ, ...) */
  animalName: string;
  /** Full display label in Vietnamese */
  displayName: string;
  /** Traditional Japanese Kanji seal */
  kanji: string;
  /** Original Japanese romaji / model label */
  japaneseLabel: string;
  /** Concise Vietnamese finger placement instruction */
  instruction: string;
  /** Quick visual tip for best AI camera detection */
  cameraTip: string;
  /** Exact cell coordinate in the 3x4 reference photo sheet (handsigns.png) */
  spriteCell: {
    row: number;
    col: number;
  };
}

/**
 * Real reference photo sheet hosted via jsDelivr CDN directly from the GitHub repo.
 * Dimensions: 794x969 (3 columns x 4 rows).
 */
export const HANDSIGNS_SHEET_URL =
  'https://cdn.jsdelivr.net/gh/ben-tiki/naruto-handsign-recognition@main/assets/img/handsigns.png';

/**
 * Exact 12 model labels mapped to the 12 Vietnamese Zodiac signs (12 Con Giáp).
 * Ordered strictly from Tý (1) to Hợi (12).
 */
export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: 'Ne',
    order: 1,
    zodiacShort: 'Tý',
    animalName: 'Chuột',
    displayName: 'Tý (Chuột)',
    kanji: '子',
    japaneseLabel: 'Ne',
    instruction:
      'Tay trái duỗi thẳng hai ngón trỏ và giữa hướng lên; tay phải nắm chặt bọc lấy đầu hai ngón tay trái, các ngón còn lại gập gọn.',
    cameraTip: 'Giữ hai tay dựng dọc chính giữa khung hình để thấy rõ bàn tay nắm phía trên.',
    spriteCell: { row: 0, col: 2 },
  },
  {
    id: 'Ushi',
    order: 2,
    zodiacShort: 'Sửu',
    animalName: 'Trâu',
    displayName: 'Sửu (Trâu)',
    kanji: '丑',
    japaneseLabel: 'Ushi',
    instruction:
      'Bàn tay trái dựng dọc lòng hướng sang phải, bàn tay phải duỗi ngang đặt vuông góc lên cổ ngón tay trái tạo thành hình chữ thập.',
    cameraTip: 'Xoay hơi chếch nhẹ để camera thấy rõ góc vuông giao nhau giữa hai bàn tay.',
    spriteCell: { row: 1, col: 2 },
  },
  {
    id: 'Tora',
    order: 3,
    zodiacShort: 'Dần',
    animalName: 'Hổ',
    displayName: 'Dần (Hổ)',
    kanji: '寅',
    japaneseLabel: 'Tora',
    instruction:
      'Đan chéo các ngón áp út và út hai bàn tay vào nhau, dựng thẳng cặp ngón trỏ và ngón giữa chập sát hướng lên trên.',
    cameraTip: 'Để hai ngón trỏ và giữa thẳng đứng rõ ràng, mu bàn tay hướng về camera.',
    spriteCell: { row: 2, col: 2 },
  },
  {
    id: 'U',
    order: 4,
    zodiacShort: 'Mão',
    animalName: 'Mèo',
    displayName: 'Mão (Mèo)',
    kanji: '卯',
    japaneseLabel: 'U',
    instruction:
      'Tay trái duỗi ngang ngón út và ngón trỏ (ngón cái dựng lên), tay phải khum lại ôm phía dưới cạnh bàn tay trái theo phương ngang.',
    cameraTip: 'Giữ bàn tay nằm ngang rõ ngón cái dựng đứng và các ngón duỗi song song.',
    spriteCell: { row: 3, col: 2 },
  },
  {
    id: 'Tatsu',
    order: 5,
    zodiacShort: 'Thìn',
    animalName: 'Rồng',
    displayName: 'Thìn (Rồng)',
    kanji: '辰',
    japaneseLabel: 'Tatsu',
    instruction:
      'Đan xen kẽ các ngón tay lại với nhau ở giữa, chạm đầu hai ngón cái phía trên và đầu hai ngón út phía dưới tạo khung hình thoi.',
    cameraTip: 'Mở nhẹ khoảng hở hình thoi ở trên và dưới để AI phân biệt rõ với ấn Tỵ.',
    spriteCell: { row: 0, col: 1 },
  },
  {
    id: 'Mi',
    order: 6,
    zodiacShort: 'Tỵ',
    animalName: 'Rắn',
    displayName: 'Tỵ (Rắn)',
    kanji: '巳',
    japaneseLabel: 'Mi',
    instruction:
      'Áp sát hai lòng bàn tay vào nhau rồi đan chặt toàn bộ các ngón tay ôm tròn gọn gàng thành một khối kín.',
    cameraTip: 'Khép chặt hai cổ tay và lòng bàn tay thành hình cầu gọn chính giữa khung hình.',
    spriteCell: { row: 1, col: 1 },
  },
  {
    id: 'Uma',
    order: 7,
    zodiacShort: 'Ngọ',
    animalName: 'Ngựa',
    displayName: 'Ngọ (Ngựa)',
    kanji: '午',
    japaneseLabel: 'Uma',
    instruction:
      'Đan chéo các ngón giữa, áp út và út hướng ra ngoài, đồng thời chụm đầu hai ngón trỏ thành đỉnh tam giác hướng lên trên.',
    cameraTip: 'Tạo góc tam giác rõ ràng giữa hai ngón trỏ ở đỉnh trên.',
    spriteCell: { row: 2, col: 1 },
  },
  {
    id: 'Release',
    order: 8,
    zodiacShort: 'Mùi',
    animalName: 'Dê · Giải Ấn',
    displayName: 'Mùi (Giải Ấn)',
    kanji: '未',
    japaneseLabel: 'Release',
    instruction:
      'Chắp thẳng hai lòng bàn tay khít vào nhau theo phương thẳng đứng trước ngực (tư thế tập trung chakra / Giải Ấn trong bộ mô hình gốc).',
    cameraTip: 'Giữ các ngón tay khép kín, hướng thẳng lên trên theo trục dọc.',
    spriteCell: { row: 3, col: 1 },
  },
  {
    id: 'Saru',
    order: 9,
    zodiacShort: 'Thân',
    animalName: 'Khỉ',
    displayName: 'Thân (Khỉ)',
    kanji: '申',
    japaneseLabel: 'Saru',
    instruction:
      'Đặt phẳng hai bàn tay nằm ngang chồng lên nhau ngược chiều, lòng bàn tay áp sát vào nhau và các ngón duỗi thẳng.',
    cameraTip: 'Giữ hai bàn tay thật phẳng theo phương ngang để phân biệt rõ với ấn Tuất.',
    spriteCell: { row: 0, col: 0 },
  },
  {
    id: 'Tori',
    order: 10,
    zodiacShort: 'Dậu',
    animalName: 'Gà',
    displayName: 'Dậu (Gà)',
    kanji: '酉',
    japaneseLabel: 'Tori',
    instruction:
      'Chụm đầu hai bàn tay thành hình chóp nhọn giống mỏ chim, các ngón giữa hơi cong chéo vào trong tạo khoảng rỗng ở giữa.',
    cameraTip: 'Để hai cạnh bàn tay nghiêng tạo hình chữ A rõ nét trước ống kính.',
    spriteCell: { row: 1, col: 0 },
  },
  {
    id: 'Inu',
    order: 11,
    zodiacShort: 'Tuất',
    animalName: 'Chó',
    displayName: 'Tuất (Chó)',
    kanji: '戌',
    japaneseLabel: 'Inu',
    instruction:
      'Nắm chặt bàn tay trái thành nắm đấm đặt bên dưới, úp phẳng lòng bàn tay phải duỗi thẳng đè lên trên nắm đấm trái.',
    cameraTip: 'Hướng mặt nắm đấm ra trước và bàn tay phải đặt phẳng rõ phía trên.',
    spriteCell: { row: 2, col: 0 },
  },
  {
    id: 'I',
    order: 12,
    zodiacShort: 'Hợi',
    animalName: 'Lợn',
    displayName: 'Hợi (Lợn)',
    kanji: '亥',
    japaneseLabel: 'I',
    instruction:
      'Áp sát hai cổ tay vào nhau, gập cong toàn bộ các ngón tay cụp xuống dưới sao cho mu bàn tay hướng lên trên và các đầu ngón hướng vào trong.',
    cameraTip: 'Hơi cúi cổ tay xuống để camera thấy rõ dáng cong cụp đặc trưng của ấn Hợi.',
    spriteCell: { row: 3, col: 0 },
  },
];

export const ZODIAC_BY_ID: Record<ModelSignId, ZodiacSign> = ZODIAC_SIGNS.reduce(
  (acc, sign) => {
    acc[sign.id] = sign;
    return acc;
  },
  {} as Record<ModelSignId, ZodiacSign>,
);

export const MODEL_LABELS_ORDER: ModelSignId[] = [
  'I',
  'Inu',
  'Mi',
  'Ne',
  'Release',
  'Saru',
  'Tatsu',
  'Tora',
  'Tori',
  'U',
  'Uma',
  'Ushi',
];
