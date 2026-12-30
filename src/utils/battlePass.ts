import {
  BattlePassAuraStyle,
  BattlePassEffectPack,
  BattlePassInventory,
  BattlePassLevelSlot,
  BattlePassMission,
  BattlePassRewardItem,
  BattlePassRewardKind,
  BattlePassSeason,
  BattlePassSeasonProgress,
  BattlePassUserState,
  Skin,
  Wallet,
} from '../types';

export const BATTLE_PASS_MAX_LEVEL = 80;
export const BATTLE_PASS_DEFAULT_PRICE = 800;
export const BATTLE_PASS_DEFAULT_PLUS_PRICE = 1200;
export const BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS = 10;
export const BATTLE_PASS_DEFAULT_EXP_PER_LEVEL = 100;
export const BATTLE_PASS_LEVEL_BUY_COST = 120;

export const BP_ICON_URLS: Record<BattlePassRewardKind, string> = {
  stone_normal: '/assets/icons/stone_normal.png',
  stone_star: '/assets/icons/stone_star.png',
  ticket_skin: '/assets/icons/ticket_skin_gacha.png',
  ticket_standard: '/assets/icons/orb_ticket_standard.png',
  ticket_limit: '/assets/icons/orb_ticket_limit.png',
  coin_gold: '/assets/icons/coin_gold.png',
  coin_silver: '/assets/icons/coin_silver.png',
  moon_resin: '/assets/icons/item_moon_resin.png',
  stamina_vial: '/assets/icons/item_stamina_vial.png',
  time_hourglass: '/assets/icons/item_time_hourglass.png',
  crystal_shards: '/assets/aistudio/image_c1f9a3a0.png',
  upgrade_core: '/assets/icons/gacha_badge.png',
  skin: '/assets/icons/ticket_skin_gacha.png',
  effect_pack: '/assets/icons/item_effect_pack.png',
  odoramenta_chest: '/assets/icons/chest_weapon.png',
  weapon_chest_4: '/assets/icons/chest_weapon.png',
  weapon_chest_5: '/assets/icons/chest_weapon.png',
  character_chest: '/assets/icons/chest_character.png',
  resource_chest: '/assets/icons/chest_resource.png',
};

export const BP_REWARD_META: Record<
  BattlePassRewardKind,
  { label: string; shortLabel: string; rarityColor: 'gold' | 'purple' | 'blue' | 'slate'; description: string }
> = {
  stone_normal: {
    label: 'Đá Thường',
    shortLabel: 'Đá Thường',
    rarityColor: 'purple',
    description: 'Hoàn trả chi phí mở khóa Hộp Tiếp Tế và dùng tại Cửa Hàng Skin.',
  },
  stone_star: {
    label: 'Ngọc Đặc Biệt',
    shortLabel: 'Ngọc',
    rarityColor: 'gold',
    description: 'Ngọc hiếm phân bố ở mục trả phí để mua skin đặc biệt hoặc đổi vé.',
  },
  ticket_skin: {
    label: 'Vé Quay Banner Skin',
    shortLabel: 'Vé Skin',
    rarityColor: 'gold',
    description: 'Cộng trực tiếp vào ví vé quay Vòng Quay Gacha Skin.',
  },
  ticket_standard: {
    label: 'Vé Banner Thường',
    shortLabel: 'Vé Thường',
    rarityColor: 'blue',
    description: 'Cầu gacha banner thường — lưu trong Kho Hộp Tiếp Tế.',
  },
  ticket_limit: {
    label: 'Vé Banner Limit',
    shortLabel: 'Vé Limit',
    rarityColor: 'gold',
    description: 'Cầu gacha banner giới hạn — lưu trong Kho Hộp Tiếp Tế.',
  },
  coin_gold: {
    label: 'Đồng Vàng',
    shortLabel: 'Vàng',
    rarityColor: 'gold',
    description: 'Tiền tệ hoàng kim nâng cấp trang bị và vật phẩm trong game.',
  },
  coin_silver: {
    label: 'Đồng Bạc',
    shortLabel: 'Bạc',
    rarityColor: 'slate',
    description: 'Tiền tệ la bàn lưu trữ trong Kho Hộp Tiếp Tế.',
  },
  moon_resin: {
    label: 'Nhựa Ánh Trăng',
    shortLabel: 'Nhựa',
    rarityColor: 'blue',
    description: 'Vật phẩm hồi phục thể lực (+60 Thể Lực) lưu trong kho.',
  },
  stamina_vial: {
    label: 'Bình Tinh Chất',
    shortLabel: 'Tinh Chất',
    rarityColor: 'purple',
    description: 'Bình thể lực nhỏ (+40 Thể Lực) lưu trong kho.',
  },
  time_hourglass: {
    label: 'Đồng Hồ Cát',
    shortLabel: 'Đồng Hồ',
    rarityColor: 'gold',
    description: 'Bảo vật cát thời gian quý hiếm.',
  },
  crystal_shards: {
    label: 'Crystal Shards',
    shortLabel: 'Shards',
    rarityColor: 'purple',
    description: 'Mảnh tinh thể dùng đổi vật phẩm tại Banner Crystal.',
  },
  upgrade_core: {
    label: 'Lõi Nâng Cấp',
    shortLabel: 'Lõi NC',
    rarityColor: 'blue',
    description: 'Nguyên liệu cường hóa nhân vật & Odoramenta.',
  },
  skin: {
    label: 'Trang Phục Hộp Tiếp Tế',
    shortLabel: 'Skin Pass',
    rarityColor: 'gold',
    description: 'Mở khóa vĩnh viễn trang phục chủ đề của mùa Hộp Tiếp Tế.',
  },
  effect_pack: {
    label: 'Gói Hiệu Ứng Skin',
    shortLabel: 'Hiệu Ứng',
    rarityColor: 'purple',
    description: 'Gói hào quang & dấu ấn đặc biệt để áp dụng lên skin sở hữu.',
  },
  odoramenta_chest: {
    label: 'Rương Odoramenta Tự Chọn',
    shortLabel: 'Rương VK',
    rarityColor: 'gold',
    description: 'Mở trong Kho Hộp Tiếp Tế để tự chọn 1 Odoramenta bất kỳ.',
  },
  weapon_chest_4: {
    label: 'Rương Vũ Khí 4★ (Chọn 1/4)',
    shortLabel: 'Rương VK 4★',
    rarityColor: 'purple',
    description: 'Chọn 1 trong 4 vũ khí 4★ được cấu hình bởi Admin.',
  },
  weapon_chest_5: {
    label: 'Rương Vũ Khí 5★ (Chọn 1/4)',
    shortLabel: 'Rương VK 5★',
    rarityColor: 'gold',
    description: 'Chọn 1 trong 4 vũ khí 5★ được cấu hình bởi Admin.',
  },
  character_chest: {
    label: 'Rương Char Tự Chọn',
    shortLabel: 'Rương Char',
    rarityColor: 'blue',
    description: 'Mở trong Kho để chọn 1 nhân vật yêu thích.',
  },
  resource_chest: {
    label: 'Rương Tài Nguyên Tự Chọn',
    shortLabel: 'Rương TN',
    rarityColor: 'gold',
    description: 'Tự chọn gói Đá Thường, Ngọc, Vé Skin, Vé Limit, Nhựa hoặc Crystal Shards.',
  },
};

export const BP_AURA_PRESETS: Record<
  BattlePassAuraStyle,
  { label: string; ringClass: string; badgeClass: string; glowCss: string; defaultHex: string }
> = {
  celestial: {
    label: 'Tinh Tú Hoàng Kim',
    ringClass: 'ring-amber-300/80 shadow-[0_0_28px_rgba(251,191,36,0.45)]',
    badgeClass: 'bg-amber-500/15 border-amber-300/70 text-amber-200',
    glowCss: 'radial-gradient(circle at 50% 40%, rgba(251,191,36,0.34), rgba(56,189,248,0.14) 46%, transparent 74%)',
    defaultHex: '#F59E0B',
  },
  crimson: {
    label: 'Hồng Ngọc Chiến Ca',
    ringClass: 'ring-rose-400/80 shadow-[0_0_28px_rgba(244,63,94,0.45)]',
    badgeClass: 'bg-rose-500/15 border-rose-300/70 text-rose-200',
    glowCss: 'radial-gradient(circle at 50% 40%, rgba(244,63,94,0.36), rgba(251,191,36,0.12) 48%, transparent 74%)',
    defaultHex: '#F43F5E',
  },
  aurora: {
    label: 'Cực Quang Pha Lê',
    ringClass: 'ring-sky-300/80 shadow-[0_0_28px_rgba(56,189,248,0.45)]',
    badgeClass: 'bg-sky-500/15 border-sky-300/70 text-sky-200',
    glowCss: 'radial-gradient(circle at 50% 40%, rgba(56,189,248,0.34), rgba(168,85,247,0.18) 50%, transparent 75%)',
    defaultHex: '#38BDF8',
  },
  emerald: {
    label: 'Ngọc Lục Bích',
    ringClass: 'ring-emerald-300/80 shadow-[0_0_28px_rgba(52,211,153,0.45)]',
    badgeClass: 'bg-emerald-500/15 border-emerald-300/70 text-emerald-200',
    glowCss: 'radial-gradient(circle at 50% 40%, rgba(52,211,153,0.32), rgba(16,185,129,0.12) 48%, transparent 74%)',
    defaultHex: '#10B981',
  },
  amethyst: {
    label: 'Tử Tinh Huyền Ảo',
    ringClass: 'ring-violet-300/80 shadow-[0_0_28px_rgba(167,139,250,0.45)]',
    badgeClass: 'bg-violet-500/15 border-violet-300/70 text-violet-200',
    glowCss: 'radial-gradient(circle at 50% 40%, rgba(167,139,250,0.38), rgba(236,72,153,0.14) 50%, transparent 75%)',
    defaultHex: '#8B5CF6',
  },
};

export const DEFAULT_BP_MISSIONS: BattlePassMission[] = [
  {
    id: 'bp-m-daily-checkin',
    title: 'Điểm danh tiếp tế hằng ngày',
    description: 'Nhận nhanh điểm kinh nghiệm Hộp Tiếp Tế mỗi ngày.',
    expReward: 150,
    cadence: 'daily',
  },
  {
    id: 'bp-m-daily-resin',
    title: 'Tiêu hao 120 Thể Lực',
    description: 'Hoàn thành phụ bản nguyên liệu hoặc chiến dịch bất kỳ.',
    expReward: 200,
    cadence: 'daily',
  },
  {
    id: 'bp-m-weekly-gacha',
    title: 'Chiêu mộ 10 lượt Gacha',
    description: 'Thử vận may tại Vòng Quay Gacha hoặc Banner Crystal.',
    expReward: 600,
    cadence: 'weekly',
  },
  {
    id: 'bp-m-weekly-atlas',
    title: 'Đọc 1 chương Biên Niên / Hồ Sơ',
    description: 'Khám phá cốt truyện hoặc đội hình nhân vật tại Aurelle Atelier.',
    expReward: 450,
    cadence: 'weekly',
  },
  {
    id: 'bp-m-season-unlock',
    title: 'Hoàn tất tiếp tế giữa mùa',
    description: 'Đạt các mốc tiếp tế quan trọng xuyên suốt 2 phiên bản.',
    expReward: 1200,
    cadence: 'season',
  },
  {
    id: 'bp-m-season-milestone',
    title: 'Tổng kết Hộp Tiếp Tế',
    description: 'Bứt phá cấp độ để chạm mốc 80 phần thưởng tối đa.',
    expReward: 1800,
    cadence: 'season',
  },
];

export function createEmptyBattlePassInventory(): BattlePassInventory {
  return {
    standardTickets: 0,
    limitedTickets: 0,
    goldCoins: 0,
    silverCoins: 0,
    moonResin: 0,
    staminaVial: 0,
    timeHourglass: 0,
    upgradeCores: 0,
    odoramentaChests: 0,
    weaponChests4: 0,
    weaponChests5: 0,
    characterChests: 0,
    resourceChests: 0,
    ownedOdoramentaIds: [],
    ownedCharacterIds: [],
    effectPacks: [],
    appliedEffectsBySkinId: {},
  };
}

export function createDefaultBattlePassUserState(): BattlePassUserState {
  return {
    progressBySeason: {},
    inventory: createEmptyBattlePassInventory(),
  };
}

export function getOrCreateSeasonProgress(
  state: BattlePassUserState,
  seasonId: string
): BattlePassSeasonProgress {
  const existing = state.progressBySeason[seasonId];
  if (existing) return existing;
  return {
    seasonId,
    unlocked: false,
    level: 1,
    exp: 0,
    claimedFreeLevels: [],
    claimedPaidLevels: [],
    completedMissionIds: [],
  };
}

/**
 * Generates an exact 80-level reward track matching the user's specification:
 * - Free track: 4 Vé Banner Thường, Vé quay skin, Nhựa, Đồng Bạc, Đồng Vàng, vật phẩm game.
 * - Paid track (1.600 Đá Thường):
 *   - 1 Skin (Lv 1)
 *   - 2 Rương Odoramenta tự chọn (Lv 30, Lv 70)
 *   - 1 Gói hiệu ứng skin (Lv 50)
 *   - 800 Đá Thường hoàn trả trải rác (8 × 100 tại Lv 8, 16, 24, 32, 48, 56, 64, 72)
 *   - 6 Vé Banner Limit (Lv 10, 22, 38, 46, 62, 78)
 *   - 480 Ngọc trả phí trải rác (8 × 60 tại Lv 5, 14, 26, 36, 44, 54, 66, 76)
 */
export function buildDefaultBattlePassLevels(
  featuredSkinId: string,
  effectPack: BattlePassEffectPack,
  odoramentaChestTitle = 'Rương Odoramenta Tự Chọn'
): BattlePassLevelSlot[] {
  const FREE_STANDARD_TICKET_LEVELS = new Set([15, 35, 55, 75]); // 4 exact
  const FREE_SKIN_TICKET_LEVELS: Record<number, number> = { 20: 1, 40: 1, 60: 1, 80: 2 };

  const PAID_REFUND_STONE_LEVELS = new Set([8, 16, 24, 32, 48, 56, 64, 72]); // 8 × 60 = 480 exact
  const PAID_LIMIT_TICKET_LEVELS = new Set([10, 22, 38, 46, 62, 78]); // 6 × 1 = 6 exact
  const PAID_GEM_LEVELS = new Set([5, 14, 26, 36, 44, 54, 66, 76]); // 8 × 45 = 360 exact
  const PAID_SKIN_TICKET_LEVELS = new Set([20, 40, 60, 80]);

  const levels: BattlePassLevelSlot[] = [];

  for (let lv = 1; lv <= BATTLE_PASS_MAX_LEVEL; lv += 1) {
    // FREE REWARD
    let free: BattlePassRewardItem;
    if (FREE_STANDARD_TICKET_LEVELS.has(lv)) {
      free = { kind: 'ticket_standard', amount: 1, label: 'Vé Banner Thường' };
    } else if (FREE_SKIN_TICKET_LEVELS[lv]) {
      free = {
        kind: 'ticket_skin',
        amount: FREE_SKIN_TICKET_LEVELS[lv],
        label: 'Vé Quay Banner Skin',
      };
    } else if (lv % 10 === 0) {
      free = { kind: 'moon_resin', amount: 1, label: 'Nhựa Ánh Trăng' };
    } else if (lv % 7 === 0) {
      free = { kind: 'stamina_vial', amount: 1, label: 'Bình Tinh Chất' };
    } else if (lv % 5 === 0) {
      free = { kind: 'coin_gold', amount: 1500, label: 'Đồng Vàng' };
    } else if (lv % 3 === 0) {
      free = { kind: 'upgrade_core', amount: 2 + Math.floor(lv / 25), label: 'Lõi Nâng Cấp' };
    } else if (lv % 2 === 0) {
      free = { kind: 'coin_silver', amount: 400 + lv * 10, label: 'Đồng Bạc' };
    } else {
      free = { kind: 'coin_silver', amount: 300 + lv * 5, label: 'Đồng Bạc' };
    }

    // PAID REWARD
    let paid: BattlePassRewardItem;
    let isHighlight = false;
    if (lv === 1) {
      paid = {
        kind: 'resource_chest',
        amount: 1,
        label: 'Rương Tài Nguyên Tự Chọn',
      };
      isHighlight = true;
    } else if (lv === 30) {
      paid = {
        kind: 'weapon_chest_4',
        amount: 1,
        label: 'Rương Vũ Khí 4★ (1/4)',
      };
      isHighlight = true;
    } else if (lv === 40) {
      paid = {
        kind: 'effect_pack',
        amount: 1,
        refId: effectPack.id,
        label: effectPack.name,
      };
      isHighlight = true;
    } else if (lv === 50) {
      paid = {
        kind: 'skin',
        amount: 1,
        refId: featuredSkinId,
        label: 'Skin Battle Pass 5★',
      };
      isHighlight = true;
    } else if (lv === 60) {
      paid = {
        kind: 'character_chest',
        amount: 1,
        label: 'Rương Char Tự Chọn',
      };
      isHighlight = true;
    } else if (lv === 70) {
      paid = {
        kind: 'weapon_chest_5',
        amount: 1,
        label: 'Rương Vũ Khí 5★ (1/4)',
      };
      isHighlight = true;
    } else if (lv === 80) {
      paid = {
        kind: 'resource_chest',
        amount: 1,
        label: 'Rương Tài Nguyên Tự Chọn',
      };
      isHighlight = true;
    } else if (PAID_REFUND_STONE_LEVELS.has(lv)) {
      paid = {
        kind: 'stone_normal',
        amount: 60,
        label: 'Hoàn Trả Đá Thường',
      };
      isHighlight = true;
    } else if (PAID_LIMIT_TICKET_LEVELS.has(lv)) {
      paid = {
        kind: 'ticket_limit',
        amount: 1,
        label: 'Vé Banner Limit',
      };
      isHighlight = true;
    } else if (PAID_GEM_LEVELS.has(lv)) {
      paid = {
        kind: 'stone_star',
        amount: 45,
        label: 'Ngọc Đặc Biệt',
      };
    } else if (PAID_SKIN_TICKET_LEVELS.has(lv)) {
      paid = {
        kind: 'ticket_skin',
        amount: lv === 80 ? 3 : 2,
        label: 'Vé Quay Banner Skin',
      };
      isHighlight = lv === 80;
    } else if (lv % 9 === 0) {
      paid = { kind: 'moon_resin', amount: 2, label: 'Nhựa Ánh Trăng' };
    } else if (lv % 6 === 0) {
      paid = { kind: 'crystal_shards', amount: 25, label: 'Crystal Shards' };
    } else if (lv % 4 === 0) {
      paid = { kind: 'coin_gold', amount: 3000 + lv * 30, label: 'Đồng Vàng' };
    } else if (lv % 3 === 0) {
      paid = { kind: 'time_hourglass', amount: 1, label: 'Đồng Hồ Cát' };
    } else if (lv % 2 === 0) {
      paid = { kind: 'upgrade_core', amount: 5, label: 'Lõi Nâng Cấp' };
    } else {
      paid = { kind: 'coin_gold', amount: 2200, label: 'Đồng Vàng' };
    }

    levels.push({ level: lv, free, paid, isHighlight });
  }

  return levels;
}

export function createDefaultBattlePassSeason(
  featuredSkinId = '',
  seasonNumber = 1,
  versionRange = '1.0 – 1.1'
): BattlePassSeason {
  const effectPack: BattlePassEffectPack = {
    id: `bp-fx-season-${seasonNumber}`,
    name:
      seasonNumber === 1
        ? 'Hào Quang Tinh Tú · Tiếp Tế S1'
        : `Hào Quang Tiếp Tế · Mùa ${seasonNumber}`,
    description:
      seasonNumber === 1
        ? 'Gói hiệu ứng ánh sao hoàng kim & dải cực quang dùng để áp dụng lên skin sở hữu.'
        : 'Gói hiệu ứng độc quyền của mùa Hộp Tiếp Tế mới, áp dụng tự do lên skin sở hữu.',
    auraStyle: seasonNumber % 2 === 1 ? 'celestial' : 'aurora',
    accentHex: seasonNumber % 2 === 1 ? '#F59E0B' : '#38BDF8',
  };

  const title =
    seasonNumber === 1
      ? 'Hộp Tiếp Tế · Tinh Tú Khởi Hành'
      : `Hộp Tiếp Tế · Mùa ${seasonNumber}`;

  return {
    id: `bp-season-${seasonNumber}`,
    title,
    subtitle: `Kéo dài 2 phiên bản (${versionRange}) · 80 cấp tiếp tế đầy ắp tài nguyên, skin và hiệu ứng`,
    versionRange,
    seasonNumber,
    durationNote: `Phiên bản ${versionRange}`,
    unlockPriceNormalStones: BATTLE_PASS_DEFAULT_PRICE,
    plusPriceNormalStones: BATTLE_PASS_DEFAULT_PLUS_PRICE,
    plusBonusLevels: BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS,
    expPerLevel: BATTLE_PASS_DEFAULT_EXP_PER_LEVEL,
    featuredSkinId,
    accentFrom: '#18181B',
    accentTo: '#3F3F46',
    effectPack,
    odoramentaChestTitle: 'Rương Vũ Khí Tự Chọn',
    levels: buildDefaultBattlePassLevels(featuredSkinId, effectPack, 'Rương Vũ Khí Tự Chọn'),
    missions: DEFAULT_BP_MISSIONS.map((m) => ({ ...m })),
    isActive: seasonNumber === 1,
    updatedAt: 1,
  };
}

export function computeNextVersionRange(seasons: BattlePassSeason[]): {
  seasonNumber: number;
  versionRange: string;
} {
  const maxSeason = seasons.reduce((acc, s) => Math.max(acc, s.seasonNumber || 0), 0);
  const nextSeason = maxSeason + 1;
  const startMinor = (nextSeason - 1) * 2;
  const majorStart = 1 + Math.floor(startMinor / 10);
  const minorStart = startMinor % 10;
  const endMinor = startMinor + 1;
  const majorEnd = 1 + Math.floor(endMinor / 10);
  const minorEnd = endMinor % 10;
  return {
    seasonNumber: nextSeason,
    versionRange: `${majorStart}.${minorStart} – ${majorEnd}.${minorEnd}`,
  };
}

export interface BattlePassRewardTotals {
  totalLevels: number;
  refundNormalStones: number;
  paidGems: number;
  freeStandardTickets: number;
  paidLimitTickets: number;
  freeSkinTickets: number;
  paidSkinTickets: number;
  skinCount: number;
  effectPackCount: number;
  odoramentaChestCount: number;
  goldCoins: number;
  silverCoins: number;
  moonResin: number;
  staminaVial: number;
  crystalShards: number;
}

export function computeBattlePassTotals(season: BattlePassSeason): BattlePassRewardTotals {
  const totals: BattlePassRewardTotals = {
    totalLevels: season.levels.length,
    refundNormalStones: 0,
    paidGems: 0,
    freeStandardTickets: 0,
    paidLimitTickets: 0,
    freeSkinTickets: 0,
    paidSkinTickets: 0,
    skinCount: 0,
    effectPackCount: 0,
    odoramentaChestCount: 0,
    goldCoins: 0,
    silverCoins: 0,
    moonResin: 0,
    staminaVial: 0,
    crystalShards: 0,
  };

  for (const slot of season.levels) {
    const f = slot.free;
    const p = slot.paid;

    if (f.kind === 'ticket_standard') totals.freeStandardTickets += f.amount;
    if (f.kind === 'ticket_skin') totals.freeSkinTickets += f.amount;
    if (f.kind === 'coin_gold') totals.goldCoins += f.amount;
    if (f.kind === 'coin_silver') totals.silverCoins += f.amount;
    if (f.kind === 'moon_resin') totals.moonResin += f.amount;
    if (f.kind === 'stamina_vial') totals.staminaVial += f.amount;
    if (f.kind === 'crystal_shards') totals.crystalShards += f.amount;

    if (p.kind === 'stone_normal') totals.refundNormalStones += p.amount;
    if (p.kind === 'stone_star') totals.paidGems += p.amount;
    if (p.kind === 'ticket_limit') totals.paidLimitTickets += p.amount;
    if (p.kind === 'ticket_skin') totals.paidSkinTickets += p.amount;
    if (p.kind === 'skin') totals.skinCount += p.amount;
    if (p.kind === 'effect_pack') totals.effectPackCount += p.amount;
    if (p.kind === 'odoramenta_chest' || p.kind === 'weapon_chest_4' || p.kind === 'weapon_chest_5') {
      totals.odoramentaChestCount += p.amount;
    }
    if (p.kind === 'coin_gold') totals.goldCoins += p.amount;
    if (p.kind === 'coin_silver') totals.silverCoins += p.amount;
    if (p.kind === 'moon_resin') totals.moonResin += p.amount;
    if (p.kind === 'stamina_vial') totals.staminaVial += p.amount;
    if (p.kind === 'crystal_shards') totals.crystalShards += p.amount;
  }

  return totals;
}

export function applyRewardToResources(params: {
  reward: BattlePassRewardItem;
  season: BattlePassSeason;
  wallet: Wallet;
  ownedSkinIds: string[];
  inventory: BattlePassInventory;
}): {
  wallet: Wallet;
  ownedSkinIds: string[];
  inventory: BattlePassInventory;
} {
  const wallet = { ...params.wallet };
  const ownedSkinIds = [...params.ownedSkinIds];
  const inventory: BattlePassInventory = {
    ...params.inventory,
    ownedOdoramentaIds: [...params.inventory.ownedOdoramentaIds],
    ownedCharacterIds: [...(params.inventory.ownedCharacterIds || [])],
    effectPacks: [...params.inventory.effectPacks],
    appliedEffectsBySkinId: { ...params.inventory.appliedEffectsBySkinId },
  };
  const { reward, season } = params;
  const amt = Math.max(0, Math.floor(reward.amount || 0));

  switch (reward.kind) {
    case 'stone_normal':
      wallet.stoneNormal = Math.max(0, wallet.stoneNormal + amt);
      break;
    case 'stone_star':
      wallet.stoneStar = Math.max(0, wallet.stoneStar + amt);
      break;
    case 'ticket_skin':
      wallet.ticketLimit = Math.max(0, wallet.ticketLimit + amt);
      break;
    case 'crystal_shards':
      wallet.crystalShards = Math.max(0, (wallet.crystalShards ?? 0) + amt);
      break;
    case 'ticket_standard':
      inventory.standardTickets += amt;
      break;
    case 'ticket_limit':
      inventory.limitedTickets += amt;
      break;
    case 'coin_gold':
      inventory.goldCoins += amt;
      break;
    case 'coin_silver':
      inventory.silverCoins += amt;
      break;
    case 'moon_resin':
      inventory.moonResin += amt;
      break;
    case 'stamina_vial':
      inventory.staminaVial += amt;
      break;
    case 'time_hourglass':
      inventory.timeHourglass += amt;
      break;
    case 'upgrade_core':
      inventory.upgradeCores += amt;
      break;
    case 'odoramenta_chest':
      inventory.odoramentaChests += amt;
      break;
    case 'weapon_chest_4':
      inventory.weaponChests4 = (inventory.weaponChests4 || 0) + amt;
      break;
    case 'weapon_chest_5':
      inventory.weaponChests5 = (inventory.weaponChests5 || 0) + amt;
      break;
    case 'character_chest':
      inventory.characterChests = (inventory.characterChests || 0) + amt;
      break;
    case 'resource_chest':
      inventory.resourceChests = (inventory.resourceChests || 0) + amt;
      break;
    case 'skin': {
      const targetId = reward.refId || season.featuredSkinId;
      if (targetId && !ownedSkinIds.includes(targetId)) {
        ownedSkinIds.push(targetId);
      }
      break;
    }
    case 'effect_pack': {
      const exists = inventory.effectPacks.some((fx) => fx.id === season.effectPack.id);
      if (!exists) {
        inventory.effectPacks.push({ ...season.effectPack });
      }
      break;
    }
  }

  return { wallet, ownedSkinIds, inventory };
}

export function addBattlePassExp(
  progress: BattlePassSeasonProgress,
  amount: number,
  expPerLevel = BATTLE_PASS_DEFAULT_EXP_PER_LEVEL
): BattlePassSeasonProgress {
  const step = Math.max(1, Math.floor(expPerLevel));
  if (progress.level >= BATTLE_PASS_MAX_LEVEL) {
    return { ...progress, level: BATTLE_PASS_MAX_LEVEL, exp: 0 };
  }
  let level = progress.level;
  let exp = progress.exp + Math.max(0, Math.floor(amount));
  while (level < BATTLE_PASS_MAX_LEVEL && exp >= step) {
    exp -= step;
    level += 1;
  }
  if (level >= BATTLE_PASS_MAX_LEVEL) {
    level = BATTLE_PASS_MAX_LEVEL;
    exp = 0;
  }
  return { ...progress, level, exp };
}

export function unlockBattlePassSeason(params: {
  season: BattlePassSeason;
  wallet: Wallet;
  state: BattlePassUserState;
  tier?: 'standard' | 'plus';
}): { ok: boolean; error?: string; wallet: Wallet; state: BattlePassUserState } {
  const tier = params.tier || 'standard';
  const price =
    tier === 'plus'
      ? Math.max(
          0,
          Math.floor(params.season.plusPriceNormalStones ?? BATTLE_PASS_DEFAULT_PLUS_PRICE)
        )
      : Math.max(0, Math.floor(params.season.unlockPriceNormalStones));
  const current = getOrCreateSeasonProgress(params.state, params.season.id);
  if (current.unlocked) {
    return { ok: false, error: 'Hộp Tiếp Tế mùa này đã được mở khóa.', wallet: params.wallet, state: params.state };
  }
  if (params.wallet.stoneStar < price) {
    return {
      ok: false,
      error: `Không đủ Ngọc Đặc Biệt (cần ${price.toLocaleString('vi-VN')}).`,
      wallet: params.wallet,
      state: params.state,
    };
  }
  const bonusLevels =
    tier === 'plus'
      ? Math.max(0, Math.floor(params.season.plusBonusLevels ?? BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS))
      : 0;
  const nextLevel = Math.min(BATTLE_PASS_MAX_LEVEL, current.level + bonusLevels);
  const nextProgress: BattlePassSeasonProgress = {
    ...current,
    unlocked: true,
    level: nextLevel,
    exp: nextLevel >= BATTLE_PASS_MAX_LEVEL ? 0 : current.exp,
  };
  const nextInventory: BattlePassInventory = {
    ...params.state.inventory,
    resourceChests:
      tier === 'plus'
        ? (params.state.inventory.resourceChests || 0) + 1
        : params.state.inventory.resourceChests || 0,
  };
  const instantStoneBonus = tier === 'plus' ? 200 : 0;
  return {
    ok: true,
    wallet: {
      ...params.wallet,
      stoneStar: params.wallet.stoneStar - price,
      stoneNormal: params.wallet.stoneNormal + instantStoneBonus,
    },
    state: {
      progressBySeason: {
        ...params.state.progressBySeason,
        [params.season.id]: nextProgress,
      },
      inventory: nextInventory,
    },
  };
}

export function buyBattlePassLevels(params: {
  season: BattlePassSeason;
  levelsToBuy: number;
  wallet: Wallet;
  state: BattlePassUserState;
}): { ok: boolean; error?: string; wallet: Wallet; state: BattlePassUserState } {
  const current = getOrCreateSeasonProgress(params.state, params.season.id);
  const maxBuyable = Math.max(0, BATTLE_PASS_MAX_LEVEL - current.level);
  const count = Math.min(maxBuyable, Math.max(1, Math.floor(params.levelsToBuy)));
  if (count <= 0) {
    return { ok: false, error: 'Bạn đã đạt cấp tối đa 80.', wallet: params.wallet, state: params.state };
  }
  const totalCost = count * BATTLE_PASS_LEVEL_BUY_COST;
  if (params.wallet.stoneNormal < totalCost) {
    return {
      ok: false,
      error: `Không đủ Đá Thường để mua ${count} cấp (cần ${totalCost.toLocaleString('vi-VN')}).`,
      wallet: params.wallet,
      state: params.state,
    };
  }
  const nextLevel = Math.min(BATTLE_PASS_MAX_LEVEL, current.level + count);
  return {
    ok: true,
    wallet: {
      ...params.wallet,
      stoneNormal: params.wallet.stoneNormal - totalCost,
    },
    state: {
      ...params.state,
      progressBySeason: {
        ...params.state.progressBySeason,
        [params.season.id]: {
          ...current,
          level: nextLevel,
          exp: nextLevel >= BATTLE_PASS_MAX_LEVEL ? 0 : current.exp,
        },
      },
    },
  };
}

export function claimBattlePassSlot(params: {
  season: BattlePassSeason;
  level: number;
  track: 'free' | 'paid';
  wallet: Wallet;
  ownedSkinIds: string[];
  state: BattlePassUserState;
}): {
  ok: boolean;
  error?: string;
  reward?: BattlePassRewardItem;
  wallet: Wallet;
  ownedSkinIds: string[];
  state: BattlePassUserState;
} {
  const current = getOrCreateSeasonProgress(params.state, params.season.id);
  const slot = params.season.levels.find((s) => s.level === params.level);
  if (!slot) {
    return {
      ok: false,
      error: 'Không tìm thấy mốc cấp độ.',
      wallet: params.wallet,
      ownedSkinIds: params.ownedSkinIds,
      state: params.state,
    };
  }
  if (current.level < params.level) {
    return {
      ok: false,
      error: `Cần đạt cấp ${params.level} để nhận phần thưởng này.`,
      wallet: params.wallet,
      ownedSkinIds: params.ownedSkinIds,
      state: params.state,
    };
  }
  if (params.track === 'paid' && !current.unlocked) {
    return {
      ok: false,
      error: 'Hãy mở khóa Hộp Tiếp Tế Cao Cấp để nhận thưởng trả phí.',
      wallet: params.wallet,
      ownedSkinIds: params.ownedSkinIds,
      state: params.state,
    };
  }
  const claimedList =
    params.track === 'free' ? current.claimedFreeLevels : current.claimedPaidLevels;
  if (claimedList.includes(params.level)) {
    return {
      ok: false,
      error: 'Bạn đã nhận phần thưởng này rồi.',
      wallet: params.wallet,
      ownedSkinIds: params.ownedSkinIds,
      state: params.state,
    };
  }

  const reward = params.track === 'free' ? slot.free : slot.paid;
  const applied = applyRewardToResources({
    reward,
    season: params.season,
    wallet: params.wallet,
    ownedSkinIds: params.ownedSkinIds,
    inventory: params.state.inventory,
  });

  const nextProgress: BattlePassSeasonProgress = {
    ...current,
    claimedFreeLevels:
      params.track === 'free'
        ? [...current.claimedFreeLevels, params.level].sort((a, b) => a - b)
        : current.claimedFreeLevels,
    claimedPaidLevels:
      params.track === 'paid'
        ? [...current.claimedPaidLevels, params.level].sort((a, b) => a - b)
        : current.claimedPaidLevels,
  };

  return {
    ok: true,
    reward,
    wallet: applied.wallet,
    ownedSkinIds: applied.ownedSkinIds,
    state: {
      progressBySeason: {
        ...params.state.progressBySeason,
        [params.season.id]: nextProgress,
      },
      inventory: applied.inventory,
    },
  };
}

export function claimAllBattlePassRewards(params: {
  season: BattlePassSeason;
  wallet: Wallet;
  ownedSkinIds: string[];
  state: BattlePassUserState;
}): {
  claimedCount: number;
  wallet: Wallet;
  ownedSkinIds: string[];
  state: BattlePassUserState;
} {
  let wallet = params.wallet;
  let ownedSkinIds = params.ownedSkinIds;
  let state = params.state;
  let claimedCount = 0;

  const progress = getOrCreateSeasonProgress(state, params.season.id);
  for (const slot of params.season.levels) {
    if (slot.level > progress.level) continue;
    if (!progress.claimedFreeLevels.includes(slot.level)) {
      const r = claimBattlePassSlot({
        season: params.season,
        level: slot.level,
        track: 'free',
        wallet,
        ownedSkinIds,
        state,
      });
      if (r.ok) {
        wallet = r.wallet;
        ownedSkinIds = r.ownedSkinIds;
        state = r.state;
        claimedCount += 1;
      }
    }
    if (progress.unlocked && !progress.claimedPaidLevels.includes(slot.level)) {
      const r = claimBattlePassSlot({
        season: params.season,
        level: slot.level,
        track: 'paid',
        wallet,
        ownedSkinIds,
        state,
      });
      if (r.ok) {
        wallet = r.wallet;
        ownedSkinIds = r.ownedSkinIds;
        state = r.state;
        claimedCount += 1;
      }
    }
  }

  return { claimedCount, wallet, ownedSkinIds, state };
}

export function countClaimableBattlePassRewards(
  season: BattlePassSeason,
  state: BattlePassUserState
): number {
  const progress = getOrCreateSeasonProgress(state, season.id);
  let count = 0;
  for (const slot of season.levels) {
    if (slot.level > progress.level) continue;
    if (!progress.claimedFreeLevels.includes(slot.level)) count += 1;
    if (progress.unlocked && !progress.claimedPaidLevels.includes(slot.level)) count += 1;
  }
  return count;
}

export function completeBattlePassMission(params: {
  season: BattlePassSeason;
  missionId: string;
  state: BattlePassUserState;
}): { ok: boolean; error?: string; state: BattlePassUserState; expEarned: number } {
  const current = getOrCreateSeasonProgress(params.state, params.season.id);
  const mission = params.season.missions.find((m) => m.id === params.missionId);
  if (!mission) {
    return { ok: false, error: 'Không tìm thấy nhiệm vụ.', state: params.state, expEarned: 0 };
  }
  if (current.completedMissionIds.includes(mission.id)) {
    return { ok: false, error: 'Nhiệm vụ này đã hoàn thành.', state: params.state, expEarned: 0 };
  }
  const leveled = addBattlePassExp(current, mission.expReward, params.season.expPerLevel);
  return {
    ok: true,
    expEarned: mission.expReward,
    state: {
      ...params.state,
      progressBySeason: {
        ...params.state.progressBySeason,
        [params.season.id]: {
          ...leveled,
          completedMissionIds: [...current.completedMissionIds, mission.id],
        },
      },
    },
  };
}

export function openOdoramentaChest(params: {
  state: BattlePassUserState;
  weaponId: string;
}): { ok: boolean; error?: string; state: BattlePassUserState } {
  if (params.state.inventory.odoramentaChests <= 0) {
    return { ok: false, error: 'Bạn không còn Rương Odoramenta nào.', state: params.state };
  }
  const nextOwned = params.state.inventory.ownedOdoramentaIds.includes(params.weaponId)
    ? params.state.inventory.ownedOdoramentaIds
    : [...params.state.inventory.ownedOdoramentaIds, params.weaponId];
  return {
    ok: true,
    state: {
      ...params.state,
      inventory: {
        ...params.state.inventory,
        odoramentaChests: params.state.inventory.odoramentaChests - 1,
        ownedOdoramentaIds: nextOwned,
      },
    },
  };
}

export function openWeaponChest(params: {
  state: BattlePassUserState;
  rarity: 4 | 5;
  weaponId: string;
}): { ok: boolean; error?: string; state: BattlePassUserState } {
  const key = params.rarity === 4 ? 'weaponChests4' : 'weaponChests5';
  const count = params.state.inventory[key] || 0;
  if (count <= 0) {
    return {
      ok: false,
      error: `Bạn không còn Rương Vũ Khí ${params.rarity}★ nào.`,
      state: params.state,
    };
  }
  const nextOwned = params.state.inventory.ownedOdoramentaIds.includes(params.weaponId)
    ? params.state.inventory.ownedOdoramentaIds
    : [...params.state.inventory.ownedOdoramentaIds, params.weaponId];
  return {
    ok: true,
    state: {
      ...params.state,
      inventory: {
        ...params.state.inventory,
        [key]: count - 1,
        ownedOdoramentaIds: nextOwned,
      },
    },
  };
}

export function openCharacterChest(params: {
  state: BattlePassUserState;
  charName: string;
}): { ok: boolean; error?: string; state: BattlePassUserState } {
  const count = params.state.inventory.characterChests || 0;
  if (count <= 0) {
    return { ok: false, error: 'Bạn không còn Rương Char Tự Chọn nào.', state: params.state };
  }
  const currentChars = params.state.inventory.ownedCharacterIds || [];
  const nextChars = currentChars.includes(params.charName)
    ? currentChars
    : [...currentChars, params.charName];
  return {
    ok: true,
    state: {
      ...params.state,
      inventory: {
        ...params.state.inventory,
        characterChests: count - 1,
        ownedCharacterIds: nextChars,
      },
    },
  };
}

export type ResourceChestChoiceId =
  | 'stone_normal_120'
  | 'stone_star_80'
  | 'ticket_skin_2'
  | 'ticket_limit_2'
  | 'moon_resin_3'
  | 'crystal_shards_45';

export const RESOURCE_CHEST_CHOICES: {
  id: ResourceChestChoiceId;
  label: string;
  amountLabel: string;
  iconUrl: string;
}[] = [
  { id: 'stone_normal_120', label: 'Đá Thường', amountLabel: '+120', iconUrl: '/assets/icons/stone_normal.png' },
  { id: 'stone_star_80', label: 'Ngọc Đặc Biệt', amountLabel: '+80', iconUrl: '/assets/icons/stone_star.png' },
  { id: 'ticket_skin_2', label: 'Vé Quay Banner Skin', amountLabel: '+2', iconUrl: '/assets/icons/ticket_skin_gacha.png' },
  { id: 'ticket_limit_2', label: 'Vé Banner Limit (Kho)', amountLabel: '+2', iconUrl: '/assets/icons/orb_ticket_limit.png' },
  { id: 'moon_resin_3', label: 'Nhựa Ánh Trăng', amountLabel: '+3', iconUrl: '/assets/icons/item_moon_resin.png' },
  { id: 'crystal_shards_45', label: 'Crystal Shards', amountLabel: '+45', iconUrl: '/assets/aistudio/image_c1f9a3a0.png' },
];

export function openResourceChest(params: {
  state: BattlePassUserState;
  wallet: Wallet;
  choice: ResourceChestChoiceId;
}): { ok: boolean; error?: string; state: BattlePassUserState; wallet: Wallet } {
  const count = params.state.inventory.resourceChests || 0;
  if (count <= 0) {
    return {
      ok: false,
      error: 'Bạn không còn Rương Tài Nguyên Tự Chọn nào.',
      state: params.state,
      wallet: params.wallet,
    };
  }
  const wallet = { ...params.wallet };
  const inventory: BattlePassInventory = {
    ...params.state.inventory,
    resourceChests: count - 1,
  };
  switch (params.choice) {
    case 'stone_normal_120':
      wallet.stoneNormal += 120;
      break;
    case 'stone_star_80':
      wallet.stoneStar += 80;
      break;
    case 'ticket_skin_2':
      wallet.ticketLimit += 2;
      break;
    case 'ticket_limit_2':
      inventory.limitedTickets = (inventory.limitedTickets || 0) + 2;
      break;
    case 'moon_resin_3':
      inventory.moonResin = (inventory.moonResin || 0) + 3;
      break;
    case 'crystal_shards_45':
      wallet.crystalShards = (wallet.crystalShards ?? 0) + 45;
      break;
  }
  return {
    ok: true,
    wallet,
    state: {
      ...params.state,
      inventory,
    },
  };
}

export function applyEffectPackToSkin(params: {
  state: BattlePassUserState;
  effectPackId: string;
  skinId: string;
}): { ok: boolean; error?: string; state: BattlePassUserState } {
  const ownsEffect = params.state.inventory.effectPacks.some(
    (fx) => fx.id === params.effectPackId
  );
  if (!ownsEffect) {
    return { ok: false, error: 'Bạn chưa sở hữu gói hiệu ứng này.', state: params.state };
  }
  return {
    ok: true,
    state: {
      ...params.state,
      inventory: {
        ...params.state.inventory,
        appliedEffectsBySkinId: {
          ...params.state.inventory.appliedEffectsBySkinId,
          [params.skinId]: params.effectPackId,
        },
      },
    },
  };
}

export function removeEffectFromSkin(
  state: BattlePassUserState,
  skinId: string
): BattlePassUserState {
  const nextMap = { ...state.inventory.appliedEffectsBySkinId };
  delete nextMap[skinId];
  return {
    ...state,
    inventory: {
      ...state.inventory,
      appliedEffectsBySkinId: nextMap,
    },
  };
}

export function resolveFeaturedBattlePassSkin(
  season: BattlePassSeason,
  skins: Skin[]
): Skin | undefined {
  if (season.featuredSkinId) {
    const exact = skins.find((s) => s.id === season.featuredSkinId);
    if (exact) return exact;
  }
  return skins.find((s) => s.tier === 5) || skins[0];
}

export function resolveRewardIconUrl(
  reward: BattlePassRewardItem,
  season: BattlePassSeason,
  skins: Skin[]
): string {
  if (reward.iconUrl) return reward.iconUrl;
  if (reward.kind === 'skin') {
    const sk = skins.find((s) => s.id === (reward.refId || season.featuredSkinId));
    if (sk?.imageUrl) return sk.imageUrl;
  }
  if (reward.kind === 'effect_pack' && season.effectPack.previewImageUrl) {
    return season.effectPack.previewImageUrl;
  }
  return BP_ICON_URLS[reward.kind] || '/assets/icons/stone_normal.png';
}

export function sanitizeBattlePassSeasons(
  raw: unknown,
  fallbackSkins: Skin[] = []
): BattlePassSeason[] {
  const defaultSkinId =
    fallbackSkins.find((s) => s.tier === 5)?.id || fallbackSkins[0]?.id || '';
  if (!Array.isArray(raw) || raw.length === 0) {
    return [createDefaultBattlePassSeason(defaultSkinId, 1, '1.0 – 1.1')];
  }
  const cleaned = raw
    .filter((s): s is BattlePassSeason => Boolean(s && typeof s === 'object' && typeof (s as BattlePassSeason).id === 'string'))
    .map((s, idx) => {
      const seasonNumber = Math.max(1, Math.floor(Number(s.seasonNumber) || idx + 1));
      const versionRange =
        typeof s.versionRange === 'string' && s.versionRange.trim()
          ? s.versionRange.trim()
          : `${1 + Math.floor(((seasonNumber - 1) * 2) / 10)}.${((seasonNumber - 1) * 2) % 10} – ${1 + Math.floor(((seasonNumber - 1) * 2 + 1) / 10)}.${((seasonNumber - 1) * 2 + 1) % 10}`;
      const fx: BattlePassEffectPack = {
        id: s.effectPack?.id || `bp-fx-season-${seasonNumber}`,
        name: s.effectPack?.name || `Hào Quang Tiếp Tế · Mùa ${seasonNumber}`,
        description: s.effectPack?.description || 'Gói hiệu ứng ánh sáng áp dụng lên skin sở hữu.',
        auraStyle: (
          s.effectPack?.auraStyle && s.effectPack.auraStyle in BP_AURA_PRESETS
            ? s.effectPack.auraStyle
            : 'celestial'
        ) as BattlePassAuraStyle,
        accentHex: s.effectPack?.accentHex || '#F59E0B',
        previewImageUrl: s.effectPack?.previewImageUrl,
      };
      const featuredSkinId =
        typeof s.featuredSkinId === 'string' && s.featuredSkinId.trim()
          ? s.featuredSkinId.trim()
          : defaultSkinId;
      const lv1IsLegacySkin =
        Array.isArray(s.levels) &&
        s.levels.length === BATTLE_PASS_MAX_LEVEL &&
        s.levels[0]?.paid?.kind === 'skin' &&
        !s.levels.some((slot) => slot.paid.kind === 'weapon_chest_4' || slot.paid.kind === 'weapon_chest_5');
      let levels =
        Array.isArray(s.levels) && s.levels.length === BATTLE_PASS_MAX_LEVEL && !lv1IsLegacySkin
          ? s.levels
          : buildDefaultBattlePassLevels(featuredSkinId, fx, s.odoramentaChestTitle || 'Rương Vũ Khí Tự Chọn');
      const refundSum = levels.reduce(
        (acc, slot) => acc + (slot.paid.kind === 'stone_normal' ? slot.paid.amount : 0),
        0
      );
      const gemSum = levels.reduce(
        (acc, slot) => acc + (slot.paid.kind === 'stone_star' ? slot.paid.amount : 0),
        0
      );
      if (refundSum === 800 && gemSum === 480) {
        levels = levels.map((slot) => {
          if (slot.paid.kind === 'stone_normal' && slot.paid.amount === 100) {
            return { ...slot, paid: { ...slot.paid, amount: 60 } };
          }
          if (slot.paid.kind === 'stone_star' && slot.paid.amount === 60) {
            return { ...slot, paid: { ...slot.paid, amount: 45 } };
          }
          return slot;
        });
      }
      const missions =
        Array.isArray(s.missions) && s.missions.length > 0
          ? s.missions
          : DEFAULT_BP_MISSIONS.map((m) => ({ ...m }));
      const rawPrice =
        typeof s.unlockPriceNormalStones === 'number' && s.unlockPriceNormalStones >= 0
          ? Math.floor(s.unlockPriceNormalStones)
          : BATTLE_PASS_DEFAULT_PRICE;
      const rawPlusPrice =
        typeof s.plusPriceNormalStones === 'number' && s.plusPriceNormalStones >= 0
          ? Math.floor(s.plusPriceNormalStones)
          : BATTLE_PASS_DEFAULT_PLUS_PRICE;
      return {
        ...s,
        seasonNumber,
        versionRange,
        durationNote: s.durationNote || `Phiên bản ${versionRange}`,
        unlockPriceNormalStones:
          rawPrice === 1600 ? BATTLE_PASS_DEFAULT_PRICE : rawPrice,
        plusPriceNormalStones:
          rawPlusPrice === 2400 ? BATTLE_PASS_DEFAULT_PLUS_PRICE : rawPlusPrice,
        plusBonusLevels:
          typeof s.plusBonusLevels === 'number' && s.plusBonusLevels >= 0
            ? Math.floor(s.plusBonusLevels)
            : BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS,
        expPerLevel:
          typeof s.expPerLevel === 'number' && s.expPerLevel > 0
            ? Math.floor(s.expPerLevel)
            : BATTLE_PASS_DEFAULT_EXP_PER_LEVEL,
        featuredSkinId,
        effectPack: fx,
        odoramentaChestTitle: s.odoramentaChestTitle || 'Rương Vũ Khí Tự Chọn',
        levels,
        missions,
      };
    });

  return cleaned.length > 0
    ? cleaned
    : [createDefaultBattlePassSeason(defaultSkinId, 1, '1.0 – 1.1')];
}

export function sanitizeBattlePassState(raw: unknown): BattlePassUserState {
  const defaults = createDefaultBattlePassUserState();
  if (!raw || typeof raw !== 'object') return defaults;
  const parsed = raw as Partial<BattlePassUserState>;
  const invRaw = parsed.inventory;
  const inventory: BattlePassInventory = {
    standardTickets: Math.max(0, Math.floor(Number(invRaw?.standardTickets) || 0)),
    limitedTickets: Math.max(0, Math.floor(Number(invRaw?.limitedTickets) || 0)),
    goldCoins: Math.max(0, Math.floor(Number(invRaw?.goldCoins) || 0)),
    silverCoins: Math.max(0, Math.floor(Number(invRaw?.silverCoins) || 0)),
    moonResin: Math.max(0, Math.floor(Number(invRaw?.moonResin) || 0)),
    staminaVial: Math.max(0, Math.floor(Number(invRaw?.staminaVial) || 0)),
    timeHourglass: Math.max(0, Math.floor(Number(invRaw?.timeHourglass) || 0)),
    upgradeCores: Math.max(0, Math.floor(Number(invRaw?.upgradeCores) || 0)),
    odoramentaChests: Math.max(0, Math.floor(Number(invRaw?.odoramentaChests) || 0)),
    weaponChests4: Math.max(0, Math.floor(Number(invRaw?.weaponChests4) || 0)),
    weaponChests5: Math.max(0, Math.floor(Number(invRaw?.weaponChests5) || 0)),
    characterChests: Math.max(0, Math.floor(Number(invRaw?.characterChests) || 0)),
    resourceChests: Math.max(0, Math.floor(Number(invRaw?.resourceChests) || 0)),
    ownedOdoramentaIds: Array.isArray(invRaw?.ownedOdoramentaIds)
      ? invRaw.ownedOdoramentaIds.filter((x): x is string => typeof x === 'string')
      : [],
    ownedCharacterIds: Array.isArray(invRaw?.ownedCharacterIds)
      ? invRaw.ownedCharacterIds.filter((x): x is string => typeof x === 'string')
      : [],
    effectPacks: Array.isArray(invRaw?.effectPacks)
      ? invRaw.effectPacks.filter(
          (fx): fx is BattlePassEffectPack =>
            Boolean(fx && typeof fx === 'object' && typeof fx.id === 'string')
        )
      : [],
    appliedEffectsBySkinId:
      invRaw?.appliedEffectsBySkinId && typeof invRaw.appliedEffectsBySkinId === 'object'
        ? Object.fromEntries(
            Object.entries(invRaw.appliedEffectsBySkinId).filter(
              (entry): entry is [string, string] =>
                typeof entry[0] === 'string' && typeof entry[1] === 'string'
            )
          )
        : {},
  };

  const progressBySeason: Record<string, BattlePassSeasonProgress> = {};
  if (parsed.progressBySeason && typeof parsed.progressBySeason === 'object') {
    for (const [sid, p] of Object.entries(parsed.progressBySeason)) {
      if (!p || typeof p !== 'object') continue;
      progressBySeason[sid] = {
        seasonId: sid,
        unlocked: Boolean(p.unlocked),
        level: Math.min(BATTLE_PASS_MAX_LEVEL, Math.max(1, Math.floor(Number(p.level) || 1))),
        exp: Math.max(0, Math.floor(Number(p.exp) || 0)),
        claimedFreeLevels: Array.isArray(p.claimedFreeLevels)
          ? p.claimedFreeLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= BATTLE_PASS_MAX_LEVEL)
          : [],
        claimedPaidLevels: Array.isArray(p.claimedPaidLevels)
          ? p.claimedPaidLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= BATTLE_PASS_MAX_LEVEL)
          : [],
        completedMissionIds: Array.isArray(p.completedMissionIds)
          ? p.completedMissionIds.filter((x): x is string => typeof x === 'string')
          : [],
      };
    }
  }

  return { progressBySeason, inventory };
}
