import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMBAT_ROLE_LIST,
  ELEMENT_LIST,
  LONNY_MANDAY_CHARACTER_NAME,
  createDefaultLonnyMandayProfile,
  createDefaultMainProfile,
  filterCharacters,
  getMatchingMainFormIndices,
  resolveCharacterBonds,
  resolveCharacterCombatRoleKey,
  resolveCharacterDisplay,
  resolveCharacterElementKey,
  resolveCharacterElementKeys,
  resolveCharacterKind,
  resolveMainFormCombatRoleKey,
  sanitizeCharacterBonds,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from './elementMeta';
import { INITIAL_CHARACTERS } from '../data/seedData';
import { upsertCharacterProfile } from './persistence';

test('ELEMENT_LIST exposes all 7 elements (Lửa, Nước, Cỏ, Băng, Gió, Đất, Điện) with icons', () => {
  assert.deepEqual(
    ELEMENT_LIST.map((el) => el.label),
    ['Lửa', 'Nước', 'Cỏ', 'Băng', 'Gió', 'Đất', 'Điện']
  );
  for (const el of ELEMENT_LIST) {
    assert.ok(el.iconUrl.startsWith('/assets/icons/elements/el_'));
  }
});

test('COMBAT_ROLE_LIST enforces exact order and maps role strings accurately', () => {
  assert.deepEqual(
    COMBAT_ROLE_LIST.map((r) => r.key),
    ['attacker', 'defender', 'summoner', 'debuffer', 'allrounder', 'speeder', 'supporter']
  );
  for (const role of COMBAT_ROLE_LIST) {
    assert.equal(role.iconUrl, `/assets/icons/roles/role_${role.key}.svg`);
  }

  assert.equal(resolveCharacterCombatRoleKey({ combatRoleKey: 'summoner', role: 'DPS' }), 'summoner');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Bảo Hộ Khiên' }), 'defender');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Triệu Hồi Linh Thú' }), 'summoner');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Suy Yếu Hư Vô' }), 'debuffer');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Đa Năng Toàn Diện' }), 'allrounder');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Tốc Độ Khởi Tốc' }), 'speeder');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Hỗ Trợ · Buff Sân Khấu' }), 'supporter');
  assert.equal(resolveCharacterCombatRoleKey({ role: 'Sát Thương Chủ Lực' }), 'attacker');
});

test('resolveCharacterElementKey maps Vietnamese & English game element names cleanly', () => {
  assert.equal(
    resolveCharacterElementKey({ elementKey: 'ice', element: 'Lửa · Hồng Ngọc' }),
    'ice'
  );
  assert.equal(resolveCharacterElementKey({ element: 'Lửa · Hồng Ngọc' }), 'fire');
  assert.equal(resolveCharacterElementKey({ element: 'Nước · Hải Triều' }), 'water');
  assert.equal(resolveCharacterElementKey({ element: 'Cỏ · Thiên Thanh' }), 'nature');
  assert.equal(resolveCharacterElementKey({ element: 'Băng · Hàn Tuyết' }), 'ice');
  assert.equal(resolveCharacterElementKey({ element: 'Gió · Tinh Tú' }), 'quantum');
  assert.equal(resolveCharacterElementKey({ element: 'Đất · Bền Vững' }), 'earth');
  assert.equal(resolveCharacterElementKey({ element: 'Điện · Cộng Hưởng' }), 'lightning');

  // Legacy/English terms used in existing saves
  assert.equal(resolveCharacterElementKey({ element: 'Fire' }), 'fire');
  assert.equal(resolveCharacterElementKey({ element: 'Water' }), 'water');
  assert.equal(resolveCharacterElementKey({ element: 'Grass' }), 'nature');
  assert.equal(resolveCharacterElementKey({ element: 'Ice' }), 'ice');
  assert.equal(resolveCharacterElementKey({ element: 'Wind' }), 'quantum');
  assert.equal(resolveCharacterElementKey({ element: 'Ground' }), 'earth');
  assert.equal(resolveCharacterElementKey({ element: 'Electric' }), 'lightning');
});

test('filterCharacters filters by elementKey, combatRoleKey, version, rarity, and search query', () => {
  const fireOnly = filterCharacters(INITIAL_CHARACTERS, { elementFilter: 'fire' });
  assert.equal(fireOnly.length, 1);
  assert.equal(fireOnly[0].name, 'Cyndi');

  const defenders = filterCharacters(INITIAL_CHARACTERS, { combatRoleFilter: 'defender' });
  assert.equal(defenders.length, 1);
  assert.equal(defenders[0].name, 'Ciel');

  const v11Chars = filterCharacters(INITIAL_CHARACTERS, {
    versionMajorFilter: '1.x',
    versionExactFilter: '1.1',
  });
  assert.ok(v11Chars.some((c) => c.name === 'Milan'));

  const fourStars = filterCharacters(INITIAL_CHARACTERS, { rarityFilter: 4 });
  assert.equal(fourStars.length, 1);
  assert.equal(fourStars[0].name, 'Ciel');

  const bySpecies = filterCharacters(INITIAL_CHARACTERS, { query: 'Thiên Dực' });
  assert.equal(bySpecies.length, 1);
  assert.equal(bySpecies[0].name, 'Ciel');

  const display = resolveCharacterDisplay({
    ...INITIAL_CHARACTERS[0],
    nation: undefined,
    species: undefined,
    combatRoleKey: 'supporter',
    e6ImageUrl: 'https://example.com/e6.png',
  });
  assert.equal(display.nation, 'Chưa cập nhật');
  assert.equal(display.species, 'Chưa cập nhật');
  assert.equal(display.combatRoleKey, 'supporter');
  assert.equal(display.combatRoleMeta.iconUrl, '/assets/icons/roles/role_supporter.svg');
  assert.equal(display.hasE6, true);
});

test('resolveCharacterBonds resolves direct & incoming bonds, deduplicates, and cascades rename', () => {
  const cleaned = sanitizeCharacterBonds([
    { targetName: '  Cyndi ', relation: ' Tri kỷ ', note: ' Đồng hành ' },
    { targetName: 'Cyndi', relation: 'tri kỷ', note: 'duplicate ignored' },
    { targetName: '', relation: 'Bạn' },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].targetName, 'Cyndi');
  assert.equal(cleaned[0].relation, 'Tri kỷ');

  // Milan has direct bond to Ciel; Genevieve also has direct bond to Milan -> incoming on Milan
  const milan = INITIAL_CHARACTERS.find((c) => c.name === 'Milan')!;
  const resolved = resolveCharacterBonds(milan, INITIAL_CHARACTERS);
  assert.equal(resolved.direct.length, 1);
  assert.equal(resolved.direct[0].targetName, 'Ciel');
  assert.equal(resolved.direct[0].targetCharacter?.name, 'Ciel');
  assert.equal(resolved.incoming.length, 1);
  assert.equal(resolved.incoming[0].targetName, 'Genevieve');

  // Rename cascade updates bond targetName on other characters
  const cyndi = INITIAL_CHARACTERS.find((c) => c.name === 'Cyndi')!;
  const updated = upsertCharacterProfile(
    INITIAL_CHARACTERS,
    [],
    { ...cyndi, name: 'Cyndi Aurelle' },
    'Cyndi'
  );
  const genAfter = updated.characters.find((c) => c.name === 'Genevieve')!;
  assert.equal(genAfter.bonds?.[0].targetName, 'Cyndi Aurelle');
});

test('Main protagonist multi-form and Lonny & Manday duo resolve multiple elements, roles, and filters', () => {
  const main = createDefaultMainProfile();
  assert.equal(resolveCharacterKind(main), 'protagonist');
  assert.deepEqual(resolveCharacterElementKeys(main), ['quantum', 'fire']);

  const mainDisplay = resolveCharacterDisplay(main);
  assert.equal(mainDisplay.characterKind, 'protagonist');
  assert.deepEqual(
    mainDisplay.allElementMetas.map((m) => m.key),
    ['quantum', 'fire']
  );

  // Main has quantum allrounder (1.0) and fire attacker (1.1) — must NOT cross-bleed across forms
  assert.equal(resolveMainFormCombatRoleKey(main.elementForms![0], main), 'allrounder');
  assert.equal(resolveMainFormCombatRoleKey(main.elementForms![1], main), 'attacker');

  // Stale base elementKey on Main must not leak into resolveCharacterElementKeys when elementForms exist
  const mainWithStaleBase = { ...main, elementKey: 'ice' as const };
  assert.deepEqual(resolveCharacterElementKeys(mainWithStaleBase), ['quantum', 'fire']);

  const charsWithMain = [...INITIAL_CHARACTERS, mainWithStaleBase];
  assert.ok(filterCharacters(charsWithMain, { elementFilter: 'fire' }).some((c) => c.name === 'Main'));
  assert.ok(filterCharacters(charsWithMain, { elementFilter: 'quantum' }).some((c) => c.name === 'Main'));
  assert.ok(filterCharacters(charsWithMain, { combatRoleFilter: 'attacker' }).some((c) => c.name === 'Main'));
  assert.ok(
    filterCharacters(charsWithMain, { versionMajorFilter: '1.x', versionExactFilter: '1.1' }).some(
      (c) => c.name === 'Main'
    )
  );
  assert.ok(filterCharacters(charsWithMain, { query: 'Hỏa Diễm' }).some((c) => c.name === 'Main'));

  // Combined filters must be satisfied by a SINGLE form (no Wind+Attacker or Fire+Allrounder cross-match)
  assert.deepEqual(
    getMatchingMainFormIndices(mainWithStaleBase, {
      elementFilter: 'quantum',
      combatRoleFilter: 'allrounder',
    }),
    [0]
  );
  assert.deepEqual(
    getMatchingMainFormIndices(mainWithStaleBase, {
      elementFilter: 'fire',
      combatRoleFilter: 'attacker',
    }),
    [1]
  );
  assert.deepEqual(
    getMatchingMainFormIndices(mainWithStaleBase, {
      elementFilter: 'quantum',
      combatRoleFilter: 'attacker',
    }),
    []
  );
  assert.equal(
    filterCharacters(charsWithMain, { elementFilter: 'quantum', combatRoleFilter: 'attacker' }).some(
      (c) => c.name === 'Main'
    ),
    false
  );
  assert.equal(
    filterCharacters(charsWithMain, { elementFilter: 'fire', combatRoleFilter: 'allrounder' }).some(
      (c) => c.name === 'Main'
    ),
    false
  );
  assert.equal(
    filterCharacters(charsWithMain, {
      elementFilter: 'quantum',
      versionMajorFilter: '1.x',
      versionExactFilter: '1.1',
    }).some((c) => c.name === 'Main'),
    false
  );
  assert.equal(
    filterCharacters(charsWithMain, { query: 'Hỏa Diễm', combatRoleFilter: 'allrounder' }).some(
      (c) => c.name === 'Main'
    ),
    false
  );
  assert.deepEqual(
    getMatchingMainFormIndices(mainWithStaleBase, { query: 'Main', combatRoleFilter: 'attacker' }),
    [1]
  );

  // Lonny & Manday 2-in-1 summoner with 2 independent elements (ice + lightning by default)
  const lonnyManday = createDefaultLonnyMandayProfile();
  assert.equal(lonnyManday.name, LONNY_MANDAY_CHARACTER_NAME);
  assert.equal(resolveCharacterKind(lonnyManday), 'duo');
  assert.deepEqual(resolveCharacterElementKeys(lonnyManday), ['ice', 'lightning']);
  const duoDisplay = resolveCharacterDisplay(lonnyManday);
  assert.equal(duoDisplay.combatRoleKey, 'summoner');
  assert.deepEqual(
    duoDisplay.allElementMetas.map((m) => m.key),
    ['ice', 'lightning']
  );

  assert.ok(
    filterCharacters(INITIAL_CHARACTERS, { elementFilter: 'ice' }).some(
      (c) => c.name === LONNY_MANDAY_CHARACTER_NAME
    )
  );
  assert.ok(
    filterCharacters(INITIAL_CHARACTERS, { elementFilter: 'lightning' }).some(
      (c) => c.name === LONNY_MANDAY_CHARACTER_NAME
    )
  );
  assert.ok(
    filterCharacters(INITIAL_CHARACTERS, { combatRoleFilter: 'summoner' }).some(
      (c) => c.name === LONNY_MANDAY_CHARACTER_NAME
    )
  );
  assert.ok(
    filterCharacters(INITIAL_CHARACTERS, { query: 'Manday' }).some(
      (c) => c.name === LONNY_MANDAY_CHARACTER_NAME
    )
  );

  // Sanitization enforces bounds and defaults
  const sanitizedForms = sanitizeCharacterElementForms([
    { id: 'f1', formName: 'Main · Thủy', elementKey: 'water', e6ImageUrl: 'https://example.com/main-e6.png' },
    { id: 'f1', formName: '', elementKey: 'earth' },
  ]);
  assert.equal(sanitizedForms.length, 2);
  assert.notEqual(sanitizedForms[0].id, sanitizedForms[1].id);
  assert.equal(sanitizedForms[1].formName, 'Hệ Đất');
  assert.equal(resolveCharacterDisplay({ ...main, elementForms: sanitizedForms }).hasE6, true);

  const sanitizedPartners = sanitizeCharacterDuoPartners([
    { name: 'Lonny', elementKey: 'fire' },
    { name: 'Manday', elementKey: 'water' },
    { name: 'Extra', elementKey: 'earth' },
  ]);
  assert.equal(sanitizedPartners.length, 2);
  assert.deepEqual(
    sanitizedPartners.map((p) => p.elementKey),
    ['fire', 'water']
  );
});
