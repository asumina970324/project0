import { EXCHANGE_RECIPES, SMALL_ITEM_META } from '../data/seedData';
import {
  BannerKind,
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

export interface GachaState {
  wallet: Wallet;
  pity4: number;
  pity5: number;
  totalRolls: number;
  ownedSkinIds: string[];
  claimedMilestones: number[];
  boxPurchaseCounts: Record<string, number>;
}

const BADGE_ICON = '/assets/icons/gacha_badge.png';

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

      const fiveSkins = skinPool.filter((s) => s.tier === 5);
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
