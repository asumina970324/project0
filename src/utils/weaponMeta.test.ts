import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectMajorVersionGroups,
  compareVersionsAsc,
  extractMajorVersionBucket,
  filterWeapons,
  groupWeaponsByCombatRole,
  matchesVersionFilter,
  normalizeVersionTag,
  resolveTeamSlotsForDisplay,
  resolveWeaponCombatRoleKey,
  resolveWeaponsForCharacter,
  sanitizeRecommendedTeams,
  sanitizeWeaponProfile,
  sanitizeWeaponStats,
} from './weaponMeta';
import { INITIAL_CHARACTERS, INITIAL_WEAPONS } from '../data/seedData';

test('version grouping handles 1.x buckets, 1.0/1.1 exact tags, and natural semver sort', () => {
  assert.equal(normalizeVersionTag(' ver 1.0 '), '1.0');
  assert.equal(normalizeVersionTag(' 1.1 '), '1.1');
  assert.equal(extractMajorVersionBucket('1.12'), '1.x');
  assert.equal(extractMajorVersionBucket('2.0'), '2.x');
  assert.equal(compareVersionsAsc('1.2', '1.10') < 0, true);

  const groups = collectMajorVersionGroups([
    { versionAdded: '1.1' },
    { versionAdded: '2.0' },
    { versionAdded: '1.0' },
    { versionAdded: 'ver 1.1' },
  ]);
  assert.deepEqual(groups, [
    { major: '1.x', versions: ['1.0', '1.1'], count: 3 },
    { major: '2.x', versions: ['2.0'], count: 1 },
  ]);

  assert.equal(matchesVersionFilter('1.1', '1.x', 'all'), true);
  assert.equal(matchesVersionFilter('1.1', '1.x', '1.0'), false);
  assert.equal(matchesVersionFilter('2.0', '1.x', 'all'), false);
});

test('sanitizeWeaponProfile, sanitizeWeaponStats, and filterWeapons work reliably', () => {
  const cleanedStats = sanitizeWeaponStats([
    { label: ' ATK Cơ Bản ', value: ' 674 ' },
    { label: ' ', value: ' ' },
    { label: 'ST Bạo Kích', value: '88.2%' },
  ]);
  assert.deepEqual(cleanedStats, [
    { label: 'ATK Cơ Bản', value: '674' },
    { label: 'ST Bạo Kích', value: '88.2%' },
  ]);

  const sanitized = sanitizeWeaponProfile({
    id: ' wp-test ',
    name: ' Hoa Hồng Thép ',
    rarity: '4',
    weaponType: 'Kiếm Đơn',
    combatRoleKey: 'speeder',
    elementKey: 'fire',
    signatureCharacter: 'Cyndi',
    versionAdded: '1.1',
    stats: cleanedStats,
    passiveName: 'Đốt Cháy',
    passiveDescription: 'Tăng sát thương kỹ năng.',
  });
  assert.ok(sanitized);
  assert.equal(sanitized.id, 'wp-test');
  assert.equal(sanitized.rarity, 4);
  assert.equal(sanitized.combatRoleKey, 'speeder');
  assert.equal(sanitized.elementKey, 'fire');

  const defaultTypeProfile = sanitizeWeaponProfile({ id: 'wp-odor', name: 'Hương Cổ Điển' });
  assert.equal(defaultTypeProfile?.weaponType, 'Odoramenta');

  assert.equal(sanitizeWeaponProfile({ id: '', name: 'Broken' }), null);

  const onlyFire = filterWeapons(INITIAL_WEAPONS, { elementFilter: 'fire' });
  assert.ok(onlyFire.some((w) => w.signatureCharacter === 'Cyndi'));

  const onlySupporters = filterWeapons(INITIAL_WEAPONS, {
    combatRoleFilter: 'supporter',
    characters: INITIAL_CHARACTERS,
  });
  assert.ok(onlySupporters.length >= 2);
  assert.ok(onlySupporters.every((w) => w.combatRoleKey === 'supporter'));

  const v10Only = filterWeapons(INITIAL_WEAPONS, {
    versionMajorFilter: '1.x',
    versionExactFilter: '1.0',
  });
  assert.ok(v10Only.length >= 1);
  assert.ok(v10Only.every((w) => w.versionAdded === '1.0'));
});

test('resolveWeaponCombatRoleKey and groupWeaponsByCombatRole organize weapons strictly by the 7 combat roles', () => {
  assert.equal(
    resolveWeaponCombatRoleKey({
      combatRoleKey: 'debuffer',
      weaponType: 'Kiếm Đơn',
      signatureCharacter: 'Cyndi',
      name: 'Kiếm Gương',
      passiveDescription: '',
    }),
    'debuffer'
  );

  // Legacy weapon without explicit combatRoleKey inherits from signatureCharacter
  assert.equal(
    resolveWeaponCombatRoleKey(
      {
        weaponType: 'Trượng Pha Lê',
        signatureCharacter: 'Genevieve',
        name: 'Legacy Staff',
        passiveDescription: '',
      },
      INITIAL_CHARACTERS
    ),
    'supporter'
  );

  // Legacy weapon without signatureCharacter falls back by type/passive keywords
  assert.equal(
    resolveWeaponCombatRoleKey({
      weaponType: 'Khiên',
      name: 'Khiên Bất Diệt',
      passiveDescription: '',
    }),
    'defender'
  );
  assert.equal(
    resolveWeaponCombatRoleKey({
      weaponType: 'Giày Chiến',
      name: 'Khởi Tốc Cuồng Phong',
      passiveDescription: 'Tăng tốc độ hành động',
    }),
    'speeder'
  );

  const allGroups = groupWeaponsByCombatRole(INITIAL_WEAPONS, INITIAL_CHARACTERS, true);
  assert.deepEqual(
    allGroups.map((g) => g.role.key),
    ['attacker', 'defender', 'summoner', 'debuffer', 'allrounder', 'speeder', 'supporter']
  );

  const nonEmpty = groupWeaponsByCombatRole(INITIAL_WEAPONS, INITIAL_CHARACTERS);
  assert.deepEqual(
    nonEmpty.map((g) => g.role.key),
    ['attacker', 'defender', 'supporter']
  );
});

test('sanitizeRecommendedTeams enforces max 4 slots and resolves characters, weapons, and elements', () => {
  const teams = sanitizeRecommendedTeams([
    {
      id: 'team-test',
      name: '  Đội Hình Bùng Nổ ',
      archetype: 'Hypercarry',
      slots: [
        { characterName: 'Cyndi', role: 'DPS Chính', weaponName: 'Lưỡi Gương Đỏ Thẫm' },
        { characterName: 'Genevieve', role: 'Hỗ Trợ / Buff', weaponName: 'Quyền Trượng Vòng Ngựa Sao' },
        { characterName: 'Ciel', role: 'Sinh Tồn / Khiên' },
        { characterName: 'Milan', role: 'Sub-DPS' },
        { characterName: 'Extra 5th', role: 'Overflow' },
      ],
    },
  ]);

  assert.equal(teams.length, 1);
  assert.equal(teams[0].slots.length, 4);
  assert.equal(teams[0].name, 'Đội Hình Bùng Nổ');

  const resolvedSlots = resolveTeamSlotsForDisplay(
    teams[0].slots,
    INITIAL_CHARACTERS,
    INITIAL_WEAPONS
  );
  assert.equal(resolvedSlots[0].matchedCharacter?.name, 'Cyndi');
  assert.equal(resolvedSlots[0].resolvedElement?.key, 'fire');
  assert.equal(resolvedSlots[0].matchedWeapon?.name, 'Lưỡi Gương Đỏ Thẫm');

  const cyndiWeapons = resolveWeaponsForCharacter('Cyndi', INITIAL_WEAPONS, teams);
  assert.ok(cyndiWeapons.signature.length >= 1);
});
