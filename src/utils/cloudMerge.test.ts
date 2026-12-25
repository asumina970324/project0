import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSubmissionId,
  buildWorkspaceTransferBundle,
  canonicalizeCloudPayloadSignature,
  chunkItemsByByteAndCount,
  createSessionSeenCloudState,
  filterUnsubmittedDiffsAgainstPendingSubmissions,
  findChangedBanners,
  findUnsubmittedLocalDiffs,
  LocalSeedBaseline,
  makeDirtyEntityKey,
  mergeImportedTransferBundle,
  mergeSubmissionsLists,
  mergeWorkspaceStateFromCloud,
  parseWorkspaceTransferBundle,
  shouldRefreshWorkspaceCollections,
  shouldSkipCloudWrite,
  summarizePendingSubmissionsByAuthor,
  summarizeSeedBaseline,
} from './cloudMerge';
import { buildCharacterCloudPayload, toSafeDocId } from './cloudPayload';
import { CharacterProfile, GachaBanner, Skin, WeaponProfile, WorkspaceSubmission } from '../types';

const makeSkin = (overrides: Partial<Skin> = {}): Skin => ({
  id: 'skin-1',
  name: 'Ánh Trăng Đỏ',
  character: 'Genevieve',
  theme: 'Lễ Hội',
  tier: 5,
  acquisitionType: 'gacha',
  priceAmount: 999,
  priceCurrency: 'gacha_points',
  gachaPointCost: 999,
  bannerId: 'banner-1',
  imageUrl: 'https://example.com/skin1.png',
  tagline: 'Tagline',
  description: 'Desc',
  releaseDate: '2026-12-01',
  ...overrides,
});

const makeChar = (overrides: Partial<CharacterProfile> = {}): CharacterProfile => ({
  name: 'Genevieve',
  title: 'Nàng Thơ',
  rarity: 5,
  element: 'Gió',
  elementKey: 'quantum',
  role: 'Hỗ Trợ',
  combatRoleKey: 'supporter',
  faction: 'Aurelle',
  cv: 'CV',
  birthday: '01/01',
  avatarUrl: 'https://example.com/char.png',
  bio: 'Bio',
  ...overrides,
});

const makeWeapon = (overrides: Partial<WeaponProfile> = {}): WeaponProfile => ({
  id: 'wp-1',
  name: 'Trượng Ánh Sao',
  rarity: 5,
  weaponType: 'Trượng Pha Lê',
  elementKey: 'quantum',
  signatureCharacter: 'Genevieve',
  versionAdded: '1.0',
  imageUrl: 'https://example.com/wp1.png',
  stats: [{ label: 'ATK Cơ Bản', value: '608' }],
  passiveName: 'Khúc Khải Hoàn',
  passiveDescription: 'Tăng hồi năng lượng.',
  ...overrides,
});

const baseSeed: LocalSeedBaseline = {
  skins: [makeSkin()],
  characters: [makeChar()],
  weapons: [makeWeapon()],
  combos: [],
  banners: [],
  newsSlides: [],
};

test('findUnsubmittedLocalDiffs detects new custom skins, weapons, combatRoleKey, E6, and bond edits while ignoring untouched seed data', () => {
  const customSkin = makeSkin({ id: 'skin-custom-123', name: 'Skin Bạn Bè Up' });
  const customWeapon = makeWeapon({ id: 'wp-custom-9', name: 'Kiếm Mới' });
  const editedChar = makeChar({
    combatRoleKey: 'speeder',
    versionAdded: '1.1',
    e6ImageUrl: 'data:image/webp;base64,AAA',
    bonds: [{ targetName: 'Sera', relation: 'Tri kỷ', note: 'Cùng đoàn' }],
  });

  const localData: LocalSeedBaseline = {
    ...baseSeed,
    skins: [makeSkin(), customSkin],
    weapons: [makeWeapon(), customWeapon],
    characters: [editedChar],
  };

  // Cloud still only has base seed
  const diffs = findUnsubmittedLocalDiffs(localData, baseSeed, baseSeed);
  assert.equal(diffs.skins.length, 1);
  assert.equal(diffs.skins[0].id, 'skin-custom-123');
  assert.equal(diffs.weapons.length, 1);
  assert.equal(diffs.weapons[0].id, 'wp-custom-9');
  assert.equal(diffs.characters.length, 1);
  assert.equal(diffs.characters[0].name, 'Genevieve');
  assert.equal(diffs.totalCount, 3);
});

test('findUnsubmittedLocalDiffs respects dirtyKeys when cloud has newer edits for untouched items', () => {
  const cloudNewerSkin = makeSkin({ name: 'Bản QTV Mới Hơn' });
  const cloudData: LocalSeedBaseline = {
    ...baseSeed,
    skins: [cloudNewerSkin],
  };
  const localEditedCustom = makeSkin({ id: 'skin-custom-local', name: 'Skin Chờ Gửi' });
  const localData: LocalSeedBaseline = {
    ...baseSeed,
    skins: [makeSkin(), localEditedCustom],
  };

  const diffs = findUnsubmittedLocalDiffs(localData, cloudData, baseSeed, [
    makeDirtyEntityKey('skin', 'skin-custom-local'),
  ]);
  assert.equal(diffs.skins.length, 1);
  assert.equal(diffs.skins[0].id, 'skin-custom-local');
  assert.equal(diffs.totalCount, 1);
});

test('findUnsubmittedLocalDiffs skips seed items intentionally deleted on cloud if unchanged locally', () => {
  const cloudDeletedSeed: LocalSeedBaseline = {
    ...baseSeed,
    skins: [],
  };
  const diffs = findUnsubmittedLocalDiffs(baseSeed, cloudDeletedSeed, baseSeed);
  assert.equal(diffs.skins.length, 0);
  assert.equal(diffs.totalCount, 0);
});

test('mergeWorkspaceStateFromCloud preserves local custom skins/chars/weapons AND local E6/bonds/combatRoleKey/version/teams when cloud copy lacks them', () => {
  const localCustomSkin = makeSkin({ id: 'skin-local-extra', name: 'Skin Riêng 52' });
  const localCustomWeapon = makeWeapon({ id: 'wp-local-extra', name: 'Cung Riêng' });
  const localCustomChar = makeChar({
    name: 'Lyra',
    e6ImageUrl: 'data:image/webp;base64,LYRA_E6',
    bonds: [{ targetName: 'Genevieve', relation: 'Đồng đội' }],
  });
  const localGenevieveWithE6AndBond = makeChar({
    name: 'Genevieve',
    combatRoleKey: 'allrounder',
    versionAdded: '1.1',
    e6ImageUrl: 'data:image/webp;base64,GEN_E6',
    bonds: [{ targetName: 'Lyra', relation: 'Tri kỷ', note: 'Cùng đội' }],
    recommendedTeams: [
      {
        id: 't1',
        name: 'Team Chính',
        slots: [{ characterName: 'Genevieve', role: 'Đa Năng' }],
      },
    ],
  });

  const localData: LocalSeedBaseline = {
    ...baseSeed,
    skins: [makeSkin(), localCustomSkin],
    weapons: [makeWeapon({ combatRoleKey: 'supporter' }), localCustomWeapon],
    characters: [localGenevieveWithE6AndBond, localCustomChar],
  };

  // Cloud only has old Genevieve without E6/bonds/combatRoleKey/version/teams and only 1 skin/weapon
  const cloudPartial: Partial<LocalSeedBaseline> = {
    skins: [makeSkin({ name: 'Ánh Trăng Đỏ (Cloud)' })],
    weapons: [makeWeapon({ name: 'Trượng Ánh Sao (Cloud)', combatRoleKey: undefined })],
    characters: [makeChar({ title: 'Title Mới Từ Cloud', combatRoleKey: undefined })],
  };

  const seen = createSessionSeenCloudState();
  const { merged } = mergeWorkspaceStateFromCloud(localData, cloudPartial, baseSeed, seen);

  assert.equal(merged.skins.length, 2);
  assert.ok(merged.skins.some((s) => s.id === 'skin-local-extra'));
  assert.equal(merged.weapons.length, 2);
  assert.ok(merged.weapons.some((w) => w.id === 'wp-local-extra'));
  assert.equal(merged.weapons.find((w) => w.id === 'wp-1')?.combatRoleKey, 'supporter');
  assert.equal(merged.characters.length, 2);

  const mergedGen = merged.characters.find((c) => c.name === 'Genevieve');
  assert.ok(mergedGen);
  assert.equal(mergedGen.title, 'Title Mới Từ Cloud');
  assert.equal(mergedGen.combatRoleKey, 'allrounder');
  assert.equal(mergedGen.versionAdded, '1.1');
  assert.equal(mergedGen.e6ImageUrl, 'data:image/webp;base64,GEN_E6');
  assert.deepEqual(mergedGen.bonds, [{ targetName: 'Lyra', relation: 'Tri kỷ', note: 'Cùng đội' }]);
  assert.equal(mergedGen.recommendedTeams?.length, 1);

  const mergedLyra = merged.characters.find((c) => c.name === 'Lyra');
  assert.ok(mergedLyra);
  assert.equal(mergedLyra.e6ImageUrl, 'data:image/webp;base64,LYRA_E6');
});

test('mergeWorkspaceStateFromCloud removes items deleted on cloud after being seen in the same session and keeps dirty pending edits', () => {
  const seen = createSessionSeenCloudState();
  const sharedSkin = makeSkin({ id: 'skin-shared', name: 'Shared' });
  const dirtyFriendChar = makeChar({
    name: 'Genevieve',
    e6ImageUrl: 'data:image/webp;base64,FRIEND_E6',
    bonds: [{ targetName: 'Vesper', relation: 'Hợp tác' }],
  });
  const dirtyKey = makeDirtyEntityKey('character', 'Genevieve');

  const firstLocal: LocalSeedBaseline = {
    ...baseSeed,
    skins: [sharedSkin],
    characters: [dirtyFriendChar],
  };

  // Initial sync sees sharedSkin on Cloud; dirtyFriendChar stays protected by dirtyKey
  const r1 = mergeWorkspaceStateFromCloud(
    firstLocal,
    { skins: [sharedSkin], characters: [makeChar()] },
    baseSeed,
    seen,
    [dirtyKey]
  );
  assert.equal(r1.merged.skins.length, 1);
  assert.equal(r1.merged.characters[0].e6ImageUrl, 'data:image/webp;base64,FRIEND_E6');

  // Next Cloud snapshot deletes skin-shared AND approves friend E6/bond
  const r2 = mergeWorkspaceStateFromCloud(
    r1.merged,
    { skins: [], characters: [dirtyFriendChar] },
    baseSeed,
    seen,
    r1.resolvedDirtyKeys
  );
  assert.equal(r2.merged.skins.length, 0);
  assert.equal(r2.resolvedDirtyKeys.length, 0);
});

test('summarizeSeedBaseline and findChangedBanners return accurate counts and minimal banner diffs', () => {
  const b1: GachaBanner = {
    id: 'b1',
    title: 'Banner 1',
    subtitle: 'Sub',
    period: 'V1',
    kind: 'limit',
    featuredSkinIds: ['s1'],
    heroImageUrl: '/b1.png',
    accentFrom: '#111',
    accentTo: '#222',
  };
  const b2: GachaBanner = { ...b1, id: 'b2', featuredSkinIds: ['s2'] };
  const b2Updated: GachaBanner = { ...b2, featuredSkinIds: ['s2', 's3'] };

  const changed = findChangedBanners([b1, b2], [b1, b2Updated]);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].id, 'b2');

  const stats = summarizeSeedBaseline({
    skins: [makeSkin()],
    characters: [
      makeChar({ e6ImageUrl: 'e6.png', bonds: [{ targetName: 'A', relation: 'Bạn' }] }),
      makeChar({ name: 'Char 2' }),
    ],
    weapons: [makeWeapon()],
    combos: [],
    banners: [b1],
    newsSlides: [],
  });
  assert.equal(stats.skinCount, 1);
  assert.equal(stats.charCount, 2);
  assert.equal(stats.weaponCount, 1);
  assert.equal(stats.e6Count, 1);
  assert.equal(stats.bondCharCount, 1);
  assert.equal(stats.totalBondCount, 1);
});

test('chunkItemsByByteAndCount limits both batch count and payload byte size well below Firestore 10 MiB limit', () => {
  const items = [
    { id: '1', bytes: 600_000 },
    { id: '2', bytes: 600_000 },
    { id: '3', bytes: 600_000 },
    { id: '4', bytes: 600_000 },
    { id: '5', bytes: 600_000 },
    { id: '6', bytes: 100_000 },
    { id: '7', bytes: 100_000 },
    { id: '8', bytes: 100_000 },
    { id: '9', bytes: 100_000 },
    { id: '10', bytes: 100_000 },
  ];
  const chunks = chunkItemsByByteAndCount(items, (x) => x.bytes, 4, 2_000_000);
  // 1,2,3 = 1.8M (next 600k would exceed 2M); 4,5 = 1.2M + 6(100k) + 7(100k) = 4 ops -> chunk 2; 8,9,10 -> chunk 3
  assert.equal(chunks.length, 3);
  assert.deepEqual(
    chunks.map((c) => c.map((i) => i.id)),
    [
      ['1', '2', '3'],
      ['4', '5', '6', '7'],
      ['8', '9', '10'],
    ]
  );
});

test('buildSubmissionId returns safe Firestore doc IDs under 128 chars', () => {
  const id = buildSubmissionId('character', 'char-genevieve-123', 'userUidVeryLong123456');
  assert.ok(/^[a-zA-Z0-9_-]{1,128}$/.test(id));
});

test('shouldRefreshWorkspaceCollections skips heavy collection reads when remote updatedAt matches lastSyncedUpdatedAtMs', () => {
  assert.equal(
    shouldRefreshWorkspaceCollections({
      remoteUpdatedAtMs: 1000,
      lastSyncedUpdatedAtMs: 1000,
      localSkinCount: 52,
      localCharCount: 39,
    }),
    false
  );
  assert.equal(
    shouldRefreshWorkspaceCollections({
      remoteUpdatedAtMs: 2000,
      lastSyncedUpdatedAtMs: 1000,
      localSkinCount: 52,
      localCharCount: 39,
    }),
    true
  );
  assert.equal(
    shouldRefreshWorkspaceCollections({
      remoteUpdatedAtMs: 1000,
      lastSyncedUpdatedAtMs: 1000,
      force: true,
      localSkinCount: 52,
      localCharCount: 39,
    }),
    true
  );
  assert.equal(
    shouldRefreshWorkspaceCollections({
      remoteUpdatedAtMs: 1000,
      lastSyncedUpdatedAtMs: 0,
      localSkinCount: 52,
      localCharCount: 39,
    }),
    true
  );
  assert.equal(
    shouldRefreshWorkspaceCollections({
      remoteUpdatedAtMs: 0,
      lastSyncedUpdatedAtMs: 1000,
      localSkinCount: 67,
      localCharCount: 88,
    }),
    false
  );
});

test('canonicalizeCloudPayloadSignature ignores key order, undefined, and volatile metadata while catching real diffs', () => {
  const docA = {
    id: 'plot-1',
    title: 'Chương I',
    summary: 'Tóm tắt',
    keyBeats: ['Beat 1', 'Beat 2'],
    updatedByUid: 'uid-admin',
    updatedAtMs: 1111,
    createdAt: { seconds: 100 },
    updatedAt: { seconds: 200 },
    subtitle: undefined,
  };
  const docB = {
    keyBeats: ['Beat 1', 'Beat 2'],
    summary: 'Tóm tắt',
    title: 'Chương I',
    id: 'plot-1',
    updatedByUid: 'uid-other',
    updatedAtMs: 9999,
  };
  assert.equal(
    canonicalizeCloudPayloadSignature(docA),
    canonicalizeCloudPayloadSignature(docB)
  );

  const docChanged = {
    ...docB,
    keyBeats: ['Beat 1', 'Beat 2', 'Beat 3'],
  };
  assert.notEqual(
    canonicalizeCloudPayloadSignature(docA),
    canonicalizeCloudPayloadSignature(docChanged)
  );
});

test('shouldSkipCloudWrite skips identical existing docs and writes new, changed, or missing-baseline docs', () => {
  const existingIds = new Set(['skin-1', 'skin-2']);
  const baseline = new Map<string, Record<string, unknown>>([
    [
      'skin-1',
      { id: 'skin-1', name: 'Ánh Trăng Đỏ', priceAmount: 1680, updatedByUid: 'old-uid' },
    ],
    [
      'skin-2',
      { id: 'skin-2', name: 'Hoa Tuyết', priceAmount: 1280, updatedByUid: 'old-uid' },
    ],
  ]);

  assert.equal(
    shouldSkipCloudWrite({
      docId: 'skin-1',
      existingIds,
      localPayload: { priceAmount: 1680, name: 'Ánh Trăng Đỏ', id: 'skin-1', updatedByUid: 'new-uid' },
      baselinePayloadById: baseline,
    }),
    true
  );
  assert.equal(
    shouldSkipCloudWrite({
      docId: 'skin-2',
      existingIds,
      localPayload: { id: 'skin-2', name: 'Hoa Tuyết', priceAmount: 1380, updatedByUid: 'new-uid' },
      baselinePayloadById: baseline,
    }),
    false
  );
  assert.equal(
    shouldSkipCloudWrite({
      docId: 'skin-3',
      existingIds,
      localPayload: { id: 'skin-3', name: 'Mới' },
      baselinePayloadById: baseline,
    }),
    false
  );
  assert.equal(
    shouldSkipCloudWrite({
      docId: 'skin-1',
      existingIds,
      localPayload: { id: 'skin-1', name: 'Ánh Trăng Đỏ', priceAmount: 1680 },
      baselinePayloadById: null,
    }),
    false
  );
});

test('buildWorkspaceTransferBundle, parseWorkspaceTransferBundle, and mergeImportedTransferBundle preserve local E6/bonds/combatRoleKey and union weapons cleanly', () => {
  const localData: LocalSeedBaseline = {
    skins: [makeSkin({ id: 'skin-local-only', name: 'Local Only' })],
    characters: [
      makeChar({
        name: 'Genevieve',
        combatRoleKey: 'supporter',
        e6ImageUrl: 'data:image/webp;base64,LOCAL_E6',
        bonds: [{ targetName: 'Sera', relation: 'Bạn thân' }],
      }),
    ],
    weapons: [makeWeapon({ id: 'wp-local-only', name: 'Local Weapon' })],
    combos: [],
    banners: [],
    newsSlides: [],
  };
  const importedData: LocalSeedBaseline = {
    skins: [makeSkin({ id: 'skin-friend-new', name: 'Friend New' })],
    characters: [
      makeChar({
        name: 'Genevieve',
        title: 'Title Updated From File',
        combatRoleKey: undefined,
        bonds: [{ targetName: 'Cyndi', relation: 'Tri kỷ' }],
      }),
      makeChar({ name: 'Cyndi', combatRoleKey: 'attacker' }),
    ],
    weapons: [makeWeapon({ id: 'wp-friend-new', name: 'Friend Weapon' })],
    combos: [],
    banners: [],
    newsSlides: [],
  };

  const bundleJson = JSON.stringify(buildWorkspaceTransferBundle(importedData));
  const parsed = parseWorkspaceTransferBundle(bundleJson);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const res = mergeImportedTransferBundle(localData, parsed.bundle, baseSeed);
  assert.equal(res.merged.skins.length, 2);
  assert.ok(res.merged.skins.some((s) => s.id === 'skin-local-only'));
  assert.ok(res.merged.skins.some((s) => s.id === 'skin-friend-new'));
  assert.equal(res.merged.weapons.length, 2);
  assert.ok(res.merged.weapons.some((w) => w.id === 'wp-friend-new'));
  assert.equal(res.merged.characters.length, 2);

  const mergedGen = res.merged.characters.find((c) => c.name === 'Genevieve');
  assert.ok(mergedGen);
  assert.equal(mergedGen.title, 'Title Updated From File');
  assert.equal(mergedGen.combatRoleKey, 'supporter');
  assert.equal(mergedGen.e6ImageUrl, 'data:image/webp;base64,LOCAL_E6');
  assert.equal(mergedGen.bonds?.length, 2);
  assert.ok(res.dirtyKeys.includes(makeDirtyEntityKey('skin', 'skin-friend-new')));
  assert.ok(res.dirtyKeys.includes(makeDirtyEntityKey('weapon', 'wp-friend-new')));
});

test('mergeWorkspaceStateFromCloud preserves Main elementForms and Lonny & Manday duoPartners & photos when cloud copy lacks them', () => {
  const localMain = makeChar({
    name: 'Main',
    characterKind: 'protagonist',
    avatarUrl: '',
    elementForms: [
      {
        id: 'form-main-quantum',
        formName: 'Main · Khởi Nguyên',
        elementKey: 'quantum',
        avatarUrl: 'data:image/webp;base64,MAIN_Q',
      },
      {
        id: 'form-main-fire',
        formName: 'Main · Hỏa Diễm',
        elementKey: 'fire',
      },
    ],
  });
  const localDuo = makeChar({
    name: 'Lonny & Manday',
    characterKind: 'duo',
    combatRoleKey: 'summoner',
    avatarUrl: '',
    duoPartners: [
      { name: 'Lonny', elementKey: 'ice', avatarUrl: 'data:image/webp;base64,LONNY' },
      { name: 'Manday', elementKey: 'lightning', avatarUrl: 'data:image/webp;base64,MANDAY' },
    ],
  });

  const localData: LocalSeedBaseline = {
    ...baseSeed,
    characters: [localMain, localDuo],
  };

  const cloudLegacy: Partial<LocalSeedBaseline> = {
    characters: [
      makeChar({ name: 'Main', title: 'Main Title Cloud', avatarUrl: '' }),
      makeChar({
        name: 'Lonny & Manday',
        title: 'Lonny & Manday Cloud',
        avatarUrl: '',
        combatRoleKey: 'summoner',
      }),
    ],
  };

  const seen = createSessionSeenCloudState();
  const { merged } = mergeWorkspaceStateFromCloud(localData, cloudLegacy, baseSeed, seen);

  const mergedMain = merged.characters.find((c) => c.name === 'Main')!;
  assert.equal(mergedMain.characterKind, 'protagonist');
  assert.equal(mergedMain.elementForms?.length, 2);
  assert.equal(mergedMain.elementForms?.[0].avatarUrl, 'data:image/webp;base64,MAIN_Q');

  const mergedDuo = merged.characters.find((c) => c.name === 'Lonny & Manday')!;
  assert.equal(mergedDuo.characterKind, 'duo');
  assert.equal(mergedDuo.duoPartners?.length, 2);
  assert.equal(mergedDuo.duoPartners?.[0].avatarUrl, 'data:image/webp;base64,LONNY');
  assert.equal(mergedDuo.duoPartners?.[1].avatarUrl, 'data:image/webp;base64,MANDAY');
});

test('mergeWorkspaceStateFromCloud with authoritativeCloud: true drops cloud-deleted items and cleared optional fields across reloads while keeping dirty edits', () => {
  const dirtySkin = makeSkin({ id: 'skin-dirty', name: 'Local Dirty Skin' });
  const deletedOnCloudSkin = makeSkin({ id: 'skin-deleted-by-owner', name: 'Old Custom Skin' });
  const deletedOnCloudWeapon = makeWeapon({ id: 'wp-deleted-by-owner', name: 'Old Weapon' });

  const localCharWithClearedFields = makeChar({
    name: 'Genevieve',
    avatarUrl: 'https://example.com/old-avatar.png',
    e6ImageUrl: 'data:image/webp;base64,OLD_E6',
    bonds: [{ targetName: 'Sera', relation: 'Cũ' }],
    combatRoleKey: 'supporter',
  });

  const localData: LocalSeedBaseline = {
    ...baseSeed,
    skins: [deletedOnCloudSkin, dirtySkin],
    weapons: [makeWeapon({ id: 'wp-1', combatRoleKey: 'attacker' }), deletedOnCloudWeapon],
    characters: [localCharWithClearedFields],
  };

  // Cloud authoritatively deleted `skin-deleted-by-owner`, `wp-deleted-by-owner`, and cleared Genevieve's E6/bonds/avatarUrl
  const cloudAuthoritative: Partial<LocalSeedBaseline> = {
    skins: [],
    weapons: [makeWeapon({ id: 'wp-1', combatRoleKey: undefined })],
    characters: [
      makeChar({
        name: 'Genevieve',
        avatarUrl: '',
        e6ImageUrl: undefined,
        bonds: undefined,
        combatRoleKey: 'allrounder',
      }),
    ],
  };

  // Fresh session seenState (simulates page reload)
  const freshSeen = createSessionSeenCloudState();
  const { merged } = mergeWorkspaceStateFromCloud(
    localData,
    cloudAuthoritative,
    baseSeed,
    freshSeen,
    [makeDirtyEntityKey('skin', 'skin-dirty')],
    { authoritativeCloud: true }
  );

  // Deleted non-dirty items are gone; dirty item stays
  assert.deepEqual(
    merged.skins.map((s) => s.id),
    ['skin-dirty']
  );
  assert.deepEqual(
    merged.weapons.map((w) => w.id),
    ['wp-1']
  );
  assert.equal(merged.weapons[0].combatRoleKey, undefined);

  const mergedGen = merged.characters.find((c) => c.name === 'Genevieve')!;
  assert.equal(mergedGen.avatarUrl, '');
  assert.equal(mergedGen.e6ImageUrl, undefined);
  assert.equal(mergedGen.bonds, undefined);
  assert.equal(mergedGen.combatRoleKey, 'allrounder');
});

test('filterUnsubmittedDiffsAgainstPendingSubmissions protects pending Main edits from false nag banners and cloud overwrites until QTV approves', () => {
  const uncompressedMain: CharacterProfile = makeChar({
    name: 'Main',
    characterKind: 'protagonist',
    combatRoleKey: 'allrounder',
    avatarUrl: '',
    elementForms: [
      {
        id: 'form-main-quantum',
        formName: 'Main · Khởi Nguyên',
        elementKey: 'quantum',
        combatRoleKey: 'allrounder',
        avatarUrl: 'data:image/png;base64,UNCOMPRESSED_BIG_DATA',
      },
      {
        id: 'form-main-fire',
        formName: 'Main · Hỏa Diễm',
        elementKey: 'fire',
        combatRoleKey: 'attacker',
        avatarUrl: 'data:image/png;base64,UNCOMPRESSED_FIRE_DATA',
      },
    ],
  });

  const compressedSubmittedMain: CharacterProfile = {
    ...uncompressedMain,
    elementForms: uncompressedMain.elementForms!.map((f, idx) => ({
      ...f,
      avatarUrl: `data:image/webp;base64,COMPRESSED_${idx}`,
    })),
  };

  const docId = toSafeDocId('char', 'Main');
  const pendingSubmission: WorkspaceSubmission = {
    id: buildSubmissionId('character', docId, 'friend-uid'),
    workspaceId: 'main-studio',
    entityType: 'character',
    targetId: docId,
    action: 'upsert',
    title: 'Main / Đa hệ: Main (2 Form)',
    summary: 'Nhân vật: Main (2 Form hệ)',
    payload: buildCharacterCloudPayload(
      compressedSubmittedMain,
      docId,
      'main-studio',
      'friend-uid'
    ),
    status: 'pending',
    authorUid: 'friend-uid',
    authorName: 'Bạn Bè',
    createdAtMs: 1000,
    updatedAtMs: 1000,
  };

  const localData: LocalSeedBaseline = {
    ...baseSeed,
    characters: [makeChar(), uncompressedMain],
  };

  // Raw unsubmitted diffs still see Main (not yet approved on cloud)
  const rawDiffs = findUnsubmittedLocalDiffs(localData, baseSeed, baseSeed, [
    makeDirtyEntityKey('character', 'main'),
  ]);
  assert.equal(rawDiffs.characters.length, 1);

  // Case A: Filtering against pending submission hides redundant nag banner
  const filtered = filterUnsubmittedDiffsAgainstPendingSubmissions(rawDiffs, [
    pendingSubmission,
  ]);
  assert.equal(filtered.totalCount, 0);
  assert.equal(filtered.characters.length, 0);

  // Meanwhile authoritativeCloud refresh still protects Main because dirtyKey is kept
  const seen = createSessionSeenCloudState();
  const whilePendingMerge = mergeWorkspaceStateFromCloud(
    localData,
    { skins: baseSeed.skins, weapons: baseSeed.weapons, characters: baseSeed.characters },
    baseSeed,
    seen,
    [makeDirtyEntityKey('character', 'main')],
    { authoritativeCloud: true }
  );
  assert.ok(whilePendingMerge.merged.characters.some((c) => c.name === 'Main'));
  assert.ok(whilePendingMerge.resolvedDirtyKeys.includes(makeDirtyEntityKey('character', 'main')));

  // Case B: Friend adds a 3rd form after submitting -> structural diff surfaces it again
  const furtherEditedMain: CharacterProfile = {
    ...compressedSubmittedMain,
    elementForms: [
      ...compressedSubmittedMain.elementForms!,
      {
        id: 'form-main-ice',
        formName: 'Main · Băng Tinh',
        elementKey: 'ice',
        combatRoleKey: 'debuffer',
        avatarUrl: 'data:image/webp;base64,ICE_FORM',
      },
    ],
  };
  const editedDiffs = findUnsubmittedLocalDiffs(
    { ...baseSeed, characters: [makeChar(), furtherEditedMain] },
    baseSeed,
    baseSeed,
    [makeDirtyEntityKey('character', 'main')]
  );
  const filteredEdited = filterUnsubmittedDiffsAgainstPendingSubmissions(editedDiffs, [
    pendingSubmission,
  ]);
  assert.equal(filteredEdited.totalCount, 1);
  assert.equal(filteredEdited.characters[0].elementForms?.length, 3);

  // Case C: Once QTV approves, cloud matches compressedSubmittedMain and dirty key clears automatically
  const afterApproveMerge = mergeWorkspaceStateFromCloud(
    { ...baseSeed, characters: [makeChar(), compressedSubmittedMain] },
    {
      skins: baseSeed.skins,
      weapons: baseSeed.weapons,
      characters: [makeChar(), compressedSubmittedMain],
    },
    baseSeed,
    seen,
    [makeDirtyEntityKey('character', 'main')],
    { authoritativeCloud: true }
  );
  assert.equal(afterApproveMerge.resolvedDirtyKeys.length, 0);
});

test('mergeSubmissionsLists dedupes by id, prefers fresher updatedAtMs or terminal status on tie, and sorts pending first', () => {
  const makeSub = (
    id: string,
    status: WorkspaceSubmission['status'],
    updatedAtMs: number,
    authorName = 'hmmywheeler'
  ): WorkspaceSubmission => ({
    id,
    workspaceId: 'main-studio',
    entityType: 'character',
    action: 'upsert',
    targetId: id,
    title: `Nhân vật: ${id}`,
    summary: '',
    payload: {},
    status,
    authorUid: 'friend-uid',
    authorName,
    createdAtMs: 100,
    updatedAtMs,
  });

  const primary = [
    makeSub('sub-pending-new', 'pending', 300),
    makeSub('sub-tie-approved', 'approved', 200),
    makeSub('sub-older-in-primary', 'pending', 150),
  ];
  const secondary = [
    makeSub('sub-tie-approved', 'pending', 200), // tie -> terminal approved must win
    makeSub('sub-older-in-primary', 'approved', 400), // newer secondary must win
    makeSub('sub-pending-older', 'pending', 250),
  ];

  const merged = mergeSubmissionsLists(primary, secondary);
  assert.equal(merged.length, 4);
  assert.equal(merged[0].id, 'sub-pending-new');
  assert.equal(merged[0].status, 'pending');
  assert.equal(merged[1].id, 'sub-pending-older');
  assert.equal(merged[1].status, 'pending');
  const resolvedTie = merged.find((s) => s.id === 'sub-tie-approved')!;
  assert.equal(resolvedTie.status, 'approved');
  const resolvedNewer = merged.find((s) => s.id === 'sub-older-in-primary')!;
  assert.equal(resolvedNewer.status, 'approved');
  assert.equal(resolvedNewer.updatedAtMs, 400);
});

test('summarizePendingSubmissionsByAuthor groups 88 pending characters for hmmywheeler and sorts by total descending', () => {
  const subs: WorkspaceSubmission[] = [];
  for (let i = 0; i < 88; i += 1) {
    subs.push({
      id: `char-sub-${i}`,
      workspaceId: 'main-studio',
      entityType: 'character',
      action: 'upsert',
      targetId: `char-${i}`,
      title: `Nhân vật ${i}`,
      summary: '',
      payload: {},
      status: 'pending',
      authorUid: 'hmmy-uid',
      authorName: 'hmmywheeler',
      createdAtMs: i,
      updatedAtMs: i,
    });
  }
  subs.push({
    id: 'skin-sub-1',
    workspaceId: 'main-studio',
    entityType: 'skin',
    action: 'upsert',
    targetId: 'skin-1',
    title: 'Skin 1',
    summary: '',
    payload: {},
    status: 'pending',
    authorUid: 'other-uid',
    authorName: 'minhanh',
    createdAtMs: 500,
    updatedAtMs: 500,
  });
  subs.push({
    id: 'approved-sub',
    workspaceId: 'main-studio',
    entityType: 'character',
    action: 'upsert',
    targetId: 'char-approved',
    title: 'Approved',
    summary: '',
    payload: {},
    status: 'approved',
    authorUid: 'hmmy-uid',
    authorName: 'hmmywheeler',
    createdAtMs: 600,
    updatedAtMs: 600,
  });

  const summary = summarizePendingSubmissionsByAuthor(subs);
  assert.equal(summary.length, 2);
  assert.deepEqual(summary[0], {
    authorName: 'hmmywheeler',
    total: 88,
    charCount: 88,
    skinCount: 0,
    weaponCount: 0,
    otherCount: 0,
  });
  assert.deepEqual(summary[1], {
    authorName: 'minhanh',
    total: 1,
    charCount: 0,
    skinCount: 1,
    weaponCount: 0,
    otherCount: 0,
  });
});


