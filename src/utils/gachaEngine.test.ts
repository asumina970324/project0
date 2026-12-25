import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_COMBOS,
  INITIAL_SKINS,
  INITIAL_WALLET,
  REDEMPTION_BOX_ITEMS,
} from '../data/seedData';
import {
  claimGachaMilestone,
  convertCurrency,
  executeGachaRoll,
  GachaState,
  getBannerBoxPurchaseCount,
  getSmallItemCount,
  purchaseDirectSkin,
  purchaseSkinCombo,
  redeemBoxItem,
  redeemSkinWithPoints,
  useSmallInventoryItem,
} from './gachaEngine';
import { sanitizePersistedData } from './persistence';
import { buildUserGachaStateCloudPayload } from './cloudPayload';

function createBaseState(overrides?: Partial<GachaState>): GachaState {
  return {
    wallet: { ...INITIAL_WALLET, ticketLimit: 200, ticketNormal: 200, gachaPoints: 0 },
    pity4: 0,
    pity5: 0,
    totalRolls: 0,
    ownedSkinIds: [],
    claimedMilestones: [],
    boxPurchaseCounts: {},
    ...overrides,
  };
}

test('guarantees 4-star Nổ Tím (40/55/65 badges) by roll 8 when no 4★+ drops', () => {
  const state = createBaseState();
  const res = executeGachaRoll(
    state,
    10,
    'limit',
    INITIAL_SKINS.filter((s) => s.bannerId === 'banner-heartful-limit'),
    INITIAL_SKINS,
    () => 0.99
  );
  assert.ok('summary' in res);
  const fourOrFive = res.summary.pulls.filter((p) => p.rarity >= 4);
  assert.equal(fourOrFive.length, 1);
  // 8th pull (index 7) triggers 4★ Nổ Tím guarantee
  assert.equal(res.summary.pulls[7].rarity, 4);
  assert.ok([40, 55, 65].includes(res.summary.pulls[7].pointsEarned));
  assert.equal(res.nextState.pity4, 2);
  assert.equal(res.nextState.pity5, 10);
});

test('guarantees 5-star Nổ Vàng (105/125 badges) at roll 40 and resets pity counters', () => {
  let st = createBaseState({
    wallet: { ...INITIAL_WALLET, ticketLimit: 40, gachaPoints: 0 },
  });
  const featured = INITIAL_SKINS.filter((s) => s.bannerId === 'banner-heartful-limit');
  let lastGoldRollIndex = -1;
  let lastGoldPoints = 0;

  for (let b = 0; b < 4; b++) {
    const res = executeGachaRoll(st, 10, 'limit', featured, INITIAL_SKINS, () => 0.99);
    assert.ok('summary' in res);
    res.summary.pulls.forEach((p, idx) => {
      if (p.rarity === 5 && !p.isSkinDrop) {
        lastGoldRollIndex = b * 10 + idx + 1;
        lastGoldPoints = p.pointsEarned;
      }
    });
    st = res.nextState;
  }

  assert.equal(lastGoldRollIndex, 40);
  assert.ok([105, 125].includes(lastGoldPoints));
  assert.equal(st.pity5, 0);
  assert.equal(st.pity4, 0);
});

test('keeps direct Skin drop rare (~0.6%) with distinct isSkinDrop flag and calibrated Huy Hiệu economy', () => {
  let seed = 101;
  const lcg = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const featured = INITIAL_SKINS.filter((s) => s.bannerId === 'banner-heartful-limit');
  const allowedPts = new Set([3, 5, 25, 40, 50, 55, 65, 105, 125, 150]);
  let skinDrops = 0;
  let totalRolls = 0;

  const runs = 400;
  for (let r = 0; r < runs; r++) {
    let st = createBaseState({
      wallet: { ...INITIAL_WALLET, ticketLimit: 50, gachaPoints: 0 },
    });
    for (let k = 0; k < 5; k++) {
      const out = executeGachaRoll(st, 10, 'limit', featured, INITIAL_SKINS, lcg);
      if ('nextState' in out) {
        st = out.nextState;
        totalRolls += out.summary.pulls.length;
        for (const p of out.summary.pulls) {
          assert.ok(allowedPts.has(p.pointsEarned), `Unexpected points: ${p.pointsEarned}`);
          if (p.isSkinDrop) {
            skinDrops += 1;
            assert.ok(p.skinUnlocked);
          }
        }
        assert.equal(out.summary.hasSkinDrop, out.summary.pulls.some((p) => p.isSkinDrop));
      }
    }
  }

  const skinRate = skinDrops / totalRolls;
  assert.ok(skinRate > 0.001 && skinRate < 0.012, `Expected low skin drop rate near 0.6%, got ${(skinRate * 100).toFixed(2)}%`);
});

test('returns INSUFFICIENT_TICKETS when rolling without enough tickets', () => {
  const state = createBaseState({
    wallet: { ...INITIAL_WALLET, ticketLimit: 2, gachaPoints: 300 },
  });
  const res = executeGachaRoll(state, 10, 'limit', INITIAL_SKINS, INITIAL_SKINS);
  assert.ok('error' in res);
  assert.equal(res.error, 'INSUFFICIENT_TICKETS');
  assert.equal(res.needed, 10);
  assert.equal(res.available, 2);
});

test('converts gacha badges and stones into roll tickets', () => {
  const wallet = { ...INITIAL_WALLET, gachaPoints: 150, ticketLimit: 0, stoneNormal: 1600 };
  const fromPoints = convertCurrency(wallet, 'points_to_ticket_limit', 8);
  assert.equal(fromPoints.ok, true);
  if (fromPoints.ok) {
    assert.equal(fromPoints.wallet.gachaPoints, 30);
    assert.equal(fromPoints.wallet.ticketLimit, 8);
  }

  const fromStones = convertCurrency(wallet, 'stone_normal_to_ticket_limit', 5);
  assert.equal(fromStones.ok, true);
  if (fromStones.ok) {
    assert.equal(fromStones.wallet.stoneNormal, 1100);
    assert.equal(fromStones.wallet.ticketLimit, 5);
  }
});

test('redeems 999-badge 5-star skin and prevents duplicate redemption', () => {
  const gachaSkin = INITIAL_SKINS.find((s) => s.acquisitionType === 'gacha')!;
  const wallet = { ...INITIAL_WALLET, gachaPoints: 1050 };
  const res = redeemSkinWithPoints(wallet, [], gachaSkin);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.wallet.gachaPoints, 51);
    assert.ok(res.ownedSkinIds.includes(gachaSkin.id));
    const dup = redeemSkinWithPoints(res.wallet, res.ownedSkinIds, gachaSkin);
    assert.equal(dup.ok, false);
  }
});

test('allows buying shop skins with stones but blocks direct stone purchase of gacha skins', () => {
  const normalSkin = INITIAL_SKINS.find((s) => s.acquisitionType === 'normal')!;
  const gachaSkin = INITIAL_SKINS.find((s) => s.acquisitionType === 'gacha')!;

  const r1 = purchaseDirectSkin(INITIAL_WALLET, [], normalSkin);
  assert.equal(r1.ok, true);
  if (r1.ok) {
    assert.equal(r1.wallet.stoneNormal, INITIAL_WALLET.stoneNormal - normalSkin.priceAmount);
  }

  const r2 = purchaseDirectSkin(INITIAL_WALLET, [], gachaSkin);
  assert.equal(r2.ok, false);
});

test('redeems box items with limit enforcement and claims milestone rewards', () => {
  const box = REDEMPTION_BOX_ITEMS.find((b) => b.id === 'box-limit-tickets')!;
  const r1 = redeemBoxItem({ ...INITIAL_WALLET, gachaPoints: 200 }, {}, box);
  assert.equal(r1.ok, true);
  if (r1.ok) {
    assert.equal(r1.wallet.gachaPoints, 125);
    assert.equal(r1.boxPurchaseCounts[box.id], 1);
  }

  const st = createBaseState({ totalRolls: 10 });
  const m = claimGachaMilestone(st, {
    rollsRequired: 10,
    label: '10',
    rewardCurrency: 'ticket_limit',
    rewardAmount: 2,
  });
  assert.equal(m.ok, true);
});

test('purchases 2-skin discounted combo, prorates partial ownership, and rejects fully owned combos', () => {
  const combo = INITIAL_COMBOS[0];
  const full = purchaseSkinCombo(INITIAL_WALLET, [], combo);
  assert.equal(full.ok, true);
  if (full.ok) {
    assert.equal(full.paidAmount, combo.comboPrice);
    assert.equal(full.wallet.stoneNormal, INITIAL_WALLET.stoneNormal - combo.comboPrice);
    for (const id of combo.skinIds) {
      assert.ok(full.ownedSkinIds.includes(id));
    }

    const dup = purchaseSkinCombo(full.wallet, full.ownedSkinIds, combo);
    assert.equal(dup.ok, false);
  }

  const partial = purchaseSkinCombo(INITIAL_WALLET, [combo.skinIds[0]], combo);
  assert.equal(partial.ok, true);
  if (partial.ok) {
    assert.equal(partial.paidAmount, Math.round(combo.comboPrice * 0.5));
    assert.ok(partial.ownedSkinIds.includes(combo.skinIds[1]));
  }
});

test('redeems gacha skin even if gachaPointCost is zero and excludes non-gacha skins from banner redemption', () => {
  const gachaCustom = { ...INITIAL_SKINS[0], id: 'skin-gacha-custom', gachaPointCost: 0 };
  const okRes = redeemSkinWithPoints({ ...INITIAL_WALLET, gachaPoints: 1000 }, [], gachaCustom);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.wallet.gachaPoints, 1);
    assert.ok(okRes.ownedSkinIds.includes('skin-gacha-custom'));
  }

  const shopSkin = INITIAL_SKINS.find((s) => s.acquisitionType === 'normal')!;
  const blocked = redeemSkinWithPoints({ ...INITIAL_WALLET, gachaPoints: 1000 }, [], shopSkin);
  assert.equal(blocked.ok, false);
});

test('unlocks free skins and 0-price skins without spending currency even with empty wallet', () => {
  const emptyWallet = {
    stoneNormal: 0,
    stoneStar: 0,
    ticketNormal: 0,
    ticketLimit: 0,
    gachaPoints: 0,
  };
  const freeTypeSkin = {
    ...INITIAL_SKINS[3],
    id: 'skin-free-event',
    acquisitionType: 'free' as const,
    priceAmount: 0,
  };
  const r1 = purchaseDirectSkin(emptyWallet, [], freeTypeSkin);
  assert.equal(r1.ok, true);
  if (r1.ok) {
    assert.deepEqual(r1.wallet, emptyWallet);
    assert.ok(r1.ownedSkinIds.includes('skin-free-event'));
    const dup = purchaseDirectSkin(r1.wallet, r1.ownedSkinIds, freeTypeSkin);
    assert.equal(dup.ok, false);
  }

  const zeroNormalSkin = {
    ...INITIAL_SKINS[3],
    id: 'skin-normal-free',
    acquisitionType: 'normal' as const,
    priceAmount: 0,
  };
  const r2 = purchaseDirectSkin(emptyWallet, [], zeroNormalSkin);
  assert.equal(r2.ok, true);
  if (r2.ok) {
    assert.ok(r2.ownedSkinIds.includes('skin-normal-free'));
  }
});

test('isolates redemption box limits per banner and keeps legacy fallback on default banner', () => {
  const limitBox = REDEMPTION_BOX_ITEMS.find((b) => b.rewardKind === 'currency')!;
  const wallet = { ...INITIAL_WALLET, gachaPoints: 1000 };

  const b1 = redeemBoxItem(wallet, {}, limitBox, 'banner-heartful-limit');
  assert.equal(b1.ok, true);
  if (!b1.ok) return;

  assert.equal(
    getBannerBoxPurchaseCount(b1.boxPurchaseCounts, 'banner-heartful-limit', limitBox.id),
    1
  );
  // Second banner must still have full fresh limit (0 used)
  assert.equal(
    getBannerBoxPurchaseCount(b1.boxPurchaseCounts, 'banner-demon-king', limitBox.id),
    0
  );

  // Redeem on second banner independently
  const b2 = redeemBoxItem(b1.wallet, b1.boxPurchaseCounts, limitBox, 'banner-demon-king');
  assert.equal(b2.ok, true);
  if (b2.ok) {
    assert.equal(
      getBannerBoxPurchaseCount(b2.boxPurchaseCounts, 'banner-heartful-limit', limitBox.id),
      1
    );
    assert.equal(
      getBannerBoxPurchaseCount(b2.boxPurchaseCounts, 'banner-demon-king', limitBox.id),
      1
    );
  }
});

test('redeems small stamina/hourglass items into bag and uses them to restore stones or tickets', () => {
  const resinItem = REDEMPTION_BOX_ITEMS.find((b) => b.itemKey === 'moon_resin')!;
  const hourglassItem = REDEMPTION_BOX_ITEMS.find((b) => b.itemKey === 'time_hourglass')!;
  const startWallet = { ...INITIAL_WALLET, stoneNormal: 100, ticketLimit: 2, gachaPoints: 300 };

  const r1 = redeemBoxItem(startWallet, {}, resinItem, 'banner-a');
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  // Redeeming puts item into bag without adding stoneNormal immediately
  assert.equal(r1.wallet.stoneNormal, 100);
  assert.equal(r1.wallet.gachaPoints, 300 - resinItem.pointCost);
  assert.equal(getSmallItemCount(r1.boxPurchaseCounts, 'moon_resin'), 1);

  const r2 = redeemBoxItem(r1.wallet, r1.boxPurchaseCounts, hourglassItem, 'banner-b');
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(getSmallItemCount(r2.boxPurchaseCounts, 'time_hourglass'), 1);

  const u1 = useSmallInventoryItem(r2.wallet, r2.boxPurchaseCounts, 'moon_resin');
  assert.equal(u1.ok, true);
  if (!u1.ok) return;
  assert.equal(u1.wallet.stoneNormal, 160);
  assert.equal(getSmallItemCount(u1.boxPurchaseCounts, 'moon_resin'), 0);

  const u2 = useSmallInventoryItem(u1.wallet, u1.boxPurchaseCounts, 'time_hourglass');
  assert.equal(u2.ok, true);
  if (!u2.ok) return;
  assert.equal(u2.wallet.ticketLimit, 3);
  assert.equal(getSmallItemCount(u2.boxPurchaseCounts, 'time_hourglass'), 0);

  const emptyUse = useSmallInventoryItem(u2.wallet, u2.boxPurchaseCounts, 'moon_resin');
  assert.equal(emptyUse.ok, false);
});

test('sanitizes missing pity5 from legacy data and includes pity5 in cloud payload', () => {
  const legacyRaw = {
    skins: INITIAL_SKINS,
    gachaState: {
      wallet: { ...INITIAL_WALLET },
      pity4: 5,
      totalRolls: 15,
      ownedSkinIds: [],
      claimedMilestones: [],
      boxPurchaseCounts: {},
    },
  };
  const sanitized = sanitizePersistedData(legacyRaw);
  assert.equal(sanitized.gachaState.pity4, 5);
  assert.equal(sanitized.gachaState.pity5, 0);

  const cloud = buildUserGachaStateCloudPayload({
    ...sanitized.gachaState,
    pity5: 27,
  });
  assert.equal(cloud.pity5, 27);
  assert.equal(cloud.pity4, 5);
});


