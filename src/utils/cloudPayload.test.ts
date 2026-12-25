import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBannerCloudPayload,
  buildCharacterCloudPayload,
  buildComboCloudPayload,
  buildNewsCloudPayload,
  buildShareableStudioUrl,
  buildSkinCloudPayload,
  buildUserGachaStateCloudPayload,
  buildWeaponCloudPayload,
  compressCharacterToCloudBudget,
  estimateJsonByteLength,
  formatCloudSyncErrorVi,
  getFirestoreQuotaUpgradeUrl,
  isDevPreviewUrl,
  isPermissionDeniedError,
  isQuotaExceededError,
  isValidFirestoreDocId,
  isValidInviteEmail,
  normalizeInviteEmail,
  orderSkinsByWorkspaceOrder,
  parseFirestoreErrorInfo,
  resolveWorkspaceIdFromSearch,
  safeImageUrl,
  toSafeDocId,
} from './cloudPayload';
import { createDefaultData } from './persistence';
import { CharacterProfile, ElementKey } from '../types';

test('resolveWorkspaceIdFromSearch validates studio query param and defaults safely', () => {
  assert.equal(resolveWorkspaceIdFromSearch(''), 'main-studio');
  assert.equal(resolveWorkspaceIdFromSearch('?studio=team_alpha-01'), 'team_alpha-01');
  assert.equal(resolveWorkspaceIdFromSearch('?studio=../bad/path'), 'main-studio');
});

test('buildShareableStudioUrl converts ais-dev URLs to ais-pre and keeps clean studio param', () => {
  const devHref =
    'https://ais-dev-nna4il3qshskacvce77kqr-8229816367.asia-east1.run.app/some/subpath?foo=bar#hash';
  assert.equal(isDevPreviewUrl(devHref), true);
  assert.equal(
    buildShareableStudioUrl(devHref, 'main-studio'),
    'https://ais-pre-nna4il3qshskacvce77kqr-8229816367.asia-east1.run.app/?studio=main-studio'
  );

  const preHref =
    'https://ais-pre-nna4il3qshskacvce77kqr-8229816367.asia-east1.run.app/?studio=main-studio';
  assert.equal(isDevPreviewUrl(preHref), false);
  assert.equal(buildShareableStudioUrl(preHref, 'team-2'), 'https://ais-pre-nna4il3qshskacvce77kqr-8229816367.asia-east1.run.app/?studio=team-2');

  assert.equal(
    buildShareableStudioUrl('http://localhost:3000/admin?x=1', 'main-studio'),
    'http://localhost:3000/?studio=main-studio'
  );
});

test('toSafeDocId generates deterministic Firestore-safe IDs for Unicode names', () => {
  const id1 = toSafeDocId('char', 'Nguyễn Ánh Sao');
  const id2 = toSafeDocId('char', 'Nguyễn Ánh Sao');
  const id3 = toSafeDocId('char', 'Genevieve');
  assert.equal(id1, id2);
  assert.notEqual(id1, id3);
  assert.ok(isValidFirestoreDocId(id1));
  assert.ok(isValidFirestoreDocId(id3));
});

test('invite email normalization and validation rejects malformed emails', () => {
  assert.equal(normalizeInviteEmail('  Friend@Gmail.Com '), 'friend@gmail.com');
  assert.equal(isValidInviteEmail('friend@gmail.com'), true);
  assert.equal(isValidInviteEmail('bad/email@gmail.com'), false);
  assert.equal(isValidInviteEmail('not-an-email'), false);
});

test('cloud payload builders strip undefined fields and enforce max length constraints', () => {
  const defaults = createDefaultData();
  const longName = 'A'.repeat(200);
  const skinPayload = buildSkinCloudPayload(
    {
      ...defaults.skins[0],
      name: longName,
      acquisitionType: 'normal',
      bannerId: 'should-be-omitted',
      gachaPointCost: 999,
    },
    'main-studio',
    'uid-123'
  );
  assert.equal(String(skinPayload.name).length, 120);
  assert.equal('bannerId' in skinPayload, false);
  assert.equal('gachaPointCost' in skinPayload, false);
  assert.equal(skinPayload.updatedByUid, 'uid-123');

  const charPayload = buildCharacterCloudPayload(
    {
      ...defaults.characters[0],
      elementKey: 'fire',
      combatRoleKey: 'speeder',
      versionAdded: '1.1',
      nation: 'Đế Quốc Pha Lê Aurelle',
      species: 'Tinh Linh Ánh Sao',
      e6ImageUrl: 'https://example.com/e6-art.webp',
      bonds: [{ targetName: 'Cyndi', relation: 'Tri kỷ', note: 'Cùng biểu diễn' }],
      recommendedTeams: [
        {
          id: 't1',
          name: 'Đội Tốc Độ',
          slots: [{ characterName: 'Cyndi', role: 'DPS Chính', weaponName: 'Hỏa Đao Phượng Hoàng' }],
        },
      ],
    },
    toSafeDocId('char', defaults.characters[0].name),
    'main-studio',
    'uid-123'
  );
  assert.equal(charPayload.workspaceId, 'main-studio');
  assert.equal(charPayload.name, defaults.characters[0].name);
  assert.equal(charPayload.elementKey, 'fire');
  assert.equal(charPayload.combatRoleKey, 'speeder');
  assert.equal(charPayload.versionAdded, '1.1');
  assert.equal(charPayload.nation, 'Đế Quốc Pha Lê Aurelle');
  assert.equal(charPayload.species, 'Tinh Linh Ánh Sao');
  assert.equal(charPayload.e6ImageUrl, 'https://example.com/e6-art.webp');
  assert.deepEqual(charPayload.bonds, [
    { targetName: 'Cyndi', relation: 'Tri kỷ', note: 'Cùng biểu diễn' },
  ]);
  assert.equal((charPayload.recommendedTeams as unknown[]).length, 1);

  const mainPayload = buildCharacterCloudPayload(
    {
      ...defaults.characters[0],
      name: 'Main',
      characterKind: 'protagonist',
      avatarUrl: '',
      elementForms: [
        {
          id: 'form-main-quantum',
          formName: 'Main · Khởi Nguyên',
          elementKey: 'quantum',
          combatRoleKey: 'allrounder',
          avatarUrl: 'https://example.com/main-quantum.png',
        },
      ],
    },
    toSafeDocId('char', 'Main'),
    'main-studio',
    'uid-123'
  );
  assert.equal(mainPayload.characterKind, 'protagonist');
  assert.equal(mainPayload.avatarUrl, '');
  assert.equal((mainPayload.elementForms as unknown[]).length, 1);

  const duoPayload = buildCharacterCloudPayload(
    {
      ...defaults.characters[0],
      name: 'Lonny & Manday',
      characterKind: 'duo',
      combatRoleKey: 'summoner',
      avatarUrl: '',
      duoPartners: [
        { name: 'Lonny', elementKey: 'ice', avatarUrl: 'https://example.com/lonny.png' },
        { name: 'Manday', elementKey: 'lightning' },
      ],
    },
    toSafeDocId('char', 'Lonny & Manday'),
    'main-studio',
    'uid-123'
  );
  assert.equal(duoPayload.characterKind, 'duo');
  assert.equal((duoPayload.duoPartners as unknown[]).length, 2);

  const weaponPayload = buildWeaponCloudPayload(
    { ...defaults.weapons[0], combatRoleKey: 'speeder' },
    'main-studio',
    'uid-123'
  );
  assert.equal(weaponPayload.workspaceId, 'main-studio');
  assert.equal(weaponPayload.id, defaults.weapons[0].id);
  assert.equal(weaponPayload.combatRoleKey, 'speeder');
  assert.ok(Array.isArray(weaponPayload.stats) && weaponPayload.stats.length > 0);

  const comboPayload = buildComboCloudPayload(defaults.combos[0], 'main-studio', 'uid-123');
  assert.equal((comboPayload.skinIds as string[]).length, 2);

  const bannerPayload = buildBannerCloudPayload(defaults.banners[0], 'main-studio', 'uid-123');
  assert.equal(bannerPayload.workspaceId, 'main-studio');

  const newsPayload = buildNewsCloudPayload(defaults.newsSlides[0], 'main-studio', 'uid-123');
  assert.equal(newsPayload.workspaceId, 'main-studio');

  const gachaPayload = buildUserGachaStateCloudPayload(defaults.gachaState);
  assert.equal(gachaPayload.totalRolls, defaults.gachaState.totalRolls);
});

test('orderSkinsByWorkspaceOrder restores exact custom drag-and-drop order', () => {
  const defaults = createDefaultData();
  const reversed = [...defaults.skins].reverse();
  const customOrder = [defaults.skins[2].id, defaults.skins[0].id];
  const ordered = orderSkinsByWorkspaceOrder(reversed, customOrder);
  assert.equal(ordered[0].id, defaults.skins[2].id);
  assert.equal(ordered[1].id, defaults.skins[0].id);
});

test('safeImageUrl never corrupts oversized base64 data URLs and error helpers classify accurately', () => {
  assert.equal(safeImageUrl('data:image/png;base64,' + 'A'.repeat(900), 100), '');
  assert.equal(safeImageUrl('data:image/png;base64,ABC', 100), 'data:image/png;base64,ABC');
  assert.equal(isPermissionDeniedError(new Error('permission-denied at workspaces/main')), true);
  assert.equal(isPermissionDeniedError(new Error('network unavailable')), false);
  assert.equal(isQuotaExceededError(new Error('429 RESOURCE_EXHAUSTED Quota limit exceeded')), true);
  assert.equal(isQuotaExceededError(new Error('exceeds the maximum allowed size')), false);
  assert.ok(formatCloudSyncErrorVi(new Error('Quota exceeded resource-exhausted')).includes('hết hạn mức'));
  assert.ok(formatCloudSyncErrorVi(new Error('exceeds the maximum allowed size')).includes('900 KB'));
  assert.ok(formatCloudSyncErrorVi(new Error('client is offline')).includes('Thử kết nối lại'));
  assert.ok(
    formatCloudSyncErrorVi(
      new Error('failed-precondition: The query requires an index')
    ).includes('Làm mới hàng chờ')
  );
  assert.ok(getFirestoreQuotaUpgradeUrl().includes('openUpgradeDialog=true'));

  const structured = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'update',
      path: 'workspaces/main-studio/characters/char-gris-hya5pw',
      failedCount: 2,
      failedPaths: [
        'update workspaces/main-studio/characters/char-gris-hya5pw',
        'create workspaces/main-studio/plotArcs/arc-hancheon-my2gu9t4',
      ],
    })
  );
  const parsed = parseFirestoreErrorInfo(structured);
  assert.equal(parsed?.operationType, 'update');
  assert.equal(parsed?.path, 'workspaces/main-studio/characters/char-gris-hya5pw');
  assert.equal(parsed?.failedCount, 2);
  const adminMsg = formatCloudSyncErrorVi(structured, { isOwnerOrAdmin: true });
  assert.ok(adminMsg.includes('update · workspaces/main-studio/characters/char-gris-hya5pw'));
  assert.ok(adminMsg.includes('1 mục khác'));
  const memberMsg = formatCloudSyncErrorVi(structured, { isOwnerOrAdmin: false });
  assert.ok(memberMsg.includes('chưa đủ quyền'));
  assert.equal(parseFirestoreErrorInfo(new Error('plain error')), null);
});

test('compressCharacterToCloudBudget fits 7-form Main with 14 large data URLs under 760 KB while keeping all element forms intact', async () => {
  const elements: ElementKey[] = [
    'fire',
    'lightning',
    'earth',
    'nature',
    'ice',
    'water',
    'quantum',
  ];
  const makeBigDataUrl = (seed: string) =>
    `data:image/png;base64,${seed.repeat(12_000)}`; // ~120 KB each -> 14 images = ~1.68 MB uncompressed

  const heavyMain: CharacterProfile = {
    name: 'Main',
    title: 'Người Khai Phá Đa Hệ',
    rarity: 5,
    element: 'Tinh Tú',
    elementKey: 'quantum',
    role: 'All-Rounder',
    combatRoleKey: 'allrounder',
    characterKind: 'protagonist',
    faction: 'Aurelle Studio',
    cv: 'CV',
    birthday: '01/01',
    avatarUrl: '',
    bio: 'Main có 7 form hệ đầy đủ ảnh đại diện và E6.',
    elementForms: elements.map((el, idx) => ({
      id: `form-main-${el}`,
      formName: `Main · ${el.toUpperCase()}`,
      elementKey: el,
      combatRoleKey: idx % 2 === 0 ? 'attacker' : 'supporter',
      avatarUrl: makeBigDataUrl(`A${idx}_12345`),
      e6ImageUrl: makeBigDataUrl(`E${idx}_67890`),
    })),
  };

  // Simulated compressor obeys maxChars faithfully and retains a valid data:image/webp payload
  const fakeCompress = async (url: string, maxChars: number) => {
    if (!url.startsWith('data:image/')) return url;
    const prefix = 'data:image/webp;base64,';
    const room = Math.max(64, maxChars - prefix.length - 128);
    if (url.length <= maxChars) return url;
    return prefix + 'B'.repeat(room);
  };

  const compressed = await compressCharacterToCloudBudget(heavyMain, fakeCompress);
  const payload = buildCharacterCloudPayload(
    compressed,
    toSafeDocId('char', compressed.name),
    'main-studio',
    'uid-friend'
  );
  const totalBytes = estimateJsonByteLength(payload);

  assert.ok(totalBytes <= 760_000, `Expected <= 760000 bytes, got ${totalBytes}`);
  assert.equal(compressed.elementForms?.length, 7);
  for (const form of compressed.elementForms || []) {
    assert.ok(form.avatarUrl?.startsWith('data:image/'));
    assert.ok(form.e6ImageUrl?.startsWith('data:image/'));
  }
});
