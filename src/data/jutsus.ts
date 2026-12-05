import type { ModelSignId } from './zodiacSigns';

export type JutsuElement =
  | 'fire'
  | 'lightning'
  | 'water'
  | 'wind'
  | 'earth'
  | 'ice'
  | 'shadow';

export interface ElementMeta {
  id: JutsuElement;
  label: string;
  kanji: string;
  accentHex: string;
  secondaryHex: string;
  textClass: string;
  borderClass: string;
  bgTintClass: string;
}

export const ELEMENT_META: Record<JutsuElement, ElementMeta> = {
  fire: {
    id: 'fire',
    label: 'Hỏa Độn',
    kanji: '火',
    accentHex: '#E85D22',
    secondaryHex: '#F5B041',
    textClass: 'text-[#F47A42]',
    borderClass: 'border-[#E85D22]/40',
    bgTintClass: 'bg-[#E85D22]/10',
  },
  lightning: {
    id: 'lightning',
    label: 'Lôi Độn',
    kanji: '雷',
    accentHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
    textClass: 'text-[#56CCF2]',
    borderClass: 'border-[#38BDF8]/40',
    bgTintClass: 'bg-[#38BDF8]/10',
  },
  water: {
    id: 'water',
    label: 'Thủy Độn',
    kanji: '水',
    accentHex: '#0EA5E9',
    secondaryHex: '#67E8F9',
    textClass: 'text-[#38BDF8]',
    borderClass: 'border-[#0EA5E9]/40',
    bgTintClass: 'bg-[#0EA5E9]/10',
  },
  wind: {
    id: 'wind',
    label: 'Phong Độn',
    kanji: '風',
    accentHex: '#34D399',
    secondaryHex: '#A7F3D0',
    textClass: 'text-[#52DFA7]',
    borderClass: 'border-[#34D399]/40',
    bgTintClass: 'bg-[#34D399]/10',
  },
  earth: {
    id: 'earth',
    label: 'Thổ Độn',
    kanji: '土',
    accentHex: '#D9A441',
    secondaryHex: '#FDE68A',
    textClass: 'text-[#E3B45A]',
    borderClass: 'border-[#D9A441]/40',
    bgTintClass: 'bg-[#D9A441]/10',
  },
  ice: {
    id: 'ice',
    label: 'Băng Độn',
    kanji: '氷',
    accentHex: '#7DD3FC',
    secondaryHex: '#F0F9FF',
    textClass: 'text-[#93DDFD]',
    borderClass: 'border-[#7DD3FC]/40',
    bgTintClass: 'bg-[#7DD3FC]/10',
  },
  shadow: {
    id: 'shadow',
    label: 'Ảnh Thuật',
    kanji: '影',
    accentHex: '#F59E0B',
    secondaryHex: '#FEF3C7',
    textClass: 'text-[#F6B749]',
    borderClass: 'border-[#F59E0B]/40',
    bgTintClass: 'bg-[#F59E0B]/10',
  },
};

export interface Jutsu {
  id: string;
  name: string;
  originalName: string;
  kanjiTitle: string;
  element: JutsuElement;
  rank: 'Cấp D' | 'Cấp C' | 'Cấp B' | 'Cấp A' | 'Cấp S';
  sequence: ModelSignId[];
  description: string;
  vfxVariant:
    | 'fireball'
    | 'magma'
    | 'thunderstorm'
    | 'chidori'
    | 'tidal_wave'
    | 'water_dragon'
    | 'fog'
    | 'tornado'
    | 'sandstorm'
    | 'earth_wall'
    | 'ice_shard'
    | 'shadow_clone';
}

/**
 * Includes all 10 original jutsu combinations from ben-tiki/naruto-handsign-recognition/assets/jutsus.json
 * plus 2 classic quick Naruto academy jutsus using the exact same model labels.
 */
export const JUTSUS: Jutsu[] = [
  {
    id: 'fireball',
    name: 'Hỏa Độn: Hào Hỏa Cầu Chi Thuật',
    originalName: 'Fire Ball Jutsu',
    kanjiTitle: '火遁・豪火球の術',
    element: 'fire',
    rank: 'Cấp C',
    sequence: ['Tora', 'Tatsu', 'Mi', 'Tori', 'Tora'],
    description:
      'Chiêu thức đặc trưng của tộc Uchiha — nén chakra hỏa hệ trong lồng ngực rồi phóng ra quả cầu lửa khổng lồ thiêu rụi phía trước.',
    vfxVariant: 'fireball',
  },
  {
    id: 'thunderstorm',
    name: 'Lôi Độn: Lôi Bạo Chi Thuật',
    originalName: 'Thunderstorm Jutsu',
    kanjiTitle: '雷遁・雷暴の術',
    element: 'lightning',
    rank: 'Cấp B',
    sequence: ['Uma', 'Tora', 'Mi'],
    description:
      'Chỉ với 3 ấn gọn lẹ, tụ điện tích cao áp xung quanh cơ thể và giáng cơn bão sét xanh chói lòa xuống mục tiêu.',
    vfxVariant: 'thunderstorm',
  },
  {
    id: 'chidori',
    name: 'Lôi Độn: Thiên Điểu (Chidori)',
    originalName: 'Chidori',
    kanjiTitle: '雷遁・千鳥',
    element: 'lightning',
    rank: 'Cấp A',
    sequence: ['Ushi', 'U', 'Saru'],
    description:
      'Tập trung mật độ lôi chakra cực đại vào lòng bàn tay, phát ra âm thanh tựa ngàn cánh chim hót và tia điện sắc lẹm.',
    vfxVariant: 'chidori',
  },
  {
    id: 'shadow-clone',
    name: 'Ảnh Phân Thân Chi Thuật',
    originalName: 'Shadow Clone Jutsu',
    kanjiTitle: '影分身の術',
    element: 'shadow',
    rank: 'Cấp B',
    sequence: ['Tora', 'Mi', 'Release'],
    description:
      'Nhẫn thuật thương hiệu của Naruto — phân chia đồng đều chakra tạo ra bản thể thực thụ cùng màn khói trắng bùng nổ.',
    vfxVariant: 'shadow_clone',
  },
  {
    id: 'magma-eruption',
    name: 'Hỏa Độn: Nham Tương Phún Trào',
    originalName: 'Magma Eruption Jutsu',
    kanjiTitle: '熔遁・溶岩噴出の術',
    element: 'fire',
    rank: 'Cấp A',
    sequence: ['Tora', 'Tatsu', 'Ne', 'Tora'],
    description:
      'Kích hoạt luồng nhiệt địa tâm làm phun trào dung nham nóng chảy cùng những cột tia lửa rực đỏ.',
    vfxVariant: 'magma',
  },
  {
    id: 'tidal-wave',
    name: 'Thủy Độn: Đại Bộc Bố Chi Thuật',
    originalName: 'Tidal Wave Jutsu',
    kanjiTitle: '水遁・大瀑布の術',
    element: 'water',
    rank: 'Cấp A',
    sequence: ['Uma', 'Mi', 'Inu', 'Tatsu', 'Release'],
    description:
      'Triệu hồi cơn sóng thần xoáy cuộn khổng lồ cuốn phăng mọi chướng ngại vật trên chiến trường.',
    vfxVariant: 'tidal_wave',
  },
  {
    id: 'water-strike',
    name: 'Thủy Độn: Thủy Long Đạn',
    originalName: 'Water Strike Jutsu',
    kanjiTitle: '水遁・水龍弾の術',
    element: 'water',
    rank: 'Cấp B',
    sequence: ['Tora', 'U', 'Ne', 'Tori', 'Saru'],
    description:
      'Biến đổi thủy chakra thành dòng nước áp suất cao cuộn xoáy tựa thủy long lao thẳng vào đối phương.',
    vfxVariant: 'water_dragon',
  },
  {
    id: 'fog-concealment',
    name: 'Thủy Độn: Vụ Ẩn Chi Thuật',
    originalName: 'Fog Concealment Jutsu',
    kanjiTitle: '水遁・霧隠れの術',
    element: 'water',
    rank: 'Cấp D',
    sequence: ['Tori', 'Tatsu', 'Mi', 'Ne', 'Uma'],
    description:
      'Bí thuật làng Sương Mù bao phủ không gian trong làn sương dày đặc chứa chakra để ẩn thân và áp sát.',
    vfxVariant: 'fog',
  },
  {
    id: 'tornado',
    name: 'Phong Độn: Long Quyển Phong',
    originalName: 'Tornado Jutsu',
    kanjiTitle: '風遁・竜巻の術',
    element: 'wind',
    rank: 'Cấp B',
    sequence: ['Ushi', 'U', 'Inu', 'Tatsu', 'Tori'],
    description:
      'Tạo ra cột lốc xoáy gió xanh ngọc sắc bén cắt xé không khí với tốc độ xoay cực đại.',
    vfxVariant: 'tornado',
  },
  {
    id: 'sandstorm',
    name: 'Phong Độn: Sa Bão Chi Thuật',
    originalName: 'Sandstorm Jutsu',
    kanjiTitle: '風遁・砂嵐の術',
    element: 'wind',
    rank: 'Cấp B',
    sequence: ['Uma', 'U', 'Inu', 'Saru', 'Tori'],
    description:
      'Khuấy động cơn bão cát vàng sa mạc cuồn cuộn che khuất tầm nhìn và gây sức ép tứ phía.',
    vfxVariant: 'sandstorm',
  },
  {
    id: 'earth-wall',
    name: 'Thổ Độn: Thổ Lưu Bích',
    originalName: 'Earth Wall Jutsu',
    kanjiTitle: '土遁・土流壁',
    element: 'earth',
    rank: 'Cấp B',
    sequence: ['Saru', 'Ne', 'Tatsu', 'Ushi', 'Tora'],
    description:
      'Truyền chakra xuống mặt đất nâng lên bức tường đá kiên cố chặn đứng mọi đòn tấn công trực diện.',
    vfxVariant: 'earth_wall',
  },
  {
    id: 'ice-shard',
    name: 'Băng Độn: Băng Tiễn Chi Thuật',
    originalName: 'Ice Shard Jutsu',
    kanjiTitle: '氷遁・氷柱の術',
    element: 'ice',
    rank: 'Cấp A',
    sequence: ['Tori', 'Saru', 'Mi', 'Tori', 'Release'],
    description:
      'Ngưng tụ hơi ẩm trong không khí thành hàng loạt mảnh băng tinh thể sắc bén phóng đi như mưa tên.',
    vfxVariant: 'ice_shard',
  },
];
