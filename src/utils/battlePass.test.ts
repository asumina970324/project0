import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addBattlePassExp,
  applyEffectPackToSkin,
  BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS,
  BATTLE_PASS_DEFAULT_PLUS_PRICE,
  BATTLE_PASS_DEFAULT_PRICE,
  BATTLE_PASS_MAX_LEVEL,
  buyBattlePassLevels,
  claimAllBattlePassRewards,
  claimBattlePassSlot,
  completeBattlePassMission,
  computeBattlePassTotals,
  computeNextVersionRange,
  createDefaultBattlePassSeason,
  createDefaultBattlePassUserState,
  openCharacterChest,
  openOdoramentaChest,
  openResourceChest,
  openWeaponChest,
  removeEffectFromSkin,
  unlockBattlePassSeason,
} from './battlePass';
import { Wallet } from '../types';

function makeWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
    stoneNormal: 3000,
    stoneStar: 0,
    ticketNormal: 0,
    ticketLimit: 0,
    gachaPoints: 0,
    stonePurple: 0,
    crystalGem: 0,
    crystalShards: 0,
    ...overrides,
  };
}

test('default Battle Pass season matches exact 80-level reward specification with Lv 50 skin and 4★/5★ chests', () => {
  const season = createDefaultBattlePassSeason('skin-featured-1', 1, '1.0 – 1.1');
  const totals = computeBattlePassTotals(season);

  assert.equal(season.unlockPriceNormalStones, 1600);
  assert.equal(season.plusPriceNormalStones, BATTLE_PASS_DEFAULT_PLUS_PRICE);
  assert.equal(season.plusBonusLevels, BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS);
  assert.equal(season.versionRange, '1.0 – 1.1');
  assert.equal(totals.totalLevels, BATTLE_PASS_MAX_LEVEL);
  assert.equal(totals.refundNormalStones, 800);
  assert.equal(totals.paidGems, 480);
  assert.equal(totals.freeStandardTickets, 4);
  assert.equal(totals.paidLimitTickets, 6);
  assert.equal(totals.skinCount, 1);
  assert.equal(totals.effectPackCount, 1);
  assert.equal(totals.odoramentaChestCount, 2);

  // Verify exact milestone levels
  assert.equal(season.levels.find((s) => s.level === 1)?.paid.kind, 'resource_chest');
  assert.equal(season.levels.find((s) => s.level === 30)?.paid.kind, 'weapon_chest_4');
  assert.equal(season.levels.find((s) => s.level === 40)?.paid.kind, 'effect_pack');
  assert.equal(season.levels.find((s) => s.level === 50)?.paid.kind, 'skin');
  assert.equal(season.levels.find((s) => s.level === 60)?.paid.kind, 'character_chest');
  assert.equal(season.levels.find((s) => s.level === 70)?.paid.kind, 'weapon_chest_5');
  assert.equal(season.levels.find((s) => s.level === 80)?.paid.kind, 'resource_chest');
});

test('computeNextVersionRange advances by 2 versions per season', () => {
  const s1 = createDefaultBattlePassSeason('skin-1', 1, '1.0 – 1.1');
  assert.deepEqual(computeNextVersionRange([s1]), {
    seasonNumber: 2,
    versionRange: '1.2 – 1.3',
  });
  const s2 = createDefaultBattlePassSeason('skin-2', 2, '1.2 – 1.3');
  assert.deepEqual(computeNextVersionRange([s1, s2]), {
    seasonNumber: 3,
    versionRange: '1.4 – 1.5',
  });
});

test('unlocking, leveling to 80, and claiming all rewards grants exact totals and isolates character orb tickets into inventory', () => {
  const season = createDefaultBattlePassSeason('skin-bp-1', 1, '1.0 – 1.1');
  const startWallet = makeWallet({ stoneNormal: 2000, ticketLimit: 5, ticketNormal: 2 });
  let state = createDefaultBattlePassUserState();

  const unlocked = unlockBattlePassSeason({ season, wallet: startWallet, state });
  assert.equal(unlocked.ok, true);
  assert.equal(unlocked.wallet.stoneNormal, 2000 - BATTLE_PASS_DEFAULT_PRICE);

  // Reach Lv 80 via EXP
  const prog = unlocked.state.progressBySeason[season.id];
  const maxed = addBattlePassExp(prog, 8000, season.expPerLevel);
  assert.equal(maxed.level, 80);
  state = {
    ...unlocked.state,
    progressBySeason: { ...unlocked.state.progressBySeason, [season.id]: maxed },
  };

  const claimed = claimAllBattlePassRewards({
    season,
    wallet: unlocked.wallet,
    ownedSkinIds: [],
    state,
  });

  // Refund 800 Đá Thường back into wallet (2000 - 1600 + 800 = 1200)
  assert.equal(claimed.wallet.stoneNormal, 1200);
  // 480 Ngọc (stoneStar)
  assert.equal(claimed.wallet.stoneStar, 480);
  // Orb tickets stay strictly inside BP inventory (not mixed with skin gacha wallet tickets)
  assert.equal(claimed.state.inventory.standardTickets, 4);
  assert.equal(claimed.state.inventory.limitedTickets, 6);
  // Skin gacha tickets increased only by ticket_skin rewards (5 free + 2 paid at Lv 20 = 7)
  assert.equal(claimed.wallet.ticketLimit, 5 + 7);
  // 1 Skin unlocked, 1 Effect Pack, 4★/5★ weapon chests, 1 char chest, 2 resource chests
  assert.deepEqual(claimed.ownedSkinIds, ['skin-bp-1']);
  assert.equal(claimed.state.inventory.effectPacks.length, 1);
  assert.equal(claimed.state.inventory.weaponChests4, 1);
  assert.equal(claimed.state.inventory.weaponChests5, 1);
  assert.equal(claimed.state.inventory.characterChests, 1);
  assert.equal(claimed.state.inventory.resourceChests, 2);
  assert.equal(claimed.state.inventory.odoramentaChests, 0);
});

test('Plus unlock grants bonus levels, instant resource chest, and +200 normal stones', () => {
  const season = createDefaultBattlePassSeason('skin-bp-1', 1, '1.0 – 1.1');
  const startWallet = makeWallet({ stoneNormal: 3000 });
  const state = createDefaultBattlePassUserState();

  const plusUnlocked = unlockBattlePassSeason({
    season,
    wallet: startWallet,
    state,
    tier: 'plus',
  });
  assert.equal(plusUnlocked.ok, true);
  assert.equal(plusUnlocked.wallet.stoneNormal, 3000 - BATTLE_PASS_DEFAULT_PLUS_PRICE + 200);
  assert.equal(plusUnlocked.state.progressBySeason[season.id].unlocked, true);
  assert.equal(
    plusUnlocked.state.progressBySeason[season.id].level,
    1 + BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS
  );
  assert.equal(plusUnlocked.state.inventory.resourceChests, 1);
});

test('cannot claim paid reward while locked or double-claim rewards', () => {
  const season = createDefaultBattlePassSeason('skin-bp-1', 1, '1.0 – 1.1');
  const wallet = makeWallet({ stoneNormal: 100 });
  const state = createDefaultBattlePassUserState();

  const failUnlock = unlockBattlePassSeason({ season, wallet, state });
  assert.equal(failUnlock.ok, false);

  const failPaid = claimBattlePassSlot({
    season,
    level: 1,
    track: 'paid',
    wallet,
    ownedSkinIds: [],
    state,
  });
  assert.equal(failPaid.ok, false);

  const okFree = claimBattlePassSlot({
    season,
    level: 1,
    track: 'free',
    wallet,
    ownedSkinIds: [],
    state,
  });
  assert.equal(okFree.ok, true);

  const dupFree = claimBattlePassSlot({
    season,
    level: 1,
    track: 'free',
    wallet: okFree.wallet,
    ownedSkinIds: okFree.ownedSkinIds,
    state: okFree.state,
  });
  assert.equal(dupFree.ok, false);
});

test('missions, buy levels, all chest types, and skin effect packs work cleanly', () => {
  const season = createDefaultBattlePassSeason('skin-bp-1', 1, '1.0 – 1.1');
  let wallet = makeWallet({ stoneNormal: 5000 });
  let state = createDefaultBattlePassUserState();

  const m = completeBattlePassMission({
    season,
    missionId: season.missions[0].id,
    state,
  });
  assert.equal(m.ok, true);
  assert.equal(m.state.progressBySeason[season.id].level, 2);
  state = m.state;

  const bought = buyBattlePassLevels({ season, levelsToBuy: 5, wallet, state });
  assert.equal(bought.ok, true);
  assert.equal(bought.state.progressBySeason[season.id].level, 7);
  wallet = bought.wallet;
  state = bought.state;

  // Seed chests & effect pack in inventory
  state = {
    ...state,
    inventory: {
      ...state.inventory,
      odoramentaChests: 1,
      weaponChests4: 1,
      weaponChests5: 1,
      characterChests: 1,
      resourceChests: 2,
      effectPacks: [season.effectPack],
    },
  };

  const legacyChest = openOdoramentaChest({ state, weaponId: 'weapon-solar-1' });
  assert.equal(legacyChest.ok, true);
  assert.equal(legacyChest.state.inventory.odoramentaChests, 0);
  assert.deepEqual(legacyChest.state.inventory.ownedOdoramentaIds, ['weapon-solar-1']);

  const w4 = openWeaponChest({ state: legacyChest.state, rarity: 4, weaponId: 'w-4-a' });
  assert.equal(w4.ok, true);
  assert.equal(w4.state.inventory.weaponChests4, 0);
  assert.equal(w4.state.inventory.ownedOdoramentaIds.includes('w-4-a'), true);

  const w5 = openWeaponChest({ state: w4.state, rarity: 5, weaponId: 'w-5-a' });
  assert.equal(w5.ok, true);
  assert.equal(w5.state.inventory.weaponChests5, 0);
  assert.equal(w5.state.inventory.ownedOdoramentaIds.includes('w-5-a'), true);

  const ch = openCharacterChest({ state: w5.state, charName: 'Aurelia' });
  assert.equal(ch.ok, true);
  assert.equal(ch.state.inventory.characterChests, 0);
  assert.deepEqual(ch.state.inventory.ownedCharacterIds, ['Aurelia']);

  const res1 = openResourceChest({
    state: ch.state,
    wallet,
    choice: 'stone_star_80',
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.wallet.stoneStar, 80);
  assert.equal(res1.state.inventory.resourceChests, 1);

  const res2 = openResourceChest({
    state: res1.state,
    wallet: res1.wallet,
    choice: 'ticket_limit_2',
  });
  assert.equal(res2.ok, true);
  assert.equal(res2.state.inventory.limitedTickets, 2);
  assert.equal(res2.state.inventory.resourceChests, 0);

  const fx = applyEffectPackToSkin({
    state: res2.state,
    effectPackId: season.effectPack.id,
    skinId: 'skin-bp-1',
  });
  assert.equal(fx.ok, true);
  assert.equal(fx.state.inventory.appliedEffectsBySkinId['skin-bp-1'], season.effectPack.id);

  const removed = removeEffectFromSkin(fx.state, 'skin-bp-1');
  assert.equal(removed.inventory.appliedEffectsBySkinId['skin-bp-1'], undefined);
});
