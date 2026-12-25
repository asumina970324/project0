import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultData,
  moveSkinByStep,
  reorderSkinsById,
  sanitizePersistedData,
  syncSkinWithBanners,
  upsertCharacterProfile,
} from './persistence';

test('sanitizePersistedData preserves custom skins, characters, combos, and strips non-gacha banner fields', () => {
  const defaults = createDefaultData();
  const customSkin = {
    ...defaults.skins[0],
    id: 'skin-custom-1',
    name: 'Test Skin Custom',
    acquisitionType: 'normal' as const,
    priceCurrency: 'stone_normal' as const,
    priceAmount: 0,
    bannerId: 'banner-heartful-limit',
    gachaPointCost: 999,
  };
  const customGacha = {
    ...defaults.skins[0],
    id: 'skin-custom-gacha',
    name: 'Gacha Test',
    acquisitionType: 'gacha' as const,
    bannerId: 'banner-heartful-limit',
    gachaPointCost: 888,
  };

  const sanitized = sanitizePersistedData({
    ...defaults,
    skins: [customSkin, customGacha, ...defaults.skins],
    banners: [
      {
        ...defaults.banners[0],
        featuredSkinIds: [customSkin.id, customGacha.id],
      },
    ],
    updatedAt: 123456,
  });

  const norm = sanitized.skins.find((s) => s.id === 'skin-custom-1')!;
  assert.equal(norm.bannerId, undefined);
  assert.equal(norm.gachaPointCost, undefined);
  assert.equal(norm.priceAmount, 0);

  assert.ok(sanitized.banners[0].featuredSkinIds.includes('skin-custom-gacha'));
  assert.ok(!sanitized.banners[0].featuredSkinIds.includes('skin-custom-1'));
  assert.ok(Array.isArray(sanitized.weapons) && sanitized.weapons.length >= 1);
  assert.equal(sanitized.updatedAt, 123456);
});

test('syncSkinWithBanners adds converted gacha skin to banner and removes non-gacha skin', () => {
  const defaults = createDefaultData();
  const normalSkin = { ...defaults.skins[3] };

  const promoted = {
    ...normalSkin,
    acquisitionType: 'gacha' as const,
    bannerId: defaults.banners[0].id,
    gachaPointCost: 500,
  };
  const afterPromote = syncSkinWithBanners(defaults.banners, promoted);
  assert.ok(afterPromote[0].featuredSkinIds.includes(normalSkin.id));

  const demoted = {
    ...promoted,
    acquisitionType: 'free' as const,
    bannerId: undefined,
    gachaPointCost: undefined,
  };
  const afterDemote = syncSkinWithBanners(afterPromote, demoted);
  assert.ok(!afterDemote[0].featuredSkinIds.includes(normalSkin.id));
});

test('upsertCharacterProfile updates existing character in-place and cascades rename to skins and signature weapons', () => {
  const defaults = createDefaultData();
  const target = {
    ...defaults.characters[0],
    name: 'Genevieve Prime',
    title: 'Nữ Hoàng Ánh Sao',
  };

  const result = upsertCharacterProfile(
    defaults.characters,
    defaults.skins,
    target,
    'Genevieve',
    defaults.weapons
  );

  assert.equal(result.characters.length, defaults.characters.length);
  assert.ok(result.characters.some((c) => c.name === 'Genevieve Prime' && c.title === 'Nữ Hoàng Ánh Sao'));
  assert.ok(!result.characters.some((c) => c.name === 'Genevieve'));
  assert.ok(result.skins.some((s) => s.id === 'skin-genevieve-carousel' && s.character === 'Genevieve Prime'));
  assert.ok(result.weapons.some((w) => w.signatureCharacter === 'Genevieve Prime'));
});

test('reorderSkinsById moves dragged skin to target slot without losing items', () => {
  const defaults = createDefaultData();
  const ids = defaults.skins.map((s) => s.id);
  const reordered = reorderSkinsById(defaults.skins, ids[3], ids[0]);

  assert.equal(reordered.length, defaults.skins.length);
  assert.equal(reordered[0].id, ids[3]);
  assert.equal(reordered[1].id, ids[0]);
  assert.equal(reordered[2].id, ids[1]);
  assert.equal(reordered[3].id, ids[2]);

  const unchanged = reorderSkinsById(defaults.skins, ids[1], ids[1]);
  assert.deepEqual(unchanged.map((s) => s.id), ids);
});

test('moveSkinByStep shifts skin up or down and respects list bounds', () => {
  const defaults = createDefaultData();
  const ids = defaults.skins.map((s) => s.id);

  const movedUp = moveSkinByStep(defaults.skins, ids[2], -1);
  assert.equal(movedUp[1].id, ids[2]);
  assert.equal(movedUp[2].id, ids[1]);

  const atTop = moveSkinByStep(defaults.skins, ids[0], -1);
  assert.deepEqual(atTop.map((s) => s.id), ids);

  const atBottom = moveSkinByStep(defaults.skins, ids[ids.length - 1], 1);
  assert.deepEqual(atBottom.map((s) => s.id), ids);
});

import { removeBannerAndReassign } from './persistence';

test('removeBannerAndReassign keeps last banner intact and reassigns linked skins/news when deleting extra banner', () => {
  const defaults = createDefaultData();
  const singleResult = removeBannerAndReassign(
    defaults.banners,
    defaults.skins,
    defaults.newsSlides,
    defaults.banners[0].id
  );
  assert.equal(singleResult.removed, false);
  assert.equal(singleResult.banners.length, 1);

  const secondBanner = {
    ...defaults.banners[0],
    id: 'banner-gacha-2',
    title: 'Banner Mới 2.5',
    featuredSkinIds: [defaults.skins[0].id],
  };
  const skinsWithSecond = defaults.skins.map((s, idx) =>
    idx === 0 ? { ...s, bannerId: 'banner-gacha-2' } : s
  );
  const newsWithSecond = defaults.newsSlides.map((n, idx) =>
    idx === 0 ? { ...n, targetBannerId: 'banner-gacha-2' } : n
  );

  const deleted = removeBannerAndReassign(
    [...defaults.banners, secondBanner],
    skinsWithSecond,
    newsWithSecond,
    'banner-gacha-2'
  );
  assert.equal(deleted.removed, true);
  assert.equal(deleted.banners.length, 1);
  assert.equal(deleted.skins[0].bannerId, defaults.banners[0].id);
  assert.equal(deleted.newsSlides[0].targetBannerId, defaults.banners[0].id);
  assert.deepEqual(deleted.affectedSkinIds, [defaults.skins[0].id]);
  assert.deepEqual(deleted.affectedNewsIds, [defaults.newsSlides[0].id]);
});

test('sanitizePersistedData injects Lonny & Manday on legacy saves and preserves user duo portraits and elements', () => {
  const defaults = createDefaultData();
  const legacyCharacters = defaults.characters.filter((c) => c.name !== 'Lonny & Manday');
  const hydrated = sanitizePersistedData({
    ...defaults,
    characters: legacyCharacters,
  });
  const injected = hydrated.characters.find((c) => c.name === 'Lonny & Manday');
  assert.ok(injected);
  assert.equal(injected.characterKind, 'duo');
  assert.equal(injected.combatRoleKey, 'summoner');
  assert.equal(injected.duoPartners?.length, 2);

  // User customizes duo cover, partner avatar & element -> sanitize preserves them
  const customized = sanitizePersistedData({
    ...hydrated,
    characters: hydrated.characters.map((c) =>
      c.name === 'Lonny & Manday'
        ? {
            ...c,
            avatarUrl: 'https://example.com/duo-cover.png',
            duoPartners: [
              { name: 'Lonny', elementKey: 'fire', avatarUrl: 'https://example.com/lonny.png' },
              { name: 'Manday', elementKey: 'water', avatarUrl: 'https://example.com/manday.png' },
            ],
          }
        : c
    ),
  });
  const preserved = customized.characters.find((c) => c.name === 'Lonny & Manday')!;
  assert.equal(preserved.avatarUrl, 'https://example.com/duo-cover.png');
  assert.equal(preserved.duoPartners?.[0].elementKey, 'fire');
  assert.equal(preserved.duoPartners?.[0].avatarUrl, 'https://example.com/lonny.png');
  assert.equal(preserved.duoPartners?.[1].elementKey, 'water');
  assert.equal(preserved.duoPartners?.[1].avatarUrl, 'https://example.com/manday.png');
});

import { resolveHydratedStartupState } from './persistence';

test('resolveHydratedStartupState hydrates static snapshot on static host and preserves visitor gacha wallet', () => {
  const defaults = createDefaultData();
  const staticSnap = {
    ...defaults,
    skins: [
      ...defaults.skins,
      { ...defaults.skins[0], id: 'skin-new-from-snapshot', name: 'Snapshot Exclusive' },
    ],
    updatedAt: 2000,
  };

  // Fresh browser on Vercel (no serverData, no idb, no ls)
  const fresh = resolveHydratedStartupState({
    serverData: null,
    idbData: null,
    lsData: null,
    staticSnapshot: staticSnap,
    appliedSnapshotTs: 0,
    lastCloudSyncedAt: 0,
  });
  assert.ok(fresh.data?.skins.some((s) => s.id === 'skin-new-from-snapshot'));
  assert.equal(fresh.appliedSnapshotTsToRecord, 2000);
  assert.equal(fresh.shouldSaveIdb, true);
  assert.equal(fresh.shouldSaveLs, true);
  assert.equal(fresh.shouldSaveServer, false);

  // Existing visitor browser with personal gacha rolls & old seed catalog
  const visitorOld = {
    ...defaults,
    gachaState: {
      ...defaults.gachaState,
      totalRolls: 42,
      ownedSkinIds: [defaults.skins[0].id],
    },
    updatedAt: 1500,
  };
  const upgraded = resolveHydratedStartupState({
    serverData: null,
    idbData: visitorOld,
    lsData: null,
    staticSnapshot: staticSnap,
    appliedSnapshotTs: 0,
    lastCloudSyncedAt: 0,
  });
  assert.ok(upgraded.data?.skins.some((s) => s.id === 'skin-new-from-snapshot'));
  assert.equal(upgraded.data?.gachaState.totalRolls, 42);
  assert.equal(upgraded.appliedSnapshotTsToRecord, 2000);

  // Newer cloud sync already happened -> must NOT overwrite with older static snapshot
  const cloudNewer = resolveHydratedStartupState({
    serverData: null,
    idbData: visitorOld,
    lsData: null,
    staticSnapshot: staticSnap,
    appliedSnapshotTs: 0,
    lastCloudSyncedAt: 5000,
  });
  assert.equal(cloudNewer.data?.skins.some((s) => s.id === 'skin-new-from-snapshot'), false);
  assert.equal(cloudNewer.appliedSnapshotTsToRecord, null);

  // Unsaved local Admin edits present -> must NOT overwrite
  const dirtyLocal = { ...visitorOld, dirtyLocalKeys: ['skin:custom'] };
  const preservedDirty = resolveHydratedStartupState({
    serverData: null,
    idbData: dirtyLocal,
    lsData: null,
    staticSnapshot: staticSnap,
    appliedSnapshotTs: 0,
    lastCloudSyncedAt: 0,
  });
  assert.equal(preservedDirty.data?.dirtyLocalKeys?.[0], 'skin:custom');
  assert.equal(preservedDirty.appliedSnapshotTsToRecord, null);

  // Dev server present -> serverData wins over static snapshot
  const devData = { ...defaults, updatedAt: 1000 };
  const devRes = resolveHydratedStartupState({
    serverData: devData,
    idbData: null,
    lsData: null,
    staticSnapshot: staticSnap,
    appliedSnapshotTs: 0,
    lastCloudSyncedAt: 0,
  });
  assert.equal(devRes.data?.skins.some((s) => s.id === 'skin-new-from-snapshot'), false);
});

import { getBundledStaticSnapshot } from './persistence';

test('getBundledStaticSnapshot contains full latest catalog with static media URLs only', () => {
  const bundled = getBundledStaticSnapshot();
  assert.equal(bundled.skins.length, 69);
  assert.equal(bundled.characters.length, 88);
  assert.equal(bundled.weapons.length, 24);
  assert.equal(bundled.plotArcs?.length, 3);
  assert.equal(bundled.plotNodes?.length, 72);
  const gris = bundled.characters.find((c) => c.name.toLowerCase() === 'gris');
  assert.ok(gris?.kit);
  const crystalSkin = bundled.skins.find((s) => s.specialTag === 'crystal');
  assert.ok(crystalSkin);
  assert.equal(JSON.stringify(bundled).includes('data:image/'), false);
});


