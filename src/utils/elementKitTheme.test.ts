import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CRYSTAL_CHEST_CHARACTER_NAMES,
  INITIAL_BANNERS,
  INITIAL_SKINS,
  INITIAL_WALLET,
} from '../data/seedData';
import { ElementKey, Skin } from '../types';
import {
  ELEMENT_KIT_THEME,
  getElementKitTheme,
  pickNextRandomCrystalSkinIndex,
  resolveCrystalChestCharacters,
} from './elementKitTheme';
import { GachaState, openCrystalCharacterChest } from './gachaEngine';
import { sanitizePersistedData, syncSkinWithBanners } from './persistence';

test('getElementKitTheme covers all 7 elements with subtle distinct palettes', () => {
  const allElements: ElementKey[] = [
    'fire',
    'water',
    'nature',
    'ice',
    'quantum',
    'earth',
    'lightning',
  ];
  const seenAccents = new Set<string>();
  for (const el of allElements) {
    const theme = getElementKitTheme(el);
    assert.equal(theme.key, el);
    assert.ok(theme.headerGradient.length > 0);
    assert.ok(theme.archBgFrom.startsWith('#'));
    assert.ok(theme.archBgMid.startsWith('#'));
    assert.ok(theme.archBgTo.startsWith('#'));
    seenAccents.add(theme.archBgTo);
  }
  assert.equal(seenAccents.size, 7);
  assert.equal(getElementKitTheme(null).key, ELEMENT_KIT_THEME.quantum.key);
});

test('pickNextRandomCrystalSkinIndex handles 0/1 items and never repeats immediately when count > 1', () => {
  assert.equal(pickNextRandomCrystalSkinIndex(0, 0), 0);
  assert.equal(pickNextRandomCrystalSkinIndex(1, 0), 0);
  for (let current = 0; current < 4; current += 1) {
    for (const r of [0, 0.2, 0.5, 0.8, 0.999]) {
      const next = pickNextRandomCrystalSkinIndex(4, current, () => r);
      assert.ok(next >= 0 && next < 4);
      assert.notEqual(next, current);
    }
  }
});

test('resolveCrystalChestCharacters prioritizes unique admin picks and falls back to defaults', () => {
  const custom = resolveCrystalChestCharacters(
    ['Lyra', 'lyra', 'Kael', 'Mira', 'Nora'],
    CRYSTAL_CHEST_CHARACTER_NAMES
  );
  assert.deepEqual(custom, ['Lyra', 'Kael', 'Mira', 'Nora']);

  const partial = resolveCrystalChestCharacters(['Lyra', 'Kael'], CRYSTAL_CHEST_CHARACTER_NAMES);
  assert.equal(partial.length, 4);
  assert.equal(partial[0], 'Lyra');
  assert.equal(partial[1], 'Kael');
  assert.ok(partial.includes('Gris'));
});

test('syncSkinWithBanners skips and strips Crystal skins from regular gacha banners', () => {
  const crystalSkin: Skin = {
    id: 'skin-crystal-test',
    name: 'Crystal Test',
    character: 'Bertha',
    theme: 'Crystal',
    tier: 'crystal',
    acquisitionType: 'gacha',
    priceAmount: 1,
    priceCurrency: 'crystal_gem',
    bannerId: 'banner-crystal-permanent',
    specialTag: 'crystal',
    crystalGemCost: 1,
    imageUrl: '/assets/aistudio/image_85b8cff9.png',
    tagline: 'test',
    description: 'test',
    releaseDate: '2026-12-26',
  };

  const dirtyBanners = INITIAL_BANNERS.map((b, i) =>
    i === 0
      ? { ...b, featuredSkinIds: [...b.featuredSkinIds, crystalSkin.id] }
      : b
  );
  const synced = syncSkinWithBanners(dirtyBanners, crystalSkin);
  for (const banner of synced) {
    assert.ok(!banner.featuredSkinIds.includes(crystalSkin.id));
  }
});

test('sanitizePersistedData keeps Crystal skin bannerId pinned to banner-crystal-permanent', () => {
  const newCrystal: Skin = {
    id: 'skin-crystal-new',
    name: 'New Crystal',
    character: 'Sayuri',
    theme: 'Crystal',
    tier: 'crystal',
    acquisitionType: 'gacha',
    priceAmount: 1,
    priceCurrency: 'crystal_gem',
    bannerId: INITIAL_BANNERS[0]?.id || 'banner-heartful-limit',
    specialTag: 'crystal',
    crystalGemCost: 1,
    imageUrl: '/assets/aistudio/image_85b8cff9.png',
    tagline: 'test',
    description: 'test',
    releaseDate: '2026-12-26',
  };
  const sanitized = sanitizePersistedData({
    skins: [...INITIAL_SKINS, newCrystal],
    banners: INITIAL_BANNERS,
    gachaState: {
      wallet: { ...INITIAL_WALLET },
      pity4: 0,
      pity5: 0,
      totalRolls: 0,
      ownedSkinIds: [],
      claimedMilestones: [],
      boxPurchaseCounts: {},
    },
  });
  const found = sanitized.skins.find((s) => s.id === 'skin-crystal-new');
  assert.ok(found);
  assert.equal(found.bannerId, 'banner-crystal-permanent');
  assert.equal(found.specialTag, 'crystal');
  assert.equal(found.priceCurrency, 'crystal_gem');
  for (const banner of sanitized.banners) {
    assert.ok(!banner.featuredSkinIds.includes('skin-crystal-new'));
  }
});

test('openCrystalCharacterChest accepts admin-configured characters and rejects unlisted ones', () => {
  const state: GachaState = {
    wallet: { ...INITIAL_WALLET },
    pity4: 0,
    pity5: 0,
    totalRolls: 0,
    ownedSkinIds: [],
    claimedMilestones: [],
    boxPurchaseCounts: {},
    crystalChestCount: 1,
    crystalChestPicks: {},
    crystalChestCharacters: ['Lyra', 'Kael', 'Mira', 'Nora'],
  };
  const ok = openCrystalCharacterChest(state, 'kael');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.pickedCharacter, 'Kael');
    assert.equal(ok.nextState.crystalChestCount, 0);
  }
  const fail = openCrystalCharacterChest(state, 'Bertha');
  assert.equal(fail.ok, false);
});

test('sanitizePersistedData auto-heals legacy Firestore Crystal skins and strips them from old banners', () => {
  const legacyCrystal: Skin = {
    id: 'skin-custom-legacy-moonlit',
    name: 'Crystal: Moonlit Slumber',
    character: 'Bertha',
    theme: 'Crystal',
    tier: 5,
    acquisitionType: 'gacha',
    priceAmount: 1,
    priceCurrency: 'gacha_points',
    gachaPointCost: 999,
    bannerId: INITIAL_BANNERS[0]?.id || 'banner-heartful-limit',
    imageUrl: '/assets/aistudio/image_85b8cff9.png',
    tagline: 'legacy',
    description: 'legacy',
    releaseDate: '2026-12-25',
  };
  const dirtyBanners = INITIAL_BANNERS.map((b, idx) =>
    idx === 0
      ? { ...b, featuredSkinIds: [...b.featuredSkinIds, legacyCrystal.id] }
      : b
  );
  const sanitized = sanitizePersistedData({
    skins: [...INITIAL_SKINS, legacyCrystal],
    banners: dirtyBanners,
    gachaState: {
      wallet: { ...INITIAL_WALLET },
      pity4: 0,
      pity5: 0,
      totalRolls: 0,
      ownedSkinIds: [],
      claimedMilestones: [],
      boxPurchaseCounts: {},
    },
  });
  const healed = sanitized.skins.find((s) => s.id === 'skin-custom-legacy-moonlit');
  assert.ok(healed);
  assert.equal(healed.tier, 'crystal');
  assert.equal(healed.specialTag, 'crystal');
  assert.equal(healed.bannerId, 'banner-crystal-permanent');
  assert.equal(healed.priceCurrency, 'crystal_gem');
  assert.equal(healed.gachaPointCost, undefined);
  assert.equal(healed.crystalGemCost, 1);
  for (const banner of sanitized.banners) {
    assert.ok(!banner.featuredSkinIds.includes('skin-custom-legacy-moonlit'));
  }
});
