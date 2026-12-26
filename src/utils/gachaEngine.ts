import {
  CRYSTAL_BASE_GEM_RATE,
  CRYSTAL_CHEST_CHARACTER_NAMES,
  CRYSTAL_FIVE_STAR_CHARACTERS,
  CRYSTAL_GEM_ICON,
  CRYSTAL_HARD_PITY,
  CRYSTAL_MULTI_STONE_TOTAL,
  CRYSTAL_SHARD_DUPLICATE_AMOUNT,
  CRYSTAL_SHARD_TO_GEM_COST,
  CRYSTAL_SHARDS_ICON,
  CRYSTAL_SINGLE_STONE_COST,
  CRYSTAL_SOFT_PITY_GEM_RATE,
  CRYSTAL_SOFT_PITY_START,
  CRYSTAL_STONE_PURPLE_ICON,
  CRYSTAL_UPGRADE_MATERIALS,
  EXCHANGE_RECIPES,
  SMALL_ITEM_META,
} from '../data/seedData';
import {
  BannerKind,
  CrystalMaterialKey,
  CurrencyKind,
  ExchangeRecipeId,
  GachaMilestone,
  GachaPullItem,
  GachaRollSummary,
  RedemptionBoxItem,
  Skin,
  SkinCombo,
  SmallItemKey,
  Wallet,
} from '../types';
import { resolveCrystalChestCharacters } from './elementKitTheme';
import { isCrystalSkin } from './skinTier';

export interface GachaState {
  wallet: Wallet;
  pity4: number;
  pity5: number;
  totalRolls: number;
  ownedSkinIds: string[];
  claimedMilestones: number[];
  boxPurchaseCounts: Record<string, number>;
  crystalPity?: number;
  crystalTotalRolls?: number;
  crystalChestCount?: number;
  crystalChestPicks?: Record<string, number>;
  crystalPoolSkinIds?: string[];
  crystalChestCharacters?: string[];
  crystalMaterials?: Record<string, number>;
}

const BADGE_ICON = '/assets/icons/gacha_badge.png';
const STONE_NORMAL_ICON = '/assets/icons/stone_normal.png';
const STONE_STAR_ICON = '/assets/icons/stone_star.png';

export function getTicketBalance(wallet: Wallet, bannerKind: BannerKind): number {
  return bannerKind === 'limit' ? wallet.ticketLimit : wallet.ticketNormal;
}

export function deductTickets(
  wallet: Wallet,
  bannerKind: BannerKind,
  count: number
): Wallet {
  if (bannerKind === 'limit') {
    return { ...wallet, ticketLimit: Math.max(0, wallet.ticketLimit - count) };
  }
  return { ...wallet, ticketNormal: Math.max(0, wallet.ticketNormal - count) };
}

export function getCurrencyBalance(wallet: Wallet, kind: CurrencyKind): number {
  switch (kind) {
    case 'stone_normal':
      return wallet.stoneNormal;
    case 'stone_star':
      return wallet.stoneStar;
    case 'ticket_normal':
      return wallet.ticketNormal;
    case 'ticket_limit':
      return wallet.ticketLimit;
    case 'gacha_points':
      return wallet.gachaPoints;
    case 'stone_purple':
      return Math.max(0, wallet.stonePurple ?? 0);
    case 'crystal_gem':
      return Math.max(0, wallet.crystalGem ?? 0);
    case 'crystal_shards':
      return Math.max(0, wallet.crystalShards ?? 0);
  }
}

export function updateCurrencyBalance(
  wallet: Wallet,
  kind: CurrencyKind,
  delta: number
): Wallet {
  const next = { ...wallet };
  switch (kind) {
    case 'stone_normal':
      next.stoneNormal = Math.max(0, next.stoneNormal + delta);
      break;
    case 'stone_star':
      next.stoneStar = Math.max(0, next.stoneStar + delta);
      break;
    case 'ticket_normal':
      next.ticketNormal = Math.max(0, next.ticketNormal + delta);
      break;
    case 'ticket_limit':
      next.ticketLimit = Math.max(0, next.ticketLimit + delta);
      break;
    case 'gacha_points':
      next.gachaPoints = Math.max(0, next.gachaPoints + delta);
      break;
    case 'stone_purple':
      next.stonePurple = Math.max(0, (next.stonePurple ?? 0) + delta);
      break;
    case 'crystal_gem':
      next.crystalGem = Math.max(0, (next.crystalGem ?? 0) + delta);
      break;
    case 'crystal_shards':
      next.crystalShards = Math.max(0, (next.crystalShards ?? 0) + delta);
      break;
  }
  return next;
}

const FOUR_STAR_BADGE_TIERS = [40, 55, 65] as const;
const FIVE_STAR_BADGE_TIERS = [105, 125] as const;

/**
 * Runs 1 or 10 gacha rolls with rebalanced pity & skin drop rates:
 * - 3★ Thường (Băng Lam): +3 or +5 Huy Hiệu
 * - 4★ Nổ Tím: Guaranteed every 8 rolls (pity4 >= 7), drops 40 / 55 / 65 Huy Hiệu
 * - 5★ Nổ Vàng: Guaranteed every 40 rolls (pity5 >= 39), drops 105 / 125 Huy Hiệu
 * - Nổ Skin: Independent lower probability (0.6%) with distinct spotlight & conversion rewards
 */
export function executeGachaRoll(
  state: GachaState,
  count: 1 | 10,
  bannerKind: BannerKind,
  featuredSkins: Skin[],
  allSkins: Skin[],
  rng: () => number = Math.random
):
  | { nextState: GachaState; summary: GachaRollSummary }
  | { error: 'INSUFFICIENT_TICKETS'; needed: number; available: number } {
  const available = getTicketBalance(state.wallet, bannerKind);
  if (available < count) {
    return {
      error: 'INSUFFICIENT_TICKETS',
      needed: count,
      available,
    };
  }

  let wallet = deductTickets(state.wallet, bannerKind, count);
  let pity4 = Math.max(0, state.pity4 || 0);
  let pity5 = Math.max(0, state.pity5 || 0);
  let totalRolls = state.totalRolls;
  const ownedSet = new Set(state.ownedSkinIds);
  const pulls: GachaPullItem[] = [];
  const newSkinsUnlocked: Skin[] = [];
  let totalPointsEarned = 0;
  let highestRarity: 3 | 4 | 5 = 3;
  let hasSkinDrop = false;

  const featuredGacha = featuredSkins.filter((s) => s.acquisitionType === 'gacha');
  const allGachaSkins = allSkins.filter((s) => s.acquisitionType === 'gacha');
  const skinPool = featuredGacha.length > 0 ? featuredGacha : allGachaSkins;

  for (let i = 0; i < count; i++) {
    totalRolls += 1;
    const roll = rng();
    const forceFiveStar = pity5 >= 39;
    const forceFourStar = pity4 >= 7;

    let outcome: 'skin' | 'gold' | 'purple' | 'blue' = 'blue';

    if (forceFiveStar) {
      outcome = 'gold';
    } else if (forceFourStar) {
      // On 8-roll purple guarantee, can still naturally hit 5★ gold
      outcome = roll < 0.022 ? 'gold' : 'purple';
    } else if (roll < 0.006 && skinPool.length > 0) {
      // Lower direct Nổ Skin jackpot rate (0.6%)
      outcome = 'skin';
    } else if (roll < 0.006 + 0.022) {
      // Base 2.2% Nổ Vàng 5★ Huy Hiệu
      outcome = 'gold';
    } else if (roll < 0.006 + 0.022 + 0.115) {
      // Base 11.5% Nổ Tím 4★ Huy Hiệu
      outcome = 'purple';
    } else {
      outcome = 'blue';
    }

    if (outcome === 'skin') {
      hasSkinDrop = true;
      pity4 = 0;
      // Preserve pity5 progress (+1) so rare Nổ Skin doesn't wipe 40-roll Huy Hiệu guarantee
      pity5 += 1;

      const fiveSkins = skinPool.filter((s) => s.tier === 5 && !isCrystalSkin(s));
      const fourSkins = skinPool.filter((s) => s.tier === 4);
      const pickFour = fourSkins.length > 0 && (fiveSkins.length === 0 || rng() < 0.4);
      const activePool = pickFour ? fourSkins : fiveSkins.length > 0 ? fiveSkins : skinPool;
      const chosenSkin = activePool[Math.floor(rng() * activePool.length)];

      const alreadyOwned = ownedSet.has(chosenSkin.id);
      if (!alreadyOwned) {
        ownedSet.add(chosenSkin.id);
        newSkinsUnlocked.push(chosenSkin);
      }

      const rarity: 4 | 5 = chosenSkin.tier === 4 ? 4 : 5;
      if (rarity > highestRarity) highestRarity = rarity;

      const pts =
        rarity === 5
          ? alreadyOwned
            ? 150
            : 50
          : alreadyOwned
            ? 65
            : 25;
      totalPointsEarned += pts;

      pulls.push({
        id: `pull-${totalRolls}-${i}`,
        rarity,
        label: chosenSkin.name,
        sublabel: alreadyOwned
          ? `${chosenSkin.character} · Trùng Skin ${rarity}★ (+${pts} Huy Hiệu)`
          : `${chosenSkin.character} · Nổ Skin ${rarity}★ Hiếm! (+${pts} Huy Hiệu)`,
        pointsEarned: pts,
        skinUnlocked: chosenSkin,
        isDuplicateSkin: alreadyOwned,
        isSkinDrop: true,
        iconUrl: chosenSkin.imageUrl,
      });
    } else if (outcome === 'gold') {
      highestRarity = 5;
      pity5 = 0;
      pity4 = 0;
      const pts = rng() < 0.58 ? FIVE_STAR_BADGE_TIERS[0] : FIVE_STAR_BADGE_TIERS[1];
      totalPointsEarned += pts;
      pulls.push({
        id: `pull-${totalRolls}-${i}`,
        rarity: 5,
        label: `Đại Huy Hiệu Hoàng Kim +${pts}`,
        sublabel: forceFiveStar
          ? `Bảo hiểm lượt 40 · Nổ Vàng +${pts} Huy Hiệu`
          : `Nổ Vàng 5★ · Nhận ngay +${pts} Huy Hiệu`,
        pointsEarned: pts,
        iconUrl: BADGE_ICON,
      });
    } else if (outcome === 'purple') {
      if (4 > highestRarity) highestRarity = 4;
      pity4 = 0;
      pity5 += 1;
      const tierRoll = rng();
      const pts =
        tierRoll < 0.42
          ? FOUR_STAR_BADGE_TIERS[0]
          : tierRoll < 0.78
            ? FOUR_STAR_BADGE_TIERS[1]
            : FOUR_STAR_BADGE_TIERS[2];
      totalPointsEarned += pts;
      pulls.push({
        id: `pull-${totalRolls}-${i}`,
        rarity: 4,
        label: `Huy Hiệu Tử Tinh +${pts}`,
        sublabel: forceFourStar
          ? `Bảo hiểm lượt 8 · Nổ Tím +${pts} Huy Hiệu`
          : `Nổ Tím 4★ · Nhận ngay +${pts} Huy Hiệu`,
        pointsEarned: pts,
        iconUrl: BADGE_ICON,
      });
    } else {
      pity4 += 1;
      pity5 += 1;
      const pts = rng() < 0.55 ? 3 : 5;
      totalPointsEarned += pts;
      pulls.push({
        id: `pull-${totalRolls}-${i}`,
        rarity: 3,
        label: `Huy Hiệu Ánh Sao +${pts}`,
        sublabel: 'Huy Hiệu Gacha · Tích điểm đổi Skin',
        pointsEarned: pts,
        iconUrl: BADGE_ICON,
      });
    }
  }

  wallet = updateCurrencyBalance(wallet, 'gacha_points', totalPointsEarned);

  return {
    nextState: {
      ...state,
      wallet,
      pity4,
      pity5,
      totalRolls,
      ownedSkinIds: Array.from(ownedSet),
    },
    summary: {
      pulls,
      highestRarity,
      hasSkinDrop,
      totalPointsEarned,
      newSkinsUnlocked,
    },
  };
}

export function convertCurrency(
  wallet: Wallet,
  recipeId: ExchangeRecipeId,
  times: number
): { ok: true; wallet: Wallet } | { ok: false; reason: string } {
  if (!Number.isInteger(times) || times <= 0) {
    return { ok: false, reason: 'Số lượng quy đổi phải lớn hơn 0.' };
  }
  const recipe = EXCHANGE_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, reason: 'Công thức quy đổi không tồn tại.' };
  }
  const cost = recipe.fromAmount * times;
  const available = getCurrencyBalance(wallet, recipe.fromCurrency);
  if (available < cost) {
    return {
      ok: false,
      reason: `Không đủ ${recipe.fromLabel} (cần ${cost}, hiện có ${available}).`,
    };
  }
  let next = updateCurrencyBalance(wallet, recipe.fromCurrency, -cost);
  next = updateCurrencyBalance(next, recipe.toCurrency, recipe.toAmount * times);
  return { ok: true, wallet: next };
}

export function isFreeSkin(skin: Skin): boolean {
  return (
    skin.acquisitionType === 'free' ||
    (skin.acquisitionType !== 'gacha' && skin.priceAmount <= 0)
  );
}

export function purchaseDirectSkin(
  wallet: Wallet,
  ownedSkinIds: string[],
  skin: Skin
): { ok: true; wallet: Wallet; ownedSkinIds: string[] } | { ok: false; reason: string } {
  if (ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'Bạn đã sở hữu trang phục này.' };
  }
  if (skin.acquisitionType === 'gacha') {
    return {
      ok: false,
      reason: 'Skin Gacha chỉ nhận qua Vòng Quay hoặc Shop Đổi Huy Hiệu.',
    };
  }
  if (isFreeSkin(skin)) {
    return {
      ok: true,
      wallet,
      ownedSkinIds: [...ownedSkinIds, skin.id],
    };
  }
  const available = getCurrencyBalance(wallet, skin.priceCurrency);
  if (available < skin.priceAmount) {
    return {
      ok: false,
      reason: 'Số dư đá hiện tại không đủ để mua trang phục này.',
    };
  }
  const nextWallet = updateCurrencyBalance(
    wallet,
    skin.priceCurrency,
    -skin.priceAmount
  );
  return {
    ok: true,
    wallet: nextWallet,
    ownedSkinIds: [...ownedSkinIds, skin.id],
  };
}

export function redeemSkinWithPoints(
  wallet: Wallet,
  ownedSkinIds: string[],
  skin: Skin
): { ok: true; wallet: Wallet; ownedSkinIds: string[] } | { ok: false; reason: string } {
  if (skin.acquisitionType !== 'gacha') {
    return { ok: false, reason: 'Trang phục này mở bán trực tiếp tại Cửa Hàng Skin.' };
  }
  const cost =
    skin.gachaPointCost && skin.gachaPointCost > 0
      ? skin.gachaPointCost
      : skin.tier === 5
        ? 999
        : 399;
  if (ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'Bạn đã sở hữu trang phục này.' };
  }
  if (wallet.gachaPoints < cost) {
    return {
      ok: false,
      reason: `Chưa đủ Huy Hiệu Gacha (cần ${cost}, hiện có ${wallet.gachaPoints}).`,
    };
  }
  const nextWallet = updateCurrencyBalance(wallet, 'gacha_points', -cost);
  return {
    ok: true,
    wallet: nextWallet,
    ownedSkinIds: [...ownedSkinIds, skin.id],
  };
}

export function getBannerBoxPurchaseKey(
  bannerId: string | undefined,
  itemId: string
): string {
  const cleanBanner = bannerId?.trim();
  return cleanBanner ? `${cleanBanner}::${itemId}` : itemId;
}

export function getBannerBoxPurchaseCount(
  boxPurchaseCounts: Record<string, number>,
  bannerId: string | undefined,
  itemId: string
): number {
  const scopedKey = getBannerBoxPurchaseKey(bannerId, itemId);
  if (typeof boxPurchaseCounts[scopedKey] === 'number') {
    return Math.max(0, boxPurchaseCounts[scopedKey]);
  }
  if (!bannerId || bannerId === 'banner-heartful-limit') {
    return Math.max(0, boxPurchaseCounts[itemId] ?? 0);
  }
  return 0;
}

export function getSmallItemBagKey(itemKey: SmallItemKey): string {
  return `bag::${itemKey}`;
}

export function getSmallItemCount(
  boxPurchaseCounts: Record<string, number>,
  itemKey: SmallItemKey
): number {
  return Math.max(0, boxPurchaseCounts[getSmallItemBagKey(itemKey)] ?? 0);
}

export function redeemBoxItem(
  wallet: Wallet,
  boxPurchaseCounts: Record<string, number>,
  item: RedemptionBoxItem,
  bannerId?: string
):
  | { ok: true; wallet: Wallet; boxPurchaseCounts: Record<string, number> }
  | { ok: false; reason: string } {
  const currentCount = getBannerBoxPurchaseCount(
    boxPurchaseCounts,
    bannerId,
    item.id
  );
  if (currentCount >= item.limit) {
    return { ok: false, reason: 'Đã đạt giới hạn đổi vật phẩm này trong banner hiện tại.' };
  }
  if (wallet.gachaPoints < item.pointCost) {
    return { ok: false, reason: `Không đủ Huy Hiệu (cần ${item.pointCost}).` };
  }

  let nextWallet = updateCurrencyBalance(wallet, 'gacha_points', -item.pointCost);
  const purchaseKey = getBannerBoxPurchaseKey(bannerId, item.id);
  const nextCounts: Record<string, number> = {
    ...boxPurchaseCounts,
    [purchaseKey]: currentCount + 1,
  };

  if (item.rewardKind === 'item' && item.itemKey) {
    const bagKey = getSmallItemBagKey(item.itemKey);
    nextCounts[bagKey] = Math.max(0, nextCounts[bagKey] ?? 0) + 1;
  } else {
    nextWallet = updateCurrencyBalance(
      nextWallet,
      item.rewardCurrency,
      item.rewardAmount
    );
  }

  return {
    ok: true,
    wallet: nextWallet,
    boxPurchaseCounts: nextCounts,
  };
}

export function useSmallInventoryItem(
  wallet: Wallet,
  boxPurchaseCounts: Record<string, number>,
  itemKey: SmallItemKey
):
  | {
      ok: true;
      wallet: Wallet;
      boxPurchaseCounts: Record<string, number>;
      rewardLabel: string;
    }
  | { ok: false; reason: string } {
  const meta = SMALL_ITEM_META[itemKey];
  if (!meta) {
    return { ok: false, reason: 'Vật phẩm không hợp lệ.' };
  }
  const current = getSmallItemCount(boxPurchaseCounts, itemKey);
  if (current < 1) {
    return { ok: false, reason: `Bạn chưa có ${meta.name} trong túi.` };
  }
  const nextWallet = updateCurrencyBalance(
    wallet,
    meta.useRewardCurrency,
    meta.useRewardAmount
  );
  const bagKey = getSmallItemBagKey(itemKey);
  return {
    ok: true,
    wallet: nextWallet,
    boxPurchaseCounts: {
      ...boxPurchaseCounts,
      [bagKey]: current - 1,
    },
    rewardLabel: meta.useLabel,
  };
}

export function claimGachaMilestone(
  state: GachaState,
  milestone: GachaMilestone
): { ok: true; nextState: GachaState } | { ok: false; reason: string } {
  if (state.totalRolls < milestone.rollsRequired) {
    return { ok: false, reason: `Cần đạt ${milestone.rollsRequired} lượt quay.` };
  }
  if (state.claimedMilestones.includes(milestone.rollsRequired)) {
    return { ok: false, reason: 'Mốc thưởng này đã được nhận.' };
  }
  const nextWallet = updateCurrencyBalance(
    state.wallet,
    milestone.rewardCurrency,
    milestone.rewardAmount
  );
  return {
    ok: true,
    nextState: {
      ...state,
      wallet: nextWallet,
      claimedMilestones: [...state.claimedMilestones, milestone.rollsRequired],
    },
  };
}

export function getComboEffectivePrice(
  combo: SkinCombo,
  ownedSkinIds: string[]
): {
  unownedSkinIds: string[];
  effectivePrice: number;
  isPartiallyOwned: boolean;
  allOwned: boolean;
} {
  const uniqueIds = Array.from(new Set(combo.skinIds));
  const unownedSkinIds = uniqueIds.filter((id) => !ownedSkinIds.includes(id));
  const allOwned = uniqueIds.length > 0 && unownedSkinIds.length === 0;
  const isPartiallyOwned =
    unownedSkinIds.length > 0 && unownedSkinIds.length < uniqueIds.length;
  if (allOwned) {
    return { unownedSkinIds, effectivePrice: 0, isPartiallyOwned: false, allOwned: true };
  }
  const ratio = uniqueIds.length > 0 ? unownedSkinIds.length / uniqueIds.length : 1;
  const effectivePrice = isPartiallyOwned
    ? Math.max(1, Math.round(combo.comboPrice * ratio))
    : combo.comboPrice;
  return { unownedSkinIds, effectivePrice, isPartiallyOwned, allOwned: false };
}

export function purchaseSkinCombo(
  wallet: Wallet,
  ownedSkinIds: string[],
  combo: SkinCombo
): { ok: true; wallet: Wallet; ownedSkinIds: string[]; paidAmount: number } | { ok: false; reason: string } {
  const { unownedSkinIds, effectivePrice, allOwned } = getComboEffectivePrice(
    combo,
    ownedSkinIds
  );
  if (combo.skinIds.length < 2) {
    return { ok: false, reason: 'Combo phải gồm ít nhất 2 trang phục.' };
  }
  if (allOwned) {
    return { ok: false, reason: 'Bạn đã sở hữu toàn bộ trang phục trong combo này.' };
  }
  const available = getCurrencyBalance(wallet, combo.priceCurrency);
  if (available < effectivePrice) {
    return {
      ok: false,
      reason: `Số dư hiện tại không đủ để mua combo (cần ${effectivePrice}).`,
    };
  }
  const nextWallet = updateCurrencyBalance(
    wallet,
    combo.priceCurrency,
    -effectivePrice
  );
  return {
    ok: true,
    wallet: nextWallet,
    ownedSkinIds: [...ownedSkinIds, ...unownedSkinIds],
    paidAmount: effectivePrice,
  };
}

export function getCrystalGemDropProbability(currentPity: number): number {
  const cleanPity = Math.max(0, Math.floor(currentPity || 0));
  const nextRollNumber = cleanPity + 1;
  if (nextRollNumber >= CRYSTAL_HARD_PITY) {
    return 1;
  }
  if (nextRollNumber >= CRYSTAL_SOFT_PITY_START) {
    return CRYSTAL_SOFT_PITY_GEM_RATE;
  }
  return CRYSTAL_BASE_GEM_RATE;
}

export function getCrystalRollCost(
  count: 1 | 5,
  wallet: Wallet
): {
  currency: 'stone_normal';
  amount: number;
  canAfford: boolean;
  available: number;
  perRollStoneCost: number;
} {
  const normalBalance = getCurrencyBalance(wallet, 'stone_normal');
  const normalCost = count === 5 ? CRYSTAL_MULTI_STONE_TOTAL : CRYSTAL_SINGLE_STONE_COST;
  const perRollStoneCost = Math.round(normalCost / count);

  return {
    currency: 'stone_normal',
    amount: normalCost,
    canAfford: normalBalance >= normalCost,
    available: normalBalance,
    perRollStoneCost,
  };
}

export function resolveCrystalFourStarPoolSkins(
  allSkins: Skin[],
  configuredIds?: string[]
): Skin[] {
  const fourStarSkins = allSkins.filter((s) => s.tier === 4 && !isCrystalSkin(s));
  if (fourStarSkins.length === 0) return [];
  const byId = new Map(fourStarSkins.map((s) => [s.id, s]));
  const picked: Skin[] = [];
  const seen = new Set<string>();

  for (const id of configuredIds ?? []) {
    const match = byId.get(id);
    if (match && !seen.has(match.id)) {
      picked.push(match);
      seen.add(match.id);
      if (picked.length === 4) break;
    }
  }
  if (picked.length < 4) {
    for (const skin of fourStarSkins) {
      if (!seen.has(skin.id)) {
        picked.push(skin);
        seen.add(skin.id);
        if (picked.length === 4) break;
      }
    }
  }
  return picked;
}

export function resolveCrystalFiveStarShopSkins(allSkins: Skin[]): Skin[] {
  const nonCrystalSkins = allSkins.filter((s) => !isCrystalSkin(s));
  const picked: Skin[] = [];
  const seen = new Set<string>();

  for (const targetChar of CRYSTAL_FIVE_STAR_CHARACTERS) {
    const lowerTarget = targetChar.toLowerCase();
    const match =
      nonCrystalSkins.find(
        (s) => s.tier === 5 && s.character.trim().toLowerCase() === lowerTarget
      ) ||
      nonCrystalSkins.find((s) => s.character.trim().toLowerCase() === lowerTarget);
    if (match && !seen.has(match.id)) {
      picked.push(match);
      seen.add(match.id);
    }
  }
  return picked;
}

export function executeCrystalGachaRoll(
  state: GachaState,
  count: 1 | 5,
  poolFourStarSkins: Skin[],
  featuredFiveStarSkins: Skin[] = [],
  rng: () => number = Math.random
):
  | { nextState: GachaState; summary: GachaRollSummary }
  | {
      error: 'INSUFFICIENT_CRYSTAL_FUNDS';
      currency: 'stone_normal';
      needed: number;
      available: number;
    } {
  const cost = getCrystalRollCost(count, state.wallet);
  if (!cost.canAfford) {
    return {
      error: 'INSUFFICIENT_CRYSTAL_FUNDS',
      currency: 'stone_normal',
      needed: cost.amount,
      available: cost.available,
    };
  }

  let wallet = updateCurrencyBalance(state.wallet, 'stone_normal', -cost.amount);
  let crystalPity = Math.max(0, state.crystalPity ?? 0);
  let crystalTotalRolls = Math.max(0, state.crystalTotalRolls ?? 0);
  let crystalChestCount = Math.max(0, state.crystalChestCount ?? 0);
  const ownedSet = new Set(state.ownedSkinIds);
  const nextMaterials: Record<string, number> = { ...(state.crystalMaterials ?? {}) };
  const materialsEarnedMap = new Map<CrystalMaterialKey, number>();

  const pulls: GachaPullItem[] = [];
  const newSkinsUnlocked: Skin[] = [];
  let highestRarity: 3 | 4 | 5 = 3;
  let hasSkinDrop = false;
  let crystalGemsEarned = 0;
  let crystalShardsEarned = 0;
  let characterChestsEarned = 0;

  const validFiveStarPool = featuredFiveStarSkins.filter((s) => s.tier === 5 && !isCrystalSkin(s)).slice(0, 4);
  const validFourStarPool = poolFourStarSkins.filter((s) => s.tier === 4 && !isCrystalSkin(s)).slice(0, 4);

  for (let i = 0; i < count; i += 1) {
    crystalTotalRolls += 1;
    const gemProb = getCrystalGemDropProbability(crystalPity);
    const isHardPity = crystalPity + 1 >= CRYSTAL_HARD_PITY;
    const isSoftPity = !isHardPity && crystalPity + 1 >= CRYSTAL_SOFT_PITY_START;
    const roll = rng();

    if (roll < gemProb) {
      crystalPity = 0;
      crystalGemsEarned += 1;
      wallet = updateCurrencyBalance(wallet, 'crystal_gem', 1);
      highestRarity = 5;
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: 5,
        label: 'Đá Quý Crystal ×1',
        sublabel: isHardPity
          ? 'Bảo hiểm lượt 200 · Nổ Đá Quý Crystal! (Reset Pity về 0)'
          : isSoftPity
            ? 'Soft Pity 5% (185+) · Nổ Đá Quý Crystal! (Reset Pity về 0)'
            : 'Cực Hiếm! Nổ Đá Quý Crystal (Reset Pity về 0)',
        pointsEarned: 0,
        isCrystalGem: true,
        rewardCurrency: 'crystal_gem',
        rewardAmount: 1,
        iconUrl: CRYSTAL_GEM_ICON,
      });
      continue;
    }

    crystalPity += 1;

    const chestProb = 0.03;
    const fiveStarProb = validFiveStarPool.length > 0 ? 0.001 : 0;
    const fourStarProb = validFourStarPool.length > 0 ? 0.10 : 0;
    const shardsDropProb = 0.18;
    const subRoll = rng();

    if (subRoll < chestProb) {
      crystalChestCount += 1;
      characterChestsEarned += 1;
      highestRarity = 5;
      const chestChars = resolveCrystalChestCharacters(
        state.crystalChestCharacters,
        CRYSTAL_CHEST_CHARACTER_NAMES
      );
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: 5,
        label: 'Rương Nhân Vật Tự Chọn',
        sublabel: `Tự chọn 1 trong ${chestChars.length}: ${chestChars.join(' · ')}`,
        pointsEarned: 0,
        isCharacterChest: true,
        iconUrl: CRYSTAL_STONE_PURPLE_ICON,
      });
    } else if (subRoll < chestProb + fiveStarProb && validFiveStarPool.length > 0) {
      hasSkinDrop = true;
      highestRarity = 5;
      const chosen = validFiveStarPool[Math.floor(rng() * validFiveStarPool.length)];
      const alreadyOwned = ownedSet.has(chosen.id);
      if (!alreadyOwned) {
        ownedSet.add(chosen.id);
        newSkinsUnlocked.push(chosen);
      } else {
        wallet = updateCurrencyBalance(wallet, 'crystal_shards', CRYSTAL_SHARD_DUPLICATE_AMOUNT);
        crystalShardsEarned += CRYSTAL_SHARD_DUPLICATE_AMOUNT;
      }
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: 5,
        label: chosen.name,
        sublabel: alreadyOwned
          ? `${chosen.character} · Trùng Skin 5★ (+${CRYSTAL_SHARD_DUPLICATE_AMOUNT} Shards)`
          : `${chosen.character} · Trang phục 5★`,
        pointsEarned: 0,
        skinUnlocked: chosen,
        isDuplicateSkin: alreadyOwned,
        isSkinDrop: true,
        crystalShardsEarned: alreadyOwned ? CRYSTAL_SHARD_DUPLICATE_AMOUNT : undefined,
        rewardCurrency: alreadyOwned ? 'crystal_shards' : undefined,
        rewardAmount: alreadyOwned ? CRYSTAL_SHARD_DUPLICATE_AMOUNT : undefined,
        iconUrl: alreadyOwned ? CRYSTAL_SHARDS_ICON : chosen.imageUrl,
      });
    } else if (subRoll < chestProb + fiveStarProb + fourStarProb && validFourStarPool.length > 0) {
      hasSkinDrop = true;
      if (4 > highestRarity) highestRarity = 4;
      const chosen = validFourStarPool[Math.floor(rng() * validFourStarPool.length)];
      const alreadyOwned = ownedSet.has(chosen.id);
      if (!alreadyOwned) {
        ownedSet.add(chosen.id);
        newSkinsUnlocked.push(chosen);
      } else {
        wallet = updateCurrencyBalance(wallet, 'crystal_shards', CRYSTAL_SHARD_DUPLICATE_AMOUNT);
        crystalShardsEarned += CRYSTAL_SHARD_DUPLICATE_AMOUNT;
      }
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: 4,
        label: chosen.name,
        sublabel: alreadyOwned
          ? `${chosen.character} · Trùng Skin 4★ (+${CRYSTAL_SHARD_DUPLICATE_AMOUNT} Shards)`
          : `${chosen.character} · Trang phục 4★`,
        pointsEarned: 0,
        skinUnlocked: chosen,
        isDuplicateSkin: alreadyOwned,
        isSkinDrop: true,
        crystalShardsEarned: alreadyOwned ? CRYSTAL_SHARD_DUPLICATE_AMOUNT : undefined,
        rewardCurrency: alreadyOwned ? 'crystal_shards' : undefined,
        rewardAmount: alreadyOwned ? CRYSTAL_SHARD_DUPLICATE_AMOUNT : undefined,
        iconUrl: alreadyOwned ? CRYSTAL_SHARDS_ICON : chosen.imageUrl,
      });
    } else if (subRoll < chestProb + fiveStarProb + fourStarProb + shardsDropProb) {
      const shardAmount = Math.floor(rng() * 80) + 20; // 20 to 99 shards
      crystalShardsEarned += shardAmount;
      wallet = updateCurrencyBalance(wallet, 'crystal_shards', shardAmount);
      if (4 > highestRarity) highestRarity = 4;
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: 4,
        label: `Crystal Shards ×${shardAmount}`,
        sublabel: `Nhận trực tiếp ${shardAmount} Crystal Shards từ Banner Crystal!`,
        pointsEarned: 0,
        rewardCurrency: 'crystal_shards',
        rewardAmount: shardAmount,
        iconUrl: CRYSTAL_SHARDS_ICON,
      });
    } else {
      const matRoll = rng();
      const matKey: CrystalMaterialKey =
        matRoll < 0.22
          ? 'crystal_resin'
          : matRoll < 0.42
            ? 'equip_core'
            : matRoll < 0.72
              ? 'equip_whetstone'
              : 'starlight_dust';
      const meta = CRYSTAL_UPGRADE_MATERIALS[matKey];
      nextMaterials[matKey] = Math.max(0, nextMaterials[matKey] ?? 0) + meta.dropAmount;
      materialsEarnedMap.set(matKey, (materialsEarnedMap.get(matKey) ?? 0) + meta.dropAmount);
      if (meta.rarity > highestRarity) highestRarity = meta.rarity;
      pulls.push({
        id: `crystal-pull-${crystalTotalRolls}-${i}`,
        rarity: meta.rarity,
        label: `${meta.name} ×${meta.dropAmount}`,
        sublabel: meta.shortDesc,
        pointsEarned: 0,
        isMaterialDrop: true,
        materialKey: matKey,
        materialAmount: meta.dropAmount,
        iconUrl: meta.iconUrl,
      });
    }
  }

  const materialsEarned = Array.from(materialsEarnedMap.entries()).map(([key, amount]) => {
    const meta = CRYSTAL_UPGRADE_MATERIALS[key];
    return {
      key,
      name: meta.name,
      amount,
      iconUrl: meta.iconUrl,
    };
  });

  return {
    nextState: {
      ...state,
      wallet,
      crystalPity,
      crystalTotalRolls,
      crystalChestCount,
      crystalMaterials: nextMaterials,
      ownedSkinIds: Array.from(ownedSet),
    },
    summary: {
      pulls,
      highestRarity,
      hasSkinDrop,
      totalPointsEarned: 0,
      newSkinsUnlocked,
      isCrystalMode: true,
      crystalGemsEarned,
      crystalShardsEarned,
      characterChestsEarned,
      materialsEarned,
    },
  };
}

export function openCrystalCharacterChest(
  state: GachaState,
  characterName: string
):
  | { ok: true; nextState: GachaState; pickedCharacter: string }
  | { ok: false; reason: string } {
  const chestCount = Math.max(0, state.crystalChestCount ?? 0);
  if (chestCount < 1) {
    return {
      ok: false,
      reason: 'Hiện chưa có Rương Nhân Vật Tự Chọn nào trong túi.',
    };
  }
  const allowedChars = resolveCrystalChestCharacters(
    state.crystalChestCharacters,
    CRYSTAL_CHEST_CHARACTER_NAMES
  );
  const canonical = allowedChars.find(
    (name) => name.toLowerCase() === characterName.trim().toLowerCase()
  );
  if (!canonical) {
    return {
      ok: false,
      reason: 'Nhân vật không nằm trong danh sách tự chọn của rương.',
    };
  }

  const prevPicks = state.crystalChestPicks ?? {};
  const nextPicks: Record<string, number> = {
    ...prevPicks,
    [canonical]: Math.max(0, prevPicks[canonical] ?? 0) + 1,
  };

  return {
    ok: true,
    pickedCharacter: canonical,
    nextState: {
      ...state,
      crystalChestCount: chestCount - 1,
      crystalChestPicks: nextPicks,
    },
  };
}

export function redeemCrystalSkinWithGem(
  wallet: Wallet,
  ownedSkinIds: string[],
  skin: Skin
): { ok: true; wallet: Wallet; ownedSkinIds: string[] } | { ok: false; reason: string } {
  if (!isCrystalSkin(skin)) {
    return {
      ok: false,
      reason: 'Skin này chưa thuộc bậc Crystal để đổi bằng Đá Quý Crystal.',
    };
  }
  if (ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'Bạn đã sở hữu trang phục Crystal này.' };
  }
  const gemCost =
    typeof skin.crystalGemCost === 'number' && skin.crystalGemCost > 0
      ? Math.round(skin.crystalGemCost)
      : 1;
  const available = getCurrencyBalance(wallet, 'crystal_gem');
  if (available < gemCost) {
    return {
      ok: false,
      reason: `Chưa đủ Đá Quý Crystal (cần ${gemCost}, hiện có ${available}).`,
    };
  }
  const nextWallet = updateCurrencyBalance(wallet, 'crystal_gem', -gemCost);
  return {
    ok: true,
    wallet: nextWallet,
    ownedSkinIds: [...ownedSkinIds, skin.id],
  };
}

export function redeemCrystalGemWithShards(
  wallet: Wallet,
  count = 1
): { ok: true; wallet: Wallet } | { ok: false; reason: string } {
  if (!Number.isInteger(count) || count <= 0) {
    return { ok: false, reason: 'Số lượng Đá Quý đổi phải lớn hơn 0.' };
  }
  const cost = CRYSTAL_SHARD_TO_GEM_COST * count;
  const available = getCurrencyBalance(wallet, 'crystal_shards');
  if (available < cost) {
    return {
      ok: false,
      reason: `Chưa đủ Crystal Shards (cần ${cost.toLocaleString('en-US')}, hiện có ${available.toLocaleString('en-US')}).`,
    };
  }
  let nextWallet = updateCurrencyBalance(wallet, 'crystal_shards', -cost);
  nextWallet = updateCurrencyBalance(nextWallet, 'crystal_gem', count);
  return { ok: true, wallet: nextWallet };
}

export function redeemSkinWithCrystalShards(
  wallet: Wallet,
  ownedSkinIds: string[],
  skin: Skin,
  shardCost: number
): { ok: true; wallet: Wallet; ownedSkinIds: string[] } | { ok: false; reason: string } {
  if (ownedSkinIds.includes(skin.id)) {
    return { ok: false, reason: 'Bạn đã sở hữu trang phục này.' };
  }
  if (!Number.isFinite(shardCost) || shardCost <= 0) {
    return { ok: false, reason: 'Giá đổi Crystal Shards không hợp lệ.' };
  }
  const available = getCurrencyBalance(wallet, 'crystal_shards');
  if (available < shardCost) {
    return {
      ok: false,
      reason: `Chưa đủ Crystal Shards (cần ${shardCost.toLocaleString('en-US')}, hiện có ${available.toLocaleString('en-US')}).`,
    };
  }
  const nextWallet = updateCurrencyBalance(wallet, 'crystal_shards', -shardCost);
  return {
    ok: true,
    wallet: nextWallet,
    ownedSkinIds: [...ownedSkinIds, skin.id],
  };
}


