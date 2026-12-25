import {
  CharacterProfile,
  CharacterTeamComp,
  CombatRoleKey,
  ElementKey,
  TeamCompSlot,
  WeaponProfile,
  WeaponRarity,
  WeaponStatEntry,
} from '../types';
import {
  COMBAT_ROLE_LIST,
  COMBAT_ROLE_META,
  CombatRoleMeta,
  ELEMENT_META,
  isValidCombatRoleKey,
  isValidElementKey,
  resolveCharacterCombatRoleKey,
  resolveCharacterElementKey,
} from './elementMeta';
import {
  collectMajorVersionGroups,
  compareVersionsAsc,
  extractMajorVersionBucket,
  MajorVersionGroup,
  matchesVersionFilter,
  normalizeVersionTag,
} from './skinGrouping';

export function resolveWeaponCombatRoleKey(
  weapon: Pick<
    WeaponProfile,
    'combatRoleKey' | 'weaponType' | 'signatureCharacter' | 'name' | 'passiveDescription'
  >,
  characters?: Pick<CharacterProfile, 'name' | 'combatRoleKey' | 'role'>[]
): CombatRoleKey {
  if (isValidCombatRoleKey(weapon.combatRoleKey)) {
    return weapon.combatRoleKey;
  }
  if (characters && weapon.signatureCharacter?.trim()) {
    const cleanSig = weapon.signatureCharacter.trim().toLowerCase();
    const matchedChar = characters.find(
      (c) => c.name.trim().toLowerCase() === cleanSig
    );
    if (matchedChar) {
      return resolveCharacterCombatRoleKey(matchedChar);
    }
  }
  const text = `${weapon.weaponType || ''} ${weapon.name || ''} ${
    weapon.passiveDescription || ''
  }`.toLowerCase();
  if (/khiên|defender|bảo hộ|shield|aegis|tank/.test(text)) return 'defender';
  if (/summon|triệu hồi/.test(text)) return 'summoner';
  if (/debuff|suy yếu|khống chế|giảm thủ|nguyền/.test(text)) return 'debuffer';
  if (/speeder|tốc độ|khởi tốc|tăng tốc|haste/.test(text)) return 'speeder';
  if (/allrounder|đa năng|toàn diện/.test(text)) return 'allrounder';
  if (/supporter|hỗ trợ|hòa hợp|trượng|sách|nhật ký|hồi máu|buff toàn đội/.test(text)) {
    return 'supporter';
  }
  return 'attacker';
}

export function getWeaponCombatRoleMeta(
  weapon: Pick<
    WeaponProfile,
    'combatRoleKey' | 'weaponType' | 'signatureCharacter' | 'name' | 'passiveDescription'
  >,
  characters?: Pick<CharacterProfile, 'name' | 'combatRoleKey' | 'role'>[]
): CombatRoleMeta {
  return COMBAT_ROLE_META[resolveWeaponCombatRoleKey(weapon, characters)];
}

export interface WeaponRoleGroup {
  role: CombatRoleMeta;
  weapons: WeaponProfile[];
}

export function groupWeaponsByCombatRole(
  weapons: WeaponProfile[],
  characters?: Pick<CharacterProfile, 'name' | 'combatRoleKey' | 'role'>[],
  includeEmpty = false
): WeaponRoleGroup[] {
  const buckets = new Map<CombatRoleKey, WeaponProfile[]>();
  for (const roleMeta of COMBAT_ROLE_LIST) {
    buckets.set(roleMeta.key, []);
  }
  for (const wp of weapons) {
    const roleKey = resolveWeaponCombatRoleKey(wp, characters);
    const list = buckets.get(roleKey);
    if (list) list.push(wp);
  }
  const groups: WeaponRoleGroup[] = [];
  for (const roleMeta of COMBAT_ROLE_LIST) {
    const list = buckets.get(roleMeta.key) || [];
    if (includeEmpty || list.length > 0) {
      groups.push({ role: roleMeta, weapons: list });
    }
  }
  return groups;
}

export {
  collectMajorVersionGroups,
  compareVersionsAsc,
  extractMajorVersionBucket,
  matchesVersionFilter,
  normalizeVersionTag,
};
export type { MajorVersionGroup };

export const DEFAULT_WEAPON_TYPES = [
  'Odoramenta',
  'Tinh Chất',
  'Hương Liệu',
  'Trượng Pha Lê',
  'Kiếm Đơn',
  'Trọng Kiếm',
  'Cung',
  'Thương',
  'Súng Đôi',
  'Khiên',
] as const;

export const WEAPON_STAT_PRESETS = [
  'ATK Cơ Bản',
  'Tỉ Lệ Bạo Kích',
  'ST Bạo Kích',
  'Hiệu Quả Nạp',
  'Tinh Thông',
  'HP %',
  'ATK %',
  'DEF %',
] as const;

export const TEAM_ROLE_PRESETS = [
  'DPS Chính',
  'Sub-DPS',
  'Hỗ Trợ / Buff',
  'Sinh Tồn / Khiên',
] as const;

export const TEAM_ARCHETYPE_PRESETS = [
  'Hypercarry',
  'Đổi Nhanh (Quickswap)',
  'Phản Ứng Nguyên Tố',
  'Đội Hình F2P',
] as const;

export const VERSION_SUGGESTIONS = ['1.0', '1.1', '1.2', '1.3', '2.0', '2.1'] as const;

export function sanitizeWeaponStats(raw: unknown): WeaponStatEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: WeaponStatEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<WeaponStatEntry>;
    const label = typeof rec.label === 'string' ? rec.label.trim().slice(0, 50) : '';
    const value = typeof rec.value === 'string' ? rec.value.trim().slice(0, 40) : '';
    if (!label && !value) continue;
    cleaned.push({
      label: label || 'Chỉ số',
      value: value || '—',
    });
    if (cleaned.length >= 10) break;
  }
  return cleaned;
}

export function normalizeWeaponRarity(val: unknown): WeaponRarity {
  if (val === 3 || val === '3') return 3;
  if (val === 4 || val === '4') return 4;
  return 5;
}

export function sanitizeWeaponProfile(raw: unknown): WeaponProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<WeaponProfile>;
  const id = typeof r.id === 'string' ? r.id.trim().slice(0, 128) : '';
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 120) : '';
  if (!id || !name) return null;

  const stats = sanitizeWeaponStats(r.stats);
  const sig =
    typeof r.signatureCharacter === 'string' && r.signatureCharacter.trim()
      ? r.signatureCharacter.trim().slice(0, 80)
      : undefined;
  const version =
    typeof r.versionAdded === 'string' && r.versionAdded.trim()
      ? r.versionAdded.trim().slice(0, 40)
      : undefined;
  const passiveName =
    typeof r.passiveName === 'string' && r.passiveName.trim()
      ? r.passiveName.trim().slice(0, 120)
      : undefined;
  const description =
    typeof r.description === 'string' && r.description.trim()
      ? r.description.trim().slice(0, 1200)
      : undefined;
  const releaseDate =
    typeof r.releaseDate === 'string' && r.releaseDate.trim()
      ? r.releaseDate.trim().slice(0, 40)
      : undefined;

  return {
    id,
    name,
    rarity: normalizeWeaponRarity(r.rarity),
    weaponType:
      typeof r.weaponType === 'string' && r.weaponType.trim()
        ? r.weaponType.trim().slice(0, 60)
        : 'Odoramenta',
    ...(isValidCombatRoleKey(r.combatRoleKey) ? { combatRoleKey: r.combatRoleKey } : {}),
    ...(isValidElementKey(r.elementKey) ? { elementKey: r.elementKey } : {}),
    ...(sig ? { signatureCharacter: sig } : {}),
    ...(version ? { versionAdded: version } : {}),
    imageUrl: typeof r.imageUrl === 'string' ? r.imageUrl.trim() : '',
    stats,
    ...(passiveName ? { passiveName } : {}),
    passiveDescription:
      typeof r.passiveDescription === 'string'
        ? r.passiveDescription.trim().slice(0, 2000)
        : '',
    ...(description ? { description } : {}),
    ...(releaseDate ? { releaseDate } : {}),
  };
}

export interface WeaponFilterOptions {
  query?: string;
  rarityFilter?: 'all' | WeaponRarity;
  combatRoleFilter?: 'all' | CombatRoleKey;
  weaponTypeFilter?: string;
  elementFilter?: 'all' | ElementKey;
  versionMajorFilter?: string;
  versionExactFilter?: string;
  characters?: Pick<CharacterProfile, 'name' | 'combatRoleKey' | 'role'>[];
}

export function filterWeapons(
  weapons: WeaponProfile[],
  opts: WeaponFilterOptions
): WeaponProfile[] {
  const q = (opts.query || '').trim().toLowerCase();
  return weapons.filter((wp) => {
    const resolvedRole = resolveWeaponCombatRoleKey(wp, opts.characters);
    const roleMeta = COMBAT_ROLE_META[resolvedRole];
    if (opts.rarityFilter && opts.rarityFilter !== 'all' && wp.rarity !== opts.rarityFilter) {
      return false;
    }
    if (
      opts.combatRoleFilter &&
      opts.combatRoleFilter !== 'all' &&
      resolvedRole !== opts.combatRoleFilter
    ) {
      return false;
    }
    if (
      opts.weaponTypeFilter &&
      opts.weaponTypeFilter !== 'all' &&
      wp.weaponType.trim() !== opts.weaponTypeFilter
    ) {
      return false;
    }
    if (
      opts.elementFilter &&
      opts.elementFilter !== 'all' &&
      wp.elementKey !== opts.elementFilter
    ) {
      return false;
    }
    if (
      !matchesVersionFilter(
        wp.versionAdded,
        opts.versionMajorFilter || 'all',
        opts.versionExactFilter || 'all'
      )
    ) {
      return false;
    }
    if (q) {
      const hay = [
        wp.name,
        wp.weaponType,
        roleMeta.label,
        roleMeta.sublabel,
        wp.signatureCharacter || '',
        wp.passiveName || '',
        wp.passiveDescription,
        wp.versionAdded || '',
        ...wp.stats.map((s) => `${s.label} ${s.value}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function sanitizeTeamSlots(raw: unknown): TeamCompSlot[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: TeamCompSlot[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const slot = item as Partial<TeamCompSlot>;
    const characterName =
      typeof slot.characterName === 'string' ? slot.characterName.trim().slice(0, 80) : '';
    if (!characterName) continue;
    const role =
      typeof slot.role === 'string' && slot.role.trim()
        ? slot.role.trim().slice(0, 50)
        : 'Thành viên';
    const weaponName =
      typeof slot.weaponName === 'string' && slot.weaponName.trim()
        ? slot.weaponName.trim().slice(0, 120)
        : undefined;
    const note =
      typeof slot.note === 'string' && slot.note.trim()
        ? slot.note.trim().slice(0, 160)
        : undefined;
    const mainLower = characterName.toLowerCase();
    const seenAlts = new Set<string>([mainLower]);
    const altCharacters: string[] = [];
    if (Array.isArray(slot.altCharacters)) {
      for (const altRaw of slot.altCharacters) {
        if (typeof altRaw !== 'string') continue;
        const cleanAlt = altRaw.trim().slice(0, 80);
        if (!cleanAlt) continue;
        const altLower = cleanAlt.toLowerCase();
        if (seenAlts.has(altLower)) continue;
        seenAlts.add(altLower);
        altCharacters.push(cleanAlt);
        if (altCharacters.length >= 4) break;
      }
    }

    cleaned.push({
      characterName,
      role,
      ...(weaponName ? { weaponName } : {}),
      ...(isValidElementKey(slot.elementKey) ? { elementKey: slot.elementKey } : {}),
      ...(note ? { note } : {}),
      ...(altCharacters.length > 0 ? { altCharacters } : {}),
    });
    if (cleaned.length >= 4) break;
  }
  return cleaned;
}

export function sanitizeRecommendedTeams(raw: unknown): CharacterTeamComp[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: CharacterTeamComp[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const team = item as Partial<CharacterTeamComp>;
    const name = typeof team.name === 'string' ? team.name.trim().slice(0, 120) : '';
    const slots = sanitizeTeamSlots(team.slots);
    if (!name && slots.length === 0) continue;
    const id =
      typeof team.id === 'string' && team.id.trim()
        ? team.id.trim().slice(0, 80)
        : `team-${i + 1}`;
    const archetype =
      typeof team.archetype === 'string' && team.archetype.trim()
        ? team.archetype.trim().slice(0, 60)
        : undefined;
    const strategyNote =
      typeof team.strategyNote === 'string' && team.strategyNote.trim()
        ? team.strategyNote.trim().slice(0, 500)
        : undefined;

    cleaned.push({
      id,
      name: name || `Đội Hình ${i + 1}`,
      ...(archetype ? { archetype } : {}),
      ...(strategyNote ? { strategyNote } : {}),
      slots,
    });
    if (cleaned.length >= 6) break;
  }
  return cleaned;
}

export interface ResolvedAltTeamMember {
  name: string;
  matchedCharacter: CharacterProfile | null;
  resolvedElement: typeof ELEMENT_META[ElementKey] | null;
}

export interface ResolvedTeamSlotView extends TeamCompSlot {
  matchedCharacter: CharacterProfile | null;
  matchedWeapon: WeaponProfile | null;
  resolvedElement: typeof ELEMENT_META[ElementKey] | null;
  altResolved: ResolvedAltTeamMember[];
}

export function resolveTeamSlotsForDisplay(
  slots: TeamCompSlot[],
  characters: CharacterProfile[],
  weapons: WeaponProfile[]
): ResolvedTeamSlotView[] {
  const charMap = new Map<string, CharacterProfile>();
  for (const ch of characters) {
    charMap.set(ch.name.trim().toLowerCase(), ch);
  }
  const weaponMap = new Map<string, WeaponProfile>();
  for (const wp of weapons) {
    weaponMap.set(wp.name.trim().toLowerCase(), wp);
  }

  return slots.map((slot) => {
    const matchedCharacter =
      charMap.get(slot.characterName.trim().toLowerCase()) || null;
    const matchedWeapon = slot.weaponName
      ? weaponMap.get(slot.weaponName.trim().toLowerCase()) || null
      : null;
    const elKey = matchedCharacter
      ? resolveCharacterElementKey(matchedCharacter)
      : slot.elementKey && isValidElementKey(slot.elementKey)
        ? slot.elementKey
        : null;
    const altResolved: ResolvedAltTeamMember[] = (slot.altCharacters || []).map((altName) => {
      const matched = charMap.get(altName.trim().toLowerCase()) || null;
      const altEl = matched ? resolveCharacterElementKey(matched) : null;
      return {
        name: altName,
        matchedCharacter: matched,
        resolvedElement: altEl ? ELEMENT_META[altEl] : null,
      };
    });
    return {
      ...slot,
      matchedCharacter,
      matchedWeapon,
      resolvedElement: elKey ? ELEMENT_META[elKey] : null,
      altResolved,
    };
  });
}

export function resolveWeaponsForCharacter(
  characterName: string,
  weapons: WeaponProfile[],
  teams: CharacterTeamComp[] = []
): { signature: WeaponProfile[]; recommended: WeaponProfile[] } {
  const cleanChar = characterName.trim().toLowerCase();
  const signature: WeaponProfile[] = [];
  const signatureIds = new Set<string>();

  for (const wp of weapons) {
    if (wp.signatureCharacter?.trim().toLowerCase() === cleanChar) {
      signature.push(wp);
      signatureIds.add(wp.id);
    }
  }

  const teamWeaponNames = new Set<string>();
  for (const team of teams) {
    for (const slot of team.slots) {
      if (
        slot.characterName.trim().toLowerCase() === cleanChar &&
        slot.weaponName?.trim()
      ) {
        teamWeaponNames.add(slot.weaponName.trim().toLowerCase());
      }
    }
  }

  const recommended: WeaponProfile[] = [];
  for (const wp of weapons) {
    if (signatureIds.has(wp.id)) continue;
    if (teamWeaponNames.has(wp.name.trim().toLowerCase())) {
      recommended.push(wp);
    }
  }

  return { signature, recommended };
}
