import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRYSTAL_BASE_GEM_RATE,
  CRYSTAL_FIRST_SKIN_IMAGE,
  CRYSTAL_HARD_PITY,
  CRYSTAL_MULTI_STONE_TOTAL,
  CRYSTAL_SHARD_DUPLICATE_AMOUNT,
  CRYSTAL_SHARD_FIVE_STAR_COST,
  CRYSTAL_SHARD_FOUR_STAR_COST,
  CRYSTAL_SHARD_TO_GEM_COST,
  CRYSTAL_SINGLE_STONE_COST,
  CRYSTAL_SOFT_PITY_GEM_RATE,
  CRYSTAL_SOFT_PITY_START,
  INITIAL_SKINS,
  INITIAL_WALLET,
} from '../data/seedData';
import {
  executeCrystalGachaRoll,
  GachaState,
  getCrystalGemDropProbability,
  getCrystalRollCost,
  openCrystalCharacterChest,
  redeemCrystalGemWithShards,
  redeemCrystalSkinWithGem,
  redeemSkinWithCrystalShards,
  resolveCrystalFiveStarShopSkins,
  resolveCrystalFourStarPoolSkins,
} from './gachaEngine';
import { getBundledStaticSnapshot, sanitizePersistedData } from './persistence';

function makeCrystalState(overrides?: Partial<GachaState>): GachaState {
  return {
    wallet: {
      ...INITIAL_WALLET,
      stoneNormal: 5000,
      crystalGem: 0,
      crystalShards: 0,
    },
    pity4: 0,
    pity5: 0,
    totalRolls: 0,
    ownedSkinIds: [],
    claimedMilestones: [],
    boxPurchaseCounts: {},
    crystalPity: 0,
    crystalTotalRolls: 0,
    crystalChestCount: 0,
    crystalChestPicks: {},
    crystalPoolSkinIds: [],
    crystalMaterials: {},
    ...overrides,
  };
}

test('Crystal Gacha rolls directly with Ngọc Thường: 1x costs 160 and 5x discounts to 145/roll (725 total)', () => {
  const wallet = { ...INITIAL_WALLET, stoneNormal: 1000 };
  const c1 = getCrystalRollCost(1, wallet);
  assert.equal(c1.currency, 'stone_normal');
  assert.equal(c1.amount, CRYSTAL_SINGLE_STONE_COST);
  assert.equal(c1.perRollStoneCost, 160);
  assert.equal(c1.canAfford, true);

  const c5 = getCrystalRollCost(5, wallet);
  assert.equal(c5.currency, 'stone_normal');
  assert.equal(c5.amount, CRYSTAL_MULTI_STONE_TOTAL);
  assert.equal(c5.amount, 725);
  assert.equal(c5.perRollStoneCost, 145);
  assert.equal(c5.canAfford, true);
});

test('Crystal Gem probability stays ultra-rare below 185, jumps to 5% from pity 185..199, and guarantees 100% at pity 200', () => {
  assert.equal(getCrystalGemDropProbability(0), CRYSTAL_BASE_GEM_RATE);
  assert.equal(getCrystalGemDropProbability(183), CRYSTAL_BASE_GEM_RATE);
  assert.equal(getCrystalGemDropProbability(CRYSTAL_SOFT_PITY_START - 1), CRYSTAL_SOFT_PITY_GEM_RATE);
  assert.equal(getCrystalGemDropProbability(198), 0.05);
  assert.equal(getCrystalGemDropProbability(CRYSTAL_HARD_PITY - 1), 1);
});

test('Hard pity 200 guarantees 1 Đá Quý Crystal directly from Ngọc Thường and resets crystalPity to 0', () => {
  const state = makeCrystalState({
    crystalPity: 199,
    crystalTotalRolls: 199,
    wallet: { ...INITIAL_WALLET, stoneNormal: 160, crystalGem: 0, crystalShards: 0 },
  });
  const pool4 = resolveCrystalFourStarPoolSkins(INITIAL_SKINS);
  const res = executeCrystalGachaRoll(state, 1, pool4, [], () => 0.99);
  assert.ok('summary' in res);
  assert.equal(res.summary.isCrystalMode, true);
  assert.equal(res.summary.crystalGemsEarned, 1);
  assert.equal(res.summary.totalPointsEarned, 0);
  assert.equal(res.nextState.wallet.crystalGem, 1);
  assert.equal(res.nextState.wallet.stoneNormal, 0);
  assert.equal(res.nextState.crystalPity, 0);
  assert.equal(res.nextState.crystalTotalRolls, 200);
});

test('Soft pity 185+ hits at 5% threshold (< 0.05) and resets pity immediately', () => {
  const state = makeCrystalState({
    crystalPity: 184,
    wallet: { ...INITIAL_WALLET, stoneNormal: 160, crystalGem: 0 },
  });
  const res = executeCrystalGachaRoll(state, 1, [], [], () => 0.04);
  assert.ok('summary' in res);
  assert.equal(res.summary.crystalGemsEarned, 1);
  assert.equal(res.nextState.crystalPity, 0);
  assert.equal(res.nextState.wallet.crystalGem, 1);
});

test('Crystal Gacha drops Resin & Equipment Upgrade Materials and stores them in crystalMaterials', () => {
  // gem roll misses (0.99), subRoll misses chest/skins (0.8), matRoll picks crystal_resin (0.1)
  const seq = [0.99, 0.8, 0.1];
  let idx = 0;
  const rng = () => seq[idx++ % seq.length];
  const state = makeCrystalState({
    wallet: { ...INITIAL_WALLET, stoneNormal: 160 },
  });
  const res = executeCrystalGachaRoll(state, 1, [], [], rng);
  assert.ok('summary' in res);
  assert.equal(res.summary.pulls[0]?.isMaterialDrop, true);
  assert.equal(res.summary.pulls[0]?.materialKey, 'crystal_resin');
  assert.equal(res.nextState.crystalMaterials?.crystal_resin, 1);
  assert.equal(res.summary.materialsEarned?.[0]?.key, 'crystal_resin');
});

test('Duplicate skin drops from Crystal Gacha convert directly into +100 Crystal Shards', () => {
  const bundled = getBundledStaticSnapshot();
  const fiveStarTargets = resolveCrystalFiveStarShopSkins(bundled.skins);
  assert.equal(fiveStarTargets.length, 2);
  assert.ok(fiveStarTargets.some((s) => s.character === 'Janelle'));
  assert.ok(fiveStarTargets.some((s) => s.character === 'Gladius'));

  // gem miss (0.99), subRoll hits 5★ skin (0.0305), pick index 0
  const seq = [0.99, 0.0305, 0.0];
  let idx = 0;
  const state = makeCrystalState({
    ownedSkinIds: [fiveStarTargets[0].id],
    wallet: { ...INITIAL_WALLET, stoneNormal: 160, crystalShards: 0 },
  });
  const res = executeCrystalGachaRoll(state, 1, [], fiveStarTargets, () => seq[idx++ % seq.length]);
  assert.ok('summary' in res);
  assert.equal(res.summary.pulls[0]?.isDuplicateSkin, true);
  assert.equal(res.summary.crystalShardsEarned, CRYSTAL_SHARD_DUPLICATE_AMOUNT);
  assert.equal(res.nextState.wallet.crystalShards, 100);
});

test('Crystal Shop redeems 2100 Shards -> 1 Crystal Gem, 1100 Shards -> Janelle/Gladius 5★, and 110 Shards -> 4★ Pool', () => {
  const bundled = getBundledStaticSnapshot();
  const fiveStarTargets = resolveCrystalFiveStarShopSkins(bundled.skins);
  const fourStarPool = resolveCrystalFourStarPoolSkins(bundled.skins);
  assert.equal(fourStarPool.length, 4);

  const gemRedeem = redeemCrystalGemWithShards(
    { ...INITIAL_WALLET, crystalShards: 2200, crystalGem: 0 },
    1
  );
  assert.equal(gemRedeem.ok, true);
  if (gemRedeem.ok) {
    assert.equal(gemRedeem.wallet.crystalShards, 2200 - CRYSTAL_SHARD_TO_GEM_COST);
    assert.equal(gemRedeem.wallet.crystalGem, 1);
  }

  const fiveStarRedeem = redeemSkinWithCrystalShards(
    { ...INITIAL_WALLET, crystalShards: 1200 },
    [],
    fiveStarTargets[0],
    CRYSTAL_SHARD_FIVE_STAR_COST
  );
  assert.equal(fiveStarRedeem.ok, true);
  if (fiveStarRedeem.ok) {
    assert.equal(fiveStarRedeem.wallet.crystalShards, 100);
    assert.ok(fiveStarRedeem.ownedSkinIds.includes(fiveStarTargets[0].id));
  }

  const fourStarRedeem = redeemSkinWithCrystalShards(
    { ...INITIAL_WALLET, crystalShards: 150 },
    [],
    fourStarPool[0],
    CRYSTAL_SHARD_FOUR_STAR_COST
  );
  assert.equal(fourStarRedeem.ok, true);
  if (fourStarRedeem.ok) {
    assert.equal(fourStarRedeem.wallet.crystalShards, 40);
    assert.ok(fourStarRedeem.ownedSkinIds.includes(fourStarPool[0].id));
  }
});

test('Crystal Gacha drops Character Selector Chest and opens cleanly for Gris, Xaloben, Bertha, Sayuri', () => {
  const seq = [0.99, 0.02];
  let idx = 0;
  const state = makeCrystalState({
    wallet: { ...INITIAL_WALLET, stoneNormal: 160 },
  });
  const rolled = executeCrystalGachaRoll(state, 1, [], [], () => seq[idx++ % seq.length]);
  assert.ok('summary' in rolled);
  assert.equal(rolled.summary.characterChestsEarned, 1);
  assert.equal(rolled.nextState.crystalChestCount, 1);

  const openBertha = openCrystalCharacterChest(rolled.nextState, 'bertha');
  assert.equal(openBertha.ok, true);
  if (openBertha.ok) {
    assert.equal(openBertha.pickedCharacter, 'Bertha');
    assert.equal(openBertha.nextState.crystalChestCount, 0);
  }
});

test('First Crystal-tier skin belongs to Bertha (tier = crystal), uses image_85b8cff9, and redeems with Đá Quý Crystal', () => {
  const crystalSkin = INITIAL_SKINS.find((s) => s.tier === 'crystal');
  assert.ok(crystalSkin);
  assert.equal(crystalSkin.character, 'Bertha');
  assert.equal(crystalSkin.specialTag, 'crystal');
  assert.equal(crystalSkin.imageUrl, CRYSTAL_FIRST_SKIN_IMAGE);

  const noGems = { ...INITIAL_WALLET, crystalGem: 0, gachaPoints: 5000 };
  const fail = redeemCrystalSkinWithGem(noGems, [], crystalSkin);
  assert.equal(fail.ok, false);

  const withGem = { ...INITIAL_WALLET, crystalGem: 2 };
  const ok = redeemCrystalSkinWithGem(withGem, [], crystalSkin);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.wallet.crystalGem, 1);
    assert.ok(ok.ownedSkinIds.includes(crystalSkin.id));
  }
});

test('sanitizePersistedData preserves Crystal tier, shards, materials, pity, chests, and 4-star pool IDs', () => {
  const raw = {
    skins: INITIAL_SKINS,
    gachaState: {
      wallet: { ...INITIAL_WALLET, crystalShards: 1450, crystalGem: 3 },
      pity4: 0,
      pity5: 0,
      totalRolls: 0,
      ownedSkinIds: [],
      claimedMilestones: [],
      boxPurchaseCounts: {},
      crystalPity: 186,
      crystalTotalRolls: 210,
      crystalChestCount: 2,
      crystalChestPicks: { Gris: 1, Sayuri: 2, InvalidChar: 5 },
      crystalPoolSkinIds: ['skin-ciel-castle', 'skin-a', 'skin-b', 'skin-c'],
      crystalMaterials: { crystal_resin: 4, equip_core: 2 },
    },
  };

  const sanitized = sanitizePersistedData(raw);
  assert.equal(sanitized.gachaState.wallet.crystalShards, 1450);
  assert.equal(sanitized.gachaState.wallet.crystalGem, 3);
  assert.equal(sanitized.gachaState.crystalPity, 186);
  assert.equal(sanitized.gachaState.crystalChestCount, 2);
  assert.deepEqual(sanitized.gachaState.crystalChestPicks, { Gris: 1, Sayuri: 2 });
  assert.deepEqual(sanitized.gachaState.crystalMaterials, { crystal_resin: 4, equip_core: 2 });
  assert.equal(sanitized.gachaState.crystalPoolSkinIds?.length, 4);
  const firstCrystal = sanitized.skins.find((s) => s.id === 'skin-crystal-moonlit-reverie');
  assert.equal(firstCrystal?.character, 'Bertha');
  assert.equal(firstCrystal?.tier, 'crystal');
  assert.equal(firstCrystal?.specialTag, 'crystal');
  assert.equal(firstCrystal?.crystalGemCost, 1);
});
