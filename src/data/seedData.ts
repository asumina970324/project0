import {
  CharacterProfile,
  CrystalMaterialKey,
  ExchangeRecipe,
  GachaBanner,
  GachaMilestone,
  NewsSlide,
  RedemptionBoxItem,
  Skin,
  SkinCombo,
  SmallItemKey,
  Wallet,
  WeaponProfile,
} from '../types';
import { createDefaultLonnyMandayProfile } from '../utils/elementMeta';

export const CRYSTAL_STONE_PURPLE_ICON = '/assets/aistudio/image_a4bb373d.png';
export const CRYSTAL_GEM_ICON = '/assets/aistudio/image_a8617534.png';
export const CRYSTAL_SHARDS_ICON = '/assets/aistudio/image_c1f9a3a0.png';
export const CRYSTAL_TAG_BADGE_ICON = '/assets/aistudio/image_1797f4d5.png';
export const CRYSTAL_FIRST_SKIN_IMAGE = '/assets/aistudio/image_85b8cff9.png';

export const BATTLE_PASS_BADGE_ICON = '/assets/icons/badge_battle_pass.png';
export const CHEST_CHARACTER_ICON = '/assets/icons/chest_character.png';
export const CHEST_WEAPON_ICON = '/assets/icons/chest_weapon.png';
export const CHEST_RESOURCE_ICON = '/assets/icons/chest_resource.png';

export const CRYSTAL_SINGLE_STONE_COST = 160;
export const CRYSTAL_MULTI_STONE_PER_ROLL = 145;
export const CRYSTAL_MULTI_STONE_TOTAL = CRYSTAL_MULTI_STONE_PER_ROLL * 5;
export const CRYSTAL_SOFT_PITY_START = 185;
export const CRYSTAL_HARD_PITY = 200;
export const CRYSTAL_BASE_GEM_RATE = 0.0015;
export const CRYSTAL_SOFT_PITY_GEM_RATE = 0.05;

export const CRYSTAL_SHARD_DUPLICATE_AMOUNT = 100;
export const CRYSTAL_SHARD_TO_GEM_COST = 2100;
export const CRYSTAL_SHARD_FIVE_STAR_COST = 1100;
export const CRYSTAL_SHARD_FOUR_STAR_COST = 110;
export const CRYSTAL_FIVE_STAR_CHARACTERS = ['Janelle', 'Gladius'] as const;

export interface CrystalUpgradeMaterialMeta {
  key: CrystalMaterialKey;
  name: string;
  shortDesc: string;
  rarity: 3 | 4;
  dropAmount: number;
  iconUrl: string;
}

export const CRYSTAL_UPGRADE_MATERIALS: Record<
  CrystalMaterialKey,
  CrystalUpgradeMaterialMeta
> = {
  crystal_resin: {
    key: 'crystal_resin',
    name: 'Nhựa Cô Đọng Pha Lê',
    shortDesc: 'Nhựa năng lượng dùng mở ải & luyện nguyên liệu trang bị',
    rarity: 4,
    dropAmount: 1,
    iconUrl: '/assets/icons/item_moon_resin.png',
  },
  equip_core: {
    key: 'equip_core',
    name: 'Lõi Tinh Luyện Trang Bị',
    shortDesc: 'Lõi hợp kim nâng bậc & đột phá trang bị',
    rarity: 4,
    dropAmount: 1,
    iconUrl: '/assets/icons/item_time_hourglass.png',
  },
  equip_whetstone: {
    key: 'equip_whetstone',
    name: 'Tinh Chất Mài Trang Bị',
    shortDesc: 'Nguyên liệu tăng cấp & cường hóa trang bị',
    rarity: 3,
    dropAmount: 3,
    iconUrl: '/assets/icons/item_stamina_vial.png',
  },
  starlight_dust: {
    key: 'starlight_dust',
    name: 'Bụi Sao Cường Hóa',
    shortDesc: 'Tinh bụi pha lê hỗ trợ nâng cấp phụ kiện trang bị',
    rarity: 3,
    dropAmount: 5,
    iconUrl: '/assets/icons/stone_normal.png',
  },
};

export const CRYSTAL_CHEST_CHARACTER_NAMES = [
  'Gris',
  'Xaloben',
  'Bertha',
  'Sayuri',
] as const;

export const DEFAULT_CRYSTAL_FOUR_STAR_SKIN_IDS = [
  'skin-custom-1798103581720',
  'skin-custom-1797877007928',
  'skin-custom-1797078374915',
  'skin-custom-1797076396947',
] as const;

export const CURRENCY_META = {
  stone_normal: {
    name: 'Ngọc Thường',
    shortName: 'Ngọc',
    icon: '/assets/icons/stone_normal.png',
    desc: 'Dùng mua skin tại Cửa Hàng hoặc đổi 100 Ngọc = 1 Vé Quay Skin.',
  },
  stone_star: {
    name: 'Đá Đặc Biệt',
    shortName: 'Đá Đặc Biệt',
    icon: '/assets/icons/stone_star.png',
    desc: 'Tinh thạch sao dùng mua skin đặc biệt hoặc đổi vé quay skin.',
  },
  ticket_normal: {
    name: 'Vé Roll Thường',
    shortName: 'Vé Thường',
    icon: '/assets/icons/ticket_normal.png',
    desc: 'Sử dụng tại Banner Dạ Tiệc & Cửa Hàng Thường.',
  },
  ticket_limit: {
    name: 'Vé Quay Skin',
    shortName: 'Vé Skin',
    icon: '/assets/icons/ticket_skin_gacha.png',
    desc: 'Vé quay Gacha Skin giới hạn 5 sao.',
  },
  gacha_points: {
    name: 'Huy Hiệu Gacha',
    shortName: 'Huy Hiệu',
    icon: '/assets/icons/gacha_badge.png',
    desc: 'Huy hiệu sao nhận được khi quay Gacha để đổi Skin 5 sao tại Shop Đổi Huy Hiệu.',
  },
  stone_purple: {
    name: 'Đá Tím Crystal',
    shortName: 'Đá Tím',
    icon: '/assets/aistudio/image_a4bb373d.png',
    desc: 'Tinh thể phụ trợ lưu trữ.',
  },
  crystal_gem: {
    name: 'Đá Quý Crystal',
    shortName: 'Đá Quý',
    icon: '/assets/aistudio/image_a8617534.png',
    desc: 'Bảo thạch hiếm từ Banner Crystal (bảo hiểm 200 lượt hoặc đổi 2,100 Crystal Shards), dùng đổi trực tiếp Skin bậc Crystal.',
  },
  crystal_shards: {
    name: 'Crystal Shards',
    shortName: 'Shards',
    icon: '/assets/aistudio/image_c1f9a3a0.png',
    desc: 'Nhận +100 Crystal Shards khi trùng skin tại Banner Crystal. Đổi 2,100 Shards = 1 Đá Quý Crystal, 1,100 Shards = Skin 5★ Janelle/Gladius, hoặc 110 Shards = Skin 4★ Pool.',
  },
} as const;

export const INITIAL_WALLET: Wallet = {
  stoneNormal: 2400,
  stoneStar: 480,
  ticketNormal: 12,
  ticketLimit: 18,
  gachaPoints: 180,
  stonePurple: 5,
  crystalGem: 0,
  crystalShards: 0,
};

export const INITIAL_CHARACTERS: CharacterProfile[] = [
  {
    name: 'Genevieve',
    title: 'Nàng Thơ Vòng Ngựa Sao',
    rarity: 5,
    element: 'Gió · Tinh Tú',
    elementKey: 'quantum',
    role: 'Hòa Hợp · Hỗ Trợ',
    combatRoleKey: 'supporter',
    faction: 'Đoàn Vũ Hội Aurelle',
    nation: 'Đế Quốc Pha Lê Aurelle',
    species: 'Tinh Linh Ánh Sao',
    versionAdded: '1.0',
    cv: 'Hanazawa Kana',
    birthday: '18/04',
    avatarUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
    bio: 'Ngôi sao sáng của đại lộ pha lê, dẫn dắt nhịp điệu ánh sáng và khuếch đại sức mạnh toàn đội trên sân khấu lễ hội.',
    bonds: [
      {
        targetName: 'Cyndi',
        relation: 'Bạn diễn sân khấu',
        note: 'Cùng chủ trì đêm hội đại lộ pha lê, phối hợp nhịp ánh sáng và phản chiếu gương.',
      },
      {
        targetName: 'Milan',
        relation: 'Cộng sự sân khấu',
        note: 'Thường song ca cùng Milan trong các buổi tổng duyệt Gala Hoàng Gia.',
      },
    ],
    recommendedTeams: [
      {
        id: 'team-genevieve-gala',
        name: 'Vũ Điệu Pha Lê (Hypercarry)',
        archetype: 'Hypercarry',
        strategyNote: 'Genevieve tăng tốc độ ra chiêu & sát thương bạo kích cho Cyndi dồn sát thương chủ lực, Milan bổ trợ diện rộng và Ciel giữ khiên tầng mây.',
        slots: [
          {
            characterName: 'Cyndi',
            role: 'DPS Chính',
            weaponName: 'Lưỡi Gương Đỏ Thẫm',
            elementKey: 'fire',
            note: 'Kích hoạt chuỗi phản chiếu bạo kích',
          },
          {
            characterName: 'Genevieve',
            role: 'Hỗ Trợ / Buff',
            weaponName: 'Quyền Trượng Vòng Ngựa Sao',
            elementKey: 'quantum',
            note: 'Buff ST Bạo Kích & Năng Lượng toàn đội',
          },
          {
            characterName: 'Milan',
            role: 'Sub-DPS',
            weaponName: 'Đàn Pha Lê Hoàng Kim',
            elementKey: 'lightning',
            note: 'Dọn quái diện rộng và cộng hưởng Lôi',
          },
          {
            characterName: 'Ciel',
            role: 'Sinh Tồn / Khiên',
            weaponName: 'Khinh Khiên Bóng Bay',
            elementKey: 'nature',
            note: 'Tạo lá chắn tầng mây bảo vệ đội hình',
          },
        ],
      },
    ],
  },
  {
    name: 'Cyndi',
    title: 'Ảo Ảnh Gương Đêm',
    rarity: 5,
    element: 'Lửa · Hồng Ngọc',
    elementKey: 'fire',
    role: 'Săn Bắn · Chủ Lực',
    combatRoleKey: 'attacker',
    faction: 'Nhà Hát Gương Đỏ',
    nation: 'Đế Quốc Pha Lê Aurelle',
    species: 'Nhân Loại',
    versionAdded: '1.0',
    cv: 'Sawashiro Miyuki',
    birthday: '31/10',
    avatarUrl: '/assets/aistudio/cyndi_mirror_house_clean_1795399788423_0012d088.jpg',
    bio: 'Nghệ sĩ ẩn mình sau khung gương bạc, biến mỗi mảnh phản chiếu thành đòn bạo kích tốc độ cao.',
    bonds: [
      {
        targetName: 'Genevieve',
        relation: 'Tri kỷ',
        note: 'Luôn đứng sau hậu trường điều chỉnh ánh gương cho từng màn trình diễn của Genevieve.',
      },
    ],
    recommendedTeams: [
      {
        id: 'team-cyndi-mirror-burst',
        name: 'Phản Chiếu Hỏa Diệm',
        archetype: 'Hypercarry',
        strategyNote: 'Tối ưu vòng lặp bạo kích đơn mục tiêu của Cyndi nhờ buff tốc độ hành động từ Genevieve và lá chắn an toàn của Ciel.',
        slots: [
          {
            characterName: 'Cyndi',
            role: 'DPS Chính',
            weaponName: 'Lưỡi Gương Đỏ Thẫm',
            elementKey: 'fire',
          },
          {
            characterName: 'Genevieve',
            role: 'Hỗ Trợ / Buff',
            weaponName: 'Quyền Trượng Vòng Ngựa Sao',
            elementKey: 'quantum',
          },
          {
            characterName: 'Ciel',
            role: 'Sinh Tồn / Khiên',
            weaponName: 'Khinh Khiên Bóng Bay',
            elementKey: 'nature',
          },
          {
            characterName: 'Milan',
            role: 'Sub-DPS',
            weaponName: 'Ám Tiễn Sân Khấu',
            elementKey: 'lightning',
          },
        ],
      },
    ],
  },
  {
    name: 'Milan',
    title: 'Diva Hoàng Kim',
    rarity: 5,
    element: 'Điện · Cộng Hưởng',
    elementKey: 'lightning',
    role: 'Tri Thức · Diện Rộng',
    combatRoleKey: 'attacker',
    faction: 'Đại Hí Viện Hoàng Gia',
    nation: 'Liên Bang Hoàng Kim',
    species: 'Nhân Loại',
    versionAdded: '1.1',
    cv: 'Mizuki Nana',
    birthday: '09/08',
    avatarUrl: '/assets/aistudio/milan_exact_hair_theater_1795400812195_ebcd21af.jpg',
    bio: 'Giọng ca vàng làm bừng sáng khán phòng với cặp loa pha lê phát xung sóng âm lôi điện.',
    bonds: [
      {
        targetName: 'Ciel',
        relation: 'Ân nhân',
        note: 'Được Ciel bảo vệ khỏi sự cố sập đèn sân khấu trong chuyến lưu diễn Quần Đảo Mây Bạc.',
      },
    ],
    recommendedTeams: [
      {
        id: 'team-milan-echo',
        name: 'Hòa Tấu Lôi Âm (Quickswap)',
        archetype: 'Đổi Nhanh (Quickswap)',
        strategyNote: 'Luân chuyển kỹ năng nộ liên tục giữa Milan và Cyndi, tận dụng cộng hưởng Gió-Điện để xóa sổ sóng quái.',
        slots: [
          {
            characterName: 'Milan',
            role: 'DPS Chính',
            weaponName: 'Đàn Pha Lê Hoàng Kim',
            elementKey: 'lightning',
          },
          {
            characterName: 'Genevieve',
            role: 'Hỗ Trợ / Buff',
            weaponName: 'Nhật Ký Ánh Sao',
            elementKey: 'quantum',
          },
          {
            characterName: 'Cyndi',
            role: 'Sub-DPS',
            weaponName: 'Lưỡi Gương Đỏ Thẫm',
            elementKey: 'fire',
          },
          {
            characterName: 'Ciel',
            role: 'Sinh Tồn / Khiên',
            weaponName: 'Khinh Khiên Bóng Bay',
            elementKey: 'nature',
          },
        ],
      },
    ],
  },
  {
    name: 'Ciel',
    title: 'Sứ Giả Tầng Mây',
    rarity: 4,
    element: 'Cỏ · Thiên Thanh',
    elementKey: 'nature',
    role: 'Bảo Hộ · Khiên',
    combatRoleKey: 'defender',
    faction: 'Học Viện Bầu Trời',
    nation: 'Quần Đảo Mây Bạc',
    species: 'Thiên Dực',
    versionAdded: '1.1',
    cv: 'Takahashi Rie',
    birthday: '22/02',
    avatarUrl: '/assets/aistudio/ciel_castle_balloons_exact_1795403148440_1065afad.jpg',
    bio: 'Người canh giữ lâu đài bóng bay giữa tầng mây, tạo lớp khiên nhẹ nhàng che chở đồng đội.',
    bonds: [
      {
        targetName: 'Milan',
        relation: 'Đồng đội',
        note: 'Giữ vững lá chắn tầng mây giúp khán phòng ngoài trời của Milan không bị gió bão làm gián đoạn.',
      },
    ],
    recommendedTeams: [
      {
        id: 'team-ciel-f2p',
        name: 'Pháo Đài Tầng Mây',
        archetype: 'Đội Hình F2P',
        strategyNote: 'Đội hình an toàn dễ vận hành xoay quanh lá chắn bền bỉ của Ciel và hồi năng lượng ổn định.',
        slots: [
          {
            characterName: 'Ciel',
            role: 'Sinh Tồn / Khiên',
            weaponName: 'Khinh Khiên Bóng Bay',
            elementKey: 'nature',
          },
          {
            characterName: 'Milan',
            role: 'DPS Chính',
            weaponName: 'Đàn Pha Lê Hoàng Kim',
            elementKey: 'lightning',
          },
          {
            characterName: 'Genevieve',
            role: 'Hỗ Trợ / Buff',
            weaponName: 'Nhật Ký Ánh Sao',
            elementKey: 'quantum',
          },
          {
            characterName: 'Cyndi',
            role: 'Sub-DPS',
            weaponName: 'Kiếm Gương Bạc',
            elementKey: 'fire',
          },
        ],
      },
    ],
  },
  {
    name: 'Tất Cả Idol',
    title: 'Ấn Bản Hợp Tác Kỷ Niệm',
    rarity: 5,
    element: 'Gió · Đa Hệ',
    elementKey: 'quantum',
    role: 'Bộ Sưu Tập Đặc Biệt',
    combatRoleKey: 'allrounder',
    faction: 'Aurelle Grand Gala',
    nation: 'Liên Minh Aurelle',
    species: 'Đa Chủng Tộc',
    versionAdded: '1.2',
    cv: 'All-Star Cast',
    birthday: '05/12',
    avatarUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    bio: 'Bộ trang phục kỷ niệm đặc biệt quy tụ cả bốn thành viên trong đêm dạ tiệc thủy tinh rực rỡ pháo hoa.',
  },
  createDefaultLonnyMandayProfile(),
];

export const INITIAL_WEAPONS: WeaponProfile[] = [
  {
    id: 'wp-genevieve-carousel',
    name: 'Quyền Trượng Vòng Ngựa Sao',
    rarity: 5,
    weaponType: 'Trượng Pha Lê',
    combatRoleKey: 'supporter',
    elementKey: 'quantum',
    signatureCharacter: 'Genevieve',
    versionAdded: '1.0',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '608' },
      { label: 'Hiệu Quả Nạp', value: '55.1%' },
      { label: 'ST Bạo Kích Đội', value: '+24%' },
    ],
    passiveName: 'Khúc Nhạc Pha Lê',
    passiveDescription:
      'Khi người trang bị thi triển Tuyệt Kỹ, toàn đội nhận 18% Sát Thương Nguyên Tố và hồi thêm 8 Năng Lượng mỗi 6 giây.',
    description:
      'Vũ khí trấn phái chế tác từ pha lê đại lộ Aurelle, ngân vang ánh sao mỗi khi vòng ngựa quay chuyển.',
    releaseDate: '2026-10-15',
  },
  {
    id: 'wp-cyndi-crimson-mirror',
    name: 'Lưỡi Gương Đỏ Thẫm',
    rarity: 5,
    weaponType: 'Kiếm Đơn',
    combatRoleKey: 'attacker',
    elementKey: 'fire',
    signatureCharacter: 'Cyndi',
    versionAdded: '1.0',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '674' },
      { label: 'Tỉ Lệ Bạo Kích', value: '33.1%' },
      { label: 'ST Bạo Kích', value: '+36%' },
    ],
    passiveName: 'Phản Chiếu Đoạn Ảnh',
    passiveDescription:
      'Đòn đánh thường hoặc trọng kích trúng địch tích lũy 1 tầng Gương Đỏ (tối đa 3 tầng), mỗi tầng tăng 14% Sát Thương Bạo Kích và bỏ qua 8% phòng thủ.',
    description:
      'Thanh đoản kiếm rèn từ thủy tinh hồng ngọc của Nhà Hát Gương Đỏ, sắc bén như mảnh gương vỡ dưới ánh đèn.',
    releaseDate: '2026-10-15',
  },
  {
    id: 'wp-milan-golden-harp',
    name: 'Đàn Pha Lê Hoàng Kim',
    rarity: 5,
    weaponType: 'Trượng Pha Lê',
    combatRoleKey: 'attacker',
    elementKey: 'lightning',
    signatureCharacter: 'Milan',
    versionAdded: '1.1',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '641' },
      { label: 'ST Bạo Kích', value: '66.2%' },
      { label: 'ATK %', value: '+20%' },
    ],
    passiveName: 'Thanh Âm Cộng Hưởng',
    passiveDescription:
      'Tăng 24% Sát Thương Kỹ Năng Diện Rộng. Sau khi kích hoạt phản ứng Điện, tốc độ đánh toàn đội tăng 12% trong 10 giây.',
    description:
      'Nhạc khí hoàng kim khuếch đại sóng âm điện từ của đại hí viện Hoàng Gia, có thể nghe vang xa hàng dặm.',
    releaseDate: '2026-11-12',
  },
  {
    id: 'wp-ciel-cloud-aegis',
    name: 'Khinh Khiên Bóng Bay',
    rarity: 4,
    weaponType: 'Khiên',
    combatRoleKey: 'defender',
    elementKey: 'nature',
    signatureCharacter: 'Ciel',
    versionAdded: '1.1',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '510' },
      { label: 'HP %', value: '41.3%' },
      { label: 'Hiệu Quả Khiên', value: '+25%' },
    ],
    passiveName: 'Lá Chắn Tầng Mây',
    passiveDescription:
      'Khi đồng đội đang có khiên chịu sát thương, hồi phục lượng HP bằng 4% HP tối đa của Ciel và tăng 15% Kháng Hiệu Ứng.',
    description:
      'Chiếc khiên nhẹ như mây trắng đính phù hiệu Học Viện Bầu Trời, giúp người bảo hộ di chuyển linh hoạt giữa không trung.',
    releaseDate: '2026-11-18',
  },
  {
    id: 'wp-starlight-diary',
    name: 'Nhật Ký Ánh Sao',
    rarity: 4,
    weaponType: 'Trượng Pha Lê',
    combatRoleKey: 'supporter',
    elementKey: 'quantum',
    versionAdded: '1.0',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '510' },
      { label: 'Hiệu Quả Nạp', value: '45.9%' },
      { label: 'Tinh Thông', value: '+80' },
    ],
    passiveName: 'Ghi Chép Dạ Hội',
    passiveDescription:
      'Mỗi khi đổi nhân vật ra sân, nhận hiệu ứng Dư Âm tăng 16% Tấn Công cho nhân vật kế tiếp trong 8 giây.',
    description:
      'Cuốn sổ tay viền bạc lưu giữ những bản phối nhạc đầu tiên của Đoàn Vũ Hội Aurelle.',
    releaseDate: '2026-10-20',
  },
  {
    id: 'wp-silver-mirror-blade',
    name: 'Kiếm Gương Bạc',
    rarity: 4,
    weaponType: 'Kiếm Đơn',
    combatRoleKey: 'attacker',
    elementKey: 'fire',
    versionAdded: '1.2',
    imageUrl: '',
    stats: [
      { label: 'ATK Cơ Bản', value: '565' },
      { label: 'ATK %', value: '27.6%' },
      { label: 'Tỉ Lệ Bạo Kích', value: '+12%' },
    ],
    passiveName: 'Tia Sáng Sân Khấu',
    passiveDescription:
      'Đòn đánh bạo kích có 70% xác suất hồi 6 Năng Lượng cho bản thân, kích hoạt tối đa mỗi 8 giây.',
    description:
      'Vũ khí tiêu chuẩn được rèn cho các diễn viên chính của Nhà Hát Gương Đỏ trong mùa lễ hội 1.2.',
    releaseDate: '2026-12-01',
  },
];

export const INITIAL_SKINS: Skin[] = [
  {
    id: 'skin-genevieve-carousel',
    name: 'Vòng Ngựa Ánh Sao',
    character: 'Genevieve',
    theme: 'Lễ Hội Ánh Sao',
    tier: 5,
    acquisitionType: 'gacha',
    priceAmount: 999,
    priceCurrency: 'gacha_points',
    gachaPointCost: 999,
    bannerId: 'banner-heartful-limit',
    imageUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
    splashUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    tagline: 'Chủ đề Lễ Hội Ánh Sao · Skin Gacha 5★',
    description:
      'Trang phục 5 sao độc quyền của Genevieve với sắc tím oải hương ánh kim, bồng bềnh giữa vòng xoay ngựa gỗ pha lê và bong bóng xà phòng.',
    effectSummary: 'Kèm Avatar · Hiệu ứng kỹ năng Ánh Sao · Hoạt ảnh chờ riêng',
    versionAdded: 'Ver 2.4',
    releaseDate: '2026-12-01',
  },
  {
    id: 'skin-cyndi-mirror',
    name: 'Sân Khấu Gương Vỡ',
    character: 'Cyndi',
    theme: 'Đại Hí Viện',
    tier: 5,
    acquisitionType: 'gacha',
    priceAmount: 999,
    priceCurrency: 'gacha_points',
    gachaPointCost: 999,
    bannerId: 'banner-heartful-limit',
    imageUrl: '/assets/aistudio/cyndi_mirror_house_clean_1795399788423_0012d088.jpg',
    splashUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    tagline: 'Chủ đề Đại Hí Viện · Skin Gacha 5★',
    description:
      'Trang phục 5 sao sắc đỏ rượu vang kết hợp áo corset caro cổ điển và những mảnh gương phản chiếu ánh đèn sân khấu.',
    effectSummary: 'Kèm Avatar · Hiệu ứng vỡ gương đỏ · Thoại lồng tiếng mới',
    versionAdded: 'Ver 2.4',
    releaseDate: '2026-12-01',
  },
  {
    id: 'skin-milan-theater',
    name: 'Nhạc Kịch Hoàng Kim',
    character: 'Milan',
    theme: 'Đại Hí Viện',
    tier: 5,
    acquisitionType: 'special',
    priceAmount: 360,
    originalPrice: 450,
    discountEndLabel: '41 ngày 12 giờ',
    priceCurrency: 'stone_star',
    imageUrl: '/assets/aistudio/milan_exact_hair_theater_1795400812195_ebcd21af.jpg',
    splashUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    tagline: 'Chủ đề Đại Hí Viện · Bán Shop Đá Đặc Biệt',
    description:
      'Bộ cánh diva ánh vàng rực rỡ của Milan với loa pha lê phát sáng và bức màn nhung đỏ tráng lệ của đại hí viện.',
    effectSummary: 'Kèm Avatar · Hiệu ứng sóng âm hoàng kim',
    versionAdded: 'Ver 2.3',
    releaseDate: '2026-11-24',
  },
  {
    id: 'skin-ciel-castle',
    name: 'Lâu Đài Bóng Bay',
    character: 'Ciel',
    theme: 'Lâu Đài Trên Mây',
    tier: 4,
    acquisitionType: 'normal',
    priceAmount: 980,
    originalPrice: 1280,
    discountEndLabel: '41 ngày 12 giờ',
    priceCurrency: 'stone_normal',
    imageUrl: '/assets/aistudio/ciel_castle_balloons_exact_1795403148440_1065afad.jpg',
    tagline: 'Chủ đề Lâu Đài Trên Mây · Bán Shop Đá Thường',
    description:
      'Trang phục 4 sao thanh thoát sắc xanh bạc hà kẻ caro, điểm xuyết chong chóng gió và chùm bóng bay ngọc trai trên tầng mây.',
    effectSummary: 'Kèm Avatar · Hiệu ứng gió nhẹ bạc hà',
    versionAdded: 'Ver 2.3',
    releaseDate: '2026-11-18',
  },
  {
    id: 'skin-aurelle-gala',
    name: 'Dạ Tiệc Thủy Tinh',
    character: 'Tất Cả Idol',
    theme: 'Lễ Hội Ánh Sao',
    tier: 5,
    acquisitionType: 'gacha',
    priceAmount: 999,
    priceCurrency: 'gacha_points',
    gachaPointCost: 999,
    bannerId: 'banner-heartful-limit',
    imageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    tagline: 'Chủ đề Lễ Hội Ánh Sao · Ấn Bản Gacha',
    description:
      'Phiên bản kỷ niệm hội tụ cả 4 nhân vật trong đêm pháo hoa đại lộ pha lê, có thể quay bằng Vé Quay Skin hoặc đổi 999 Huy Hiệu.',
    effectSummary: 'Ấn Bản Kỷ Niệm · Khung Hồ Sơ Đặc Biệt · Nhạc nền Dạ Tiệc',
    versionAdded: 'Ver 2.4',
    releaseDate: '2026-12-05',
  },
  {
    id: 'skin-crystal-moonlit-reverie',
    name: 'Nguyệt Mộng Pha Lê (Moonlit Reverie)',
    character: 'Bertha',
    theme: 'Crystal',
    tier: 'crystal',
    acquisitionType: 'gacha',
    priceAmount: 1,
    priceCurrency: 'crystal_gem',
    specialTag: 'crystal',
    crystalGemCost: 1,
    imageUrl: '/assets/aistudio/image_85b8cff9.png',
    splashUrl: '/assets/aistudio/image_85b8cff9.png',
    tagline: 'Bậc Crystal Đầu Tiên · Bertha · Đổi bằng Đá Quý Crystal',
    description:
      'Trang phục bậc Crystal đầu tiên của Bertha với lụa tím trăng non, nến thơm và vầng cực quang pha lê ngũ sắc. Sở hữu trực tiếp qua Shop Đá Quý Crystal.',
    effectSummary: 'Bậc CRYSTAL Độc Quyền · Hiệu ứng Cực Quang Pha Lê · Hoạt ảnh Nghỉ Trăng',
    versionAdded: 'Ver 2.6',
    releaseDate: '2026-12-25',
  },
];

export const INITIAL_COMBOS: SkinCombo[] = [
  {
    id: 'combo-stage-sky-duo',
    title: 'Combo Đôi Sân Khấu & Bầu Trời',
    description:
      'Gói ưu đãi kết hợp Nhạc Kịch Hoàng Kim (Milan 5★) và Lâu Đài Bóng Bay (Ciel 4★) tiết kiệm 32% Ngọc Thường.',
    skinIds: ['skin-milan-theater', 'skin-ciel-castle'],
    priceCurrency: 'stone_normal',
    comboPrice: 1480,
    originalTotalPrice: 2180,
    badgeLabel: 'Tiết kiệm 32%',
    discountEndLabel: '14 ngày 08 giờ',
  },
];

export const INITIAL_BANNERS: GachaBanner[] = [
  {
    id: 'banner-heartful-limit',
    title: 'Ước Nguyện Ánh Sao · Banner Skin',
    subtitle:
      'Nổ Tím 4★ (+40/55/65 Huy Hiệu mỗi 8 lượt), Nổ Vàng 5★ (+105/125 mỗi 40 lượt) và tỉ lệ hiếm Nổ Skin trực tiếp!',
    period: '29 ngày 19 giờ',
    kind: 'limit',
    featuredSkinIds: [
      'skin-genevieve-carousel',
      'skin-cyndi-mirror',
      'skin-aurelle-gala',
    ],
    heroImageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    accentFrom: '#1E1B4B',
    accentTo: '#9A3412',
  },
];

export const INITIAL_NEWS_SLIDES: NewsSlide[] = [
  {
    id: 'news-1',
    kicker: 'Sự Kiện Gacha · Chủ Đề Lễ Hội Ánh Sao',
    title: 'Ước Nguyện Ánh Sao: Genevieve & Cyndi',
    subtitle:
      'Quay nhận Huy Hiệu Gacha (+5, +10, +50 điểm) kèm tỉ lệ hiếm nổ trực tiếp Skin 5★. Bấm vào nút Shop trên Banner để đổi trang phục.',
    dateLabel: '01/12 — 31/12/2026',
    imageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
    actionLabel: 'Vào Banner Gacha',
    targetTab: 'gacha',
    targetBannerId: 'banner-heartful-limit',
  },
  {
    id: 'news-2',
    kicker: 'Ưu Đãi Cửa Hàng · Ciel 4★',
    title: 'Lâu Đài Bóng Bay Giảm Giá Mùa Lễ',
    subtitle:
      'Mở bán trực tiếp tại Cửa Hàng Skin với giá ưu đãi 980 Đá Thường (giá gốc 1,280). Thời gian ưu đãi giới hạn 41 ngày.',
    dateLabel: 'Cửa Hàng Skin',
    imageUrl: '/assets/aistudio/ciel_castle_balloons_exact_1795403148440_1065afad.jpg',
    actionLabel: 'Đến Cửa Hàng',
    targetTab: 'shop',
    targetSkinId: 'skin-ciel-castle',
  },
  {
    id: 'news-3',
    kicker: 'Skin Đặc Biệt · Milan 5★',
    title: 'Nhạc Kịch Hoàng Kim',
    subtitle:
      'Chủ đề Đại Hí Viện · Mở bán ưu đãi với 360 Đá Đặc Biệt tại Cửa Hàng Skin.',
    dateLabel: 'Ưu Đãi -20%',
    imageUrl: '/assets/aistudio/milan_exact_hair_theater_1795400812195_ebcd21af.jpg',
    actionLabel: 'Xem Trong Shop',
    targetTab: 'shop',
    targetSkinId: 'skin-milan-theater',
  },
  {
    id: 'news-4',
    kicker: 'Tiêu Điểm Trang Phục · Genevieve 5★',
    title: 'Vòng Ngựa Ánh Sao',
    subtitle:
      'Thiết kế váy lụa tím pastel đính ngọc trai cùng hiệu ứng bong bóng pha lê. Săn ngay tại Banner Skin.',
    dateLabel: 'Mới Ra Mắt',
    imageUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
    actionLabel: 'Xem Chi Tiết',
    targetTab: 'skins',
    targetSkinId: 'skin-genevieve-carousel',
  },
];

export const GACHA_MILESTONES: GachaMilestone[] = [
  { rollsRequired: 10, label: '10', rewardCurrency: 'ticket_limit', rewardAmount: 2 },
  { rollsRequired: 25, label: '25', rewardCurrency: 'gacha_points', rewardAmount: 50 },
  { rollsRequired: 45, label: '45', rewardCurrency: 'ticket_limit', rewardAmount: 5 },
  { rollsRequired: 65, label: '65', rewardCurrency: 'stone_star', rewardAmount: 80 },
  { rollsRequired: 85, label: '85', rewardCurrency: 'gacha_points', rewardAmount: 100 },
];

export const SMALL_ITEM_META: Record<
  SmallItemKey,
  {
    name: string;
    shortDesc: string;
    iconUrl: string;
    useRewardCurrency: 'stone_normal' | 'stone_star' | 'ticket_limit';
    useRewardAmount: number;
    useLabel: string;
  }
> = {
  moon_resin: {
    name: 'Nhựa Ánh Trăng',
    shortDesc: 'Vật phẩm Thể Lực (+60 Thể Lực)',
    iconUrl: '/assets/icons/item_moon_resin.png',
    useRewardCurrency: 'stone_normal',
    useRewardAmount: 60,
    useLabel: 'Dùng → +60 Ngọc',
  },
  stamina_vial: {
    name: 'Bình Tinh Chất',
    shortDesc: 'Bình Thể Lực Nhỏ (+40 Thể Lực)',
    iconUrl: '/assets/icons/item_stamina_vial.png',
    useRewardCurrency: 'stone_normal',
    useRewardAmount: 40,
    useLabel: 'Dùng → +40 Ngọc',
  },
  time_hourglass: {
    name: 'Đồng Hồ Cát Thời Gian',
    shortDesc: 'Cát Thời Gian Đặc Biệt',
    iconUrl: '/assets/icons/item_time_hourglass.png',
    useRewardCurrency: 'ticket_limit',
    useRewardAmount: 1,
    useLabel: 'Dùng → +1 Vé Skin',
  },
};

export const REDEMPTION_BOX_ITEMS: RedemptionBoxItem[] = [
  {
    id: 'box-moon-resin',
    name: 'Nhựa Ánh Trăng',
    subtitle: 'Thể lực cô đặc · Dùng nhận +60 Ngọc',
    pointCost: 20,
    rewardKind: 'item',
    itemKey: 'moon_resin',
    useRewardLabel: '+60 Ngọc',
    rewardCurrency: 'stone_normal',
    rewardAmount: 60,
    limit: 5,
    iconUrl: '/assets/icons/item_moon_resin.png',
    tierColor: 'blue',
  },
  {
    id: 'box-stamina-vial',
    name: 'Bình Tinh Chất Thể Lực',
    subtitle: 'Hồi phục thể lực · Dùng nhận +40 Ngọc',
    pointCost: 15,
    rewardKind: 'item',
    itemKey: 'stamina_vial',
    useRewardLabel: '+40 Ngọc',
    rewardCurrency: 'stone_normal',
    rewardAmount: 40,
    limit: 5,
    iconUrl: '/assets/icons/item_stamina_vial.png',
    tierColor: 'purple',
  },
  {
    id: 'box-time-hourglass',
    name: 'Đồng Hồ Cát Thời Gian',
    subtitle: 'Báu vật nhỏ · Dùng nhận +1 Vé Skin',
    pointCost: 35,
    rewardKind: 'item',
    itemKey: 'time_hourglass',
    useRewardLabel: '+1 Vé Skin',
    rewardCurrency: 'ticket_limit',
    rewardAmount: 1,
    limit: 3,
    iconUrl: '/assets/icons/item_time_hourglass.png',
    tierColor: 'gold',
  },
  {
    id: 'box-limit-tickets',
    name: 'Hộp 5 Vé Quay Skin',
    subtitle: 'Quy đổi nhanh vé quay gacha skin',
    pointCost: 75,
    rewardKind: 'currency',
    rewardCurrency: 'ticket_limit',
    rewardAmount: 5,
    limit: 5,
    iconUrl: '/assets/icons/ticket_skin_gacha.png',
    tierColor: 'gold',
  },
  {
    id: 'box-limit-tickets-xl',
    name: 'Gói 10 Vé Quay Skin',
    subtitle: 'Quay ngay một lượt ×10 Banner Skin',
    pointCost: 140,
    rewardKind: 'currency',
    rewardCurrency: 'ticket_limit',
    rewardAmount: 10,
    limit: 3,
    iconUrl: '/assets/icons/ticket_skin_gacha.png',
    tierColor: 'gold',
  },
  {
    id: 'box-star-stones',
    name: 'Túi 120 Đá Đặc Biệt',
    subtitle: 'Dùng mua skin Đặc Biệt',
    pointCost: 110,
    rewardKind: 'currency',
    rewardCurrency: 'stone_star',
    rewardAmount: 120,
    limit: 3,
    iconUrl: '/assets/icons/stone_star.png',
    tierColor: 'gold',
  },
  {
    id: 'box-normal-stones',
    name: 'Rương 500 Đá Thường',
    subtitle: 'Dùng mua skin shop cửa hàng',
    pointCost: 90,
    rewardKind: 'currency',
    rewardCurrency: 'stone_normal',
    rewardAmount: 500,
    limit: 5,
    iconUrl: '/assets/icons/stone_normal.png',
    tierColor: 'purple',
  },
  {
    id: 'box-weapon-chest-select',
    name: 'Rương Vũ Khí Tự Chọn',
    subtitle: 'Chọn 1 Odoramenta tùy ý · Tặng kèm 120 Đá Thường',
    pointCost: 220,
    rewardKind: 'currency',
    rewardCurrency: 'stone_normal',
    rewardAmount: 120,
    limit: 2,
    iconUrl: '/assets/icons/chest_weapon.png',
    tierColor: 'gold',
  },
  {
    id: 'box-character-chest-select',
    name: 'Rương Char Tự Chọn',
    subtitle: 'Chọn 1 nhân vật yêu thích · Tặng kèm 2 Vé Skin',
    pointCost: 260,
    rewardKind: 'currency',
    rewardCurrency: 'ticket_limit',
    rewardAmount: 2,
    limit: 2,
    iconUrl: '/assets/icons/chest_character.png',
    tierColor: 'blue',
  },
  {
    id: 'box-resource-chest-select',
    name: 'Rương Tài Nguyên Tự Chọn',
    subtitle: 'Gói tài nguyên cường hóa · Nhận ngay 180 Đá Đặc Biệt',
    pointCost: 180,
    rewardKind: 'currency',
    rewardCurrency: 'stone_star',
    rewardAmount: 180,
    limit: 3,
    iconUrl: '/assets/icons/chest_resource.png',
    tierColor: 'purple',
  },
];

export const EXCHANGE_RECIPES: ExchangeRecipe[] = [
  {
    id: 'stone_normal_to_ticket_normal',
    title: 'Đá Thường → Vé Roll Thường',
    fromCurrency: 'stone_normal',
    fromAmount: 100,
    toCurrency: 'ticket_normal',
    toAmount: 1,
    fromLabel: 'Đá Thường',
    toLabel: 'Vé Roll Thường',
  },
  {
    id: 'stone_normal_to_ticket_limit',
    title: 'Ngọc → Vé Quay Skin',
    fromCurrency: 'stone_normal',
    fromAmount: 100,
    toCurrency: 'ticket_limit',
    toAmount: 1,
    fromLabel: 'Ngọc',
    toLabel: 'Vé Quay Skin',
  },
  {
    id: 'stone_star_to_ticket_limit',
    title: 'Đá Đặc Biệt → Vé Quay Skin',
    fromCurrency: 'stone_star',
    fromAmount: 20,
    toCurrency: 'ticket_limit',
    toAmount: 1,
    fromLabel: 'Đá Đặc Biệt',
    toLabel: 'Vé Quay Skin',
  },
  {
    id: 'stone_normal_to_stone_star',
    title: 'Ngọc → Đá Đặc Biệt',
    fromCurrency: 'stone_normal',
    fromAmount: 100,
    toCurrency: 'stone_star',
    toAmount: 15,
    fromLabel: 'Ngọc',
    toLabel: 'Đá Đặc Biệt',
  },
  {
    id: 'points_to_ticket_limit',
    title: 'Huy Hiệu Gacha → Vé Quay Skin',
    fromCurrency: 'gacha_points',
    fromAmount: 15,
    toCurrency: 'ticket_limit',
    toAmount: 1,
    fromLabel: 'Huy Hiệu',
    toLabel: 'Vé Quay Skin',
  },
  {
    id: 'points_to_ticket_normal',
    title: 'Huy Hiệu Gacha → Vé Roll Thường',
    fromCurrency: 'gacha_points',
    fromAmount: 10,
    toCurrency: 'ticket_normal',
    toAmount: 1,
    fromLabel: 'Huy Hiệu',
    toLabel: 'Vé Roll Thường',
  },
];
