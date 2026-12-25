import assert from 'node:assert/strict';
import test from 'node:test';
import { CharacterProfile, WeaponProfile } from '../types';
import {
  buildGrisDefaultKit,
  hasAnyKitContent,
  resolveRecommendedWeaponsOrdered,
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from './characterKit';
import { sanitizeRecommendedTeams, resolveTeamSlotsForDisplay } from './weaponMeta';
import { ensureBuiltInSpecialCharacters } from './persistence';

test('buildGrisDefaultKit contains complete Gris 1.0 Phase 1 kit', () => {
  const kit = buildGrisDefaultKit();
  assert.equal(hasAnyKitContent(kit), true);
  assert.equal(kit.stats?.length, 9);
  assert.equal(kit.stats?.[0].label, 'HP');
  assert.equal(kit.stats?.[0].value, '3.900');
  assert.equal(kit.bonusStats?.length, 3);
  assert.equal(kit.skills?.length, 5);
  assert.deepEqual(
    kit.skills?.map((s) => s.name),
    ['Ice Bullet', 'Ice Barrage', 'Freeze Shoot', 'Freeze Shock', 'Ice-Make: Cliff']
  );
  assert.equal(kit.skills?.[4].energyCost, '240');
  assert.equal(kit.skills?.[4].cooldown, '24 giây');
  assert.equal(kit.talents?.length, 3);
  assert.deepEqual(
    kit.talents?.map((t) => t.name),
    ['Ice Breaker', 'Absolute Zero', 'Frozen Weakness']
  );
  assert.equal(kit.eidolons?.length, 6);
  assert.equal(kit.eidolons?.[0].level, 1);
  assert.equal(kit.eidolons?.[0].name, 'Frozen Precision');
  assert.equal(kit.eidolons?.[5].level, 6);
  assert.equal(kit.eidolons?.[5].name, 'Eternal Winter');
});

test('sanitizeCharacterKit removes empty entries and clamps bounds safely', () => {
  const kit = sanitizeCharacterKit({
    stats: [
      { label: '  HP  ', value: ' 3.900 ' },
      { label: ' ', value: '' },
    ],
    bonusStats: [{ label: 'Break', value: '+26%' }],
    skills: [
      { id: 's1', slot: 'Kỹ Năng 1', name: 'Freeze', tags: ['Đánh Đơn', 'đánh đơn', ''], description: 'Desc' },
      { id: 'empty', slot: '', name: '', description: '' },
    ],
    talents: [],
    eidolons: [
      { level: 6, name: 'E6', description: 'Six' },
      { level: 2, name: 'E2', description: 'Two' },
      { level: 2, name: 'Dup', description: 'Duplicate ignored' },
    ],
  });

  assert.ok(kit);
  assert.deepEqual(kit.stats, [{ label: 'HP', value: '3.900' }]);
  assert.deepEqual(kit.skills?.[0].tags, ['Đánh Đơn']);
  assert.equal(kit.skills?.length, 1);
  assert.equal(kit.talents, undefined);
  assert.deepEqual(
    kit.eidolons?.map((e) => e.level),
    [2, 6]
  );
  assert.equal(sanitizeCharacterKit({ stats: [], skills: [] }), undefined);
});

test('sanitizeRecommendedWeaponIds deduplicates and caps at 6', () => {
  assert.deepEqual(
    sanitizeRecommendedWeaponIds([' wp-1 ', 'wp-2', 'wp-1', '', 'wp-3', 'wp-4', 'wp-5', 'wp-6', 'wp-7']),
    ['wp-1', 'wp-2', 'wp-3', 'wp-4', 'wp-5', 'wp-6']
  );
});

test('sanitizeRecommendedTeams preserves flex altCharacters without duplicating main slot', () => {
  const teams = sanitizeRecommendedTeams([
    {
      id: 't1',
      name: 'Mono Ice',
      archetype: 'Hypercarry',
      slots: [
        {
          characterName: 'Gris',
          role: 'DPS Chính',
          altCharacters: ['Gris', 'Eiden', 'eiden', 'Bertha', 'Felix', 'Gladius', 'Augusta'],
        },
      ],
    },
  ]);

  assert.equal(teams.length, 1);
  assert.deepEqual(teams[0].slots[0].altCharacters, ['Eiden', 'Bertha', 'Felix', 'Gladius']);

  const mockChars: CharacterProfile[] = [
    { name: 'Gris', title: '', rarity: 5, element: 'Ice', elementKey: 'ice', role: 'Attacker', faction: '', cv: '', birthday: '', avatarUrl: '', bio: '' },
    { name: 'Eiden', title: '', rarity: 5, element: 'Ice', elementKey: 'ice', role: 'Supporter', faction: '', cv: '', birthday: '', avatarUrl: '', bio: '' },
  ];
  const resolved = resolveTeamSlotsForDisplay(teams[0].slots, mockChars, []);
  assert.equal(resolved[0].altResolved.length, 4);
  assert.equal(resolved[0].altResolved[0].matchedCharacter?.name, 'Eiden');
  assert.equal(resolved[0].altResolved[1].matchedCharacter, null);
});

test('resolveRecommendedWeaponsOrdered prioritizes explicit order then signature', () => {
  const weapons: WeaponProfile[] = [
    { id: 'w-sig', name: 'Sig', rarity: 5, weaponType: 'Odoramenta', signatureCharacter: 'Gris', imageUrl: '', stats: [], passiveDescription: '' },
    { id: 'w-a', name: 'Alpha', rarity: 5, weaponType: 'Odoramenta', imageUrl: '', stats: [], passiveDescription: '' },
    { id: 'w-b', name: 'Beta', rarity: 4, weaponType: 'Odoramenta', imageUrl: '', stats: [], passiveDescription: '' },
  ];
  const ordered = resolveRecommendedWeaponsOrdered(
    { name: 'Gris', recommendedWeaponIds: ['w-b', 'w-a'] },
    weapons
  );
  assert.deepEqual(
    ordered.items.map((x) => x.weapon.id),
    ['w-b', 'w-a', 'w-sig']
  );
  assert.equal(ordered.items[0].isExplicit, true);
  assert.equal(ordered.items[2].isSignature, true);
});

test('ensureBuiltInSpecialCharacters seeds Gris kit only when missing', () => {
  const seeded = ensureBuiltInSpecialCharacters([
    { name: 'Gris', title: 'X', rarity: 5, element: 'Ice', role: 'Attacker', faction: '', cv: '', birthday: '', avatarUrl: '', bio: '' },
  ]);
  const gris = seeded.find((c) => c.name === 'Gris');
  assert.ok(gris?.kit?.skills?.length === 5);

  const customKit = { stats: [{ label: 'HP', value: '9999' }] };
  const preserved = ensureBuiltInSpecialCharacters([
    { name: 'Gris', title: 'X', rarity: 5, element: 'Ice', role: 'Attacker', faction: '', cv: '', birthday: '', avatarUrl: '', bio: '', kit: customKit },
  ]);
  assert.deepEqual(preserved.find((c) => c.name === 'Gris')?.kit, customKit);
});
