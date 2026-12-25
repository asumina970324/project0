import {
  CharacterBond,
  CharacterDuoMember,
  CharacterElementForm,
  CharacterProfile,
  CharacterSpecialKind,
  CombatRoleKey,
  ElementKey,
} from '../types';
import { matchesVersionFilter } from './skinGrouping';

export interface ElementMeta {
  key: ElementKey;
  label: string;
  iconUrl: string;
  badgeClass: string;
  ringClass: string;
  accentHex: string;
}

export const ELEMENT_META: Record<ElementKey, ElementMeta> = {
  fire: {
    key: 'fire',
    label: 'Lửa',
    iconUrl: '/assets/icons/elements/el_fire.png',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    ringClass: 'ring-red-400',
    accentHex: '#B91C1C',
  },
  water: {
    key: 'water',
    label: 'Nước',
    iconUrl: '/assets/icons/elements/el_water.png',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    ringClass: 'ring-blue-400',
    accentHex: '#1D4ED8',
  },
  nature: {
    key: 'nature',
    label: 'Cỏ',
    iconUrl: '/assets/icons/elements/el_nature.png',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    ringClass: 'ring-emerald-400',
    accentHex: '#059669',
  },
  ice: {
    key: 'ice',
    label: 'Băng',
    iconUrl: '/assets/icons/elements/el_ice.png',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    ringClass: 'ring-sky-400',
    accentHex: '#0284C7',
  },
  quantum: {
    key: 'quantum',
    label: 'Gió',
    iconUrl: '/assets/icons/elements/el_quantum.png',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    ringClass: 'ring-purple-400',
    accentHex: '#7E22CE',
  },
  earth: {
    key: 'earth',
    label: 'Đất',
    iconUrl: '/assets/icons/elements/el_earth.png',
    badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
    ringClass: 'ring-stone-400',
    accentHex: '#78350F',
  },
  lightning: {
    key: 'lightning',
    label: 'Điện',
    iconUrl: '/assets/icons/elements/el_lightning.png',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    ringClass: 'ring-amber-400',
    accentHex: '#CA8A04',
  },
};

// Ordered to match: lửa, nước, cỏ, băng, gió, đất, điện
export const ELEMENT_LIST: ElementMeta[] = [
  ELEMENT_META.fire,
  ELEMENT_META.water,
  ELEMENT_META.nature,
  ELEMENT_META.ice,
  ELEMENT_META.quantum,
  ELEMENT_META.earth,
  ELEMENT_META.lightning,
];

const VALID_ELEMENT_KEYS = new Set<ElementKey>([
  'fire',
  'lightning',
  'earth',
  'nature',
  'ice',
  'water',
  'quantum',
]);

export function isValidElementKey(val: unknown): val is ElementKey {
  return typeof val === 'string' && VALID_ELEMENT_KEYS.has(val as ElementKey);
}

export function resolveCharacterElementKey(
  profile: Pick<CharacterProfile, 'elementKey' | 'element'>
): ElementKey {
  if (isValidElementKey(profile.elementKey)) {
    return profile.elementKey;
  }
  const text = (profile.element || '').toLowerCase();
  if (/lửa|hỏa|fire|flame|pyro|hồng ngọc/.test(text)) return 'fire';
  if (/điện|lôi|lightning|thunder|electro|electric|volt|spark|cộng hưởng/.test(text))
    return 'lightning';
  if (/đất|nham|thổ|earth|geo|rock|ground|stone|sand|terra/.test(text)) return 'earth';
  if (/băng|tuyết|ice|cryo|frost/.test(text)) return 'ice';
  if (/gió|phong|wind|anemo|tempest|hư vô|quantum|void|ether|shadow/.test(text))
    return 'quantum';
  if (/cỏ|thảo|mộc|nature|dendro|grass|plant|leaf|flora|wood/.test(text)) return 'nature';
  if (/nước|thủy|water|hydro/.test(text)) return 'water';
  return 'quantum';
}

export interface CombatRoleMeta {
  key: CombatRoleKey;
  label: string;
  sublabel: string;
  iconUrl: string;
  ringClass: string;
}

export const COMBAT_ROLE_META: Record<CombatRoleKey, CombatRoleMeta> = {
  attacker: {
    key: 'attacker',
    label: 'Attacker',
    sublabel: 'Chủ Lực',
    iconUrl: '/assets/icons/roles/role_attacker.svg',
    ringClass: 'ring-rose-400',
  },
  defender: {
    key: 'defender',
    label: 'Defender',
    sublabel: 'Bảo Hộ',
    iconUrl: '/assets/icons/roles/role_defender.svg',
    ringClass: 'ring-sky-400',
  },
  summoner: {
    key: 'summoner',
    label: 'Summoner',
    sublabel: 'Triệu Hồi',
    iconUrl: '/assets/icons/roles/role_summoner.svg',
    ringClass: 'ring-indigo-400',
  },
  debuffer: {
    key: 'debuffer',
    label: 'Debuffer',
    sublabel: 'Suy Yếu',
    iconUrl: '/assets/icons/roles/role_debuffer.svg',
    ringClass: 'ring-purple-400',
  },
  allrounder: {
    key: 'allrounder',
    label: 'Allrounder',
    sublabel: 'Đa Năng',
    iconUrl: '/assets/icons/roles/role_allrounder.svg',
    ringClass: 'ring-amber-400',
  },
  speeder: {
    key: 'speeder',
    label: 'Speeder',
    sublabel: 'Tốc Độ',
    iconUrl: '/assets/icons/roles/role_speeder.svg',
    ringClass: 'ring-emerald-400',
  },
  supporter: {
    key: 'supporter',
    label: 'Supporter',
    sublabel: 'Hỗ Trợ',
    iconUrl: '/assets/icons/roles/role_supporter.svg',
    ringClass: 'ring-teal-400',
  },
};

// Strictly ordered: attacker, defender, summoner, debuffer, allrounder, speeder, supporter
export const COMBAT_ROLE_LIST: CombatRoleMeta[] = [
  COMBAT_ROLE_META.attacker,
  COMBAT_ROLE_META.defender,
  COMBAT_ROLE_META.summoner,
  COMBAT_ROLE_META.debuffer,
  COMBAT_ROLE_META.allrounder,
  COMBAT_ROLE_META.speeder,
  COMBAT_ROLE_META.supporter,
];

const VALID_COMBAT_ROLE_KEYS = new Set<CombatRoleKey>([
  'attacker',
  'defender',
  'summoner',
  'debuffer',
  'allrounder',
  'speeder',
  'supporter',
]);

export function isValidCombatRoleKey(val: unknown): val is CombatRoleKey {
  return typeof val === 'string' && VALID_COMBAT_ROLE_KEYS.has(val as CombatRoleKey);
}

export function resolveCharacterCombatRoleKey(
  profile: Pick<CharacterProfile, 'combatRoleKey' | 'role'>
): CombatRoleKey {
  if (isValidCombatRoleKey(profile.combatRoleKey)) {
    return profile.combatRoleKey;
  }
  const text = (profile.role || '').toLowerCase();
  if (/defender|bảo hộ|khiên|tank|shield|guard|che chở/.test(text)) return 'defender';
  if (/summon|triệu hồi|linh thú|pet|gọi/.test(text)) return 'summoner';
  if (/debuff|suy yếu|hư vô|giảm|khống chế|control|curse/.test(text)) return 'debuffer';
  if (/speed|tốc độ|khởi tốc|nhanh|tempo|haste/.test(text)) return 'speeder';
  if (/support|hòa hợp|hỗ trợ|buff|hồi máu|heal/.test(text)) return 'supporter';
  if (/all[-\s]?round|đa năng|toàn diện|đa hệ|bộ sưu tập/.test(text)) return 'allrounder';
  return 'attacker';
}

export const LONNY_MANDAY_CHARACTER_NAME = 'Lonny & Manday';

export function isValidCharacterSpecialKind(val: unknown): val is CharacterSpecialKind {
  return val === 'standard' || val === 'protagonist' || val === 'duo';
}

export function resolveCharacterKind(
  profile: Pick<CharacterProfile, 'characterKind' | 'elementForms' | 'duoPartners'>
): CharacterSpecialKind {
  if (isValidCharacterSpecialKind(profile.characterKind) && profile.characterKind !== 'standard') {
    return profile.characterKind;
  }
  if (Array.isArray(profile.duoPartners) && profile.duoPartners.length >= 2) {
    return 'duo';
  }
  if (Array.isArray(profile.elementForms) && profile.elementForms.length > 0) {
    return 'protagonist';
  }
  return 'standard';
}

export function sanitizeCharacterElementForms(
  raw: unknown,
  maxImageLen = 850_000
): CharacterElementForm[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: CharacterElementForm[] = [];
  const seenIds = new Set<string>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterElementForm>;
    const elementKey: ElementKey = isValidElementKey(rec.elementKey) ? rec.elementKey : 'quantum';
    const elMeta = ELEMENT_META[elementKey];
    const formName =
      typeof rec.formName === 'string' && rec.formName.trim()
        ? rec.formName.trim().slice(0, 80)
        : `Hệ ${elMeta.label}`;
    let id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 80)
        : `form-${elementKey}-${i + 1}`;
    if (seenIds.has(id)) {
      id = `${id}-${i + 1}`.slice(0, 80);
    }
    seenIds.add(id);

    const elementLabel =
      typeof rec.elementLabel === 'string' && rec.elementLabel.trim()
        ? rec.elementLabel.trim().slice(0, 60)
        : undefined;
    const combatRoleKey = isValidCombatRoleKey(rec.combatRoleKey)
      ? rec.combatRoleKey
      : undefined;
    const roleLabel =
      typeof rec.roleLabel === 'string' && rec.roleLabel.trim()
        ? rec.roleLabel.trim().slice(0, 80)
        : undefined;
    const versionAdded =
      typeof rec.versionAdded === 'string' && rec.versionAdded.trim()
        ? rec.versionAdded.trim().slice(0, 40)
        : undefined;
    const rawAvatar = typeof rec.avatarUrl === 'string' ? rec.avatarUrl.trim() : '';
    const avatarUrl =
      rawAvatar &&
      (rawAvatar.length <= maxImageLen
        ? rawAvatar
        : rawAvatar.startsWith('data:')
          ? ''
          : rawAvatar.slice(0, maxImageLen))
        ? rawAvatar.length <= maxImageLen
          ? rawAvatar
          : rawAvatar.slice(0, maxImageLen)
        : undefined;
    const rawE6 = typeof rec.e6ImageUrl === 'string' ? rec.e6ImageUrl.trim() : '';
    const e6ImageUrl =
      rawE6 &&
      (rawE6.length <= maxImageLen
        ? rawE6
        : rawE6.startsWith('data:')
          ? ''
          : rawE6.slice(0, maxImageLen))
        ? rawE6.length <= maxImageLen
          ? rawE6
          : rawE6.slice(0, maxImageLen)
        : undefined;
    const note =
      typeof rec.note === 'string' && rec.note.trim()
        ? rec.note.trim().slice(0, 400)
        : undefined;

    cleaned.push({
      id,
      formName,
      elementKey,
      ...(elementLabel ? { elementLabel } : {}),
      ...(combatRoleKey ? { combatRoleKey } : {}),
      ...(roleLabel ? { roleLabel } : {}),
      ...(versionAdded ? { versionAdded } : {}),
      ...(avatarUrl ? { avatarUrl } : {}),
      ...(e6ImageUrl ? { e6ImageUrl } : {}),
      ...(note ? { note } : {}),
    });
    if (cleaned.length >= 7) break;
  }
  return cleaned;
}

export function sanitizeCharacterDuoPartners(
  raw: unknown,
  maxImageLen = 850_000
): CharacterDuoMember[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: CharacterDuoMember[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterDuoMember>;
    const name =
      typeof rec.name === 'string' && rec.name.trim()
        ? rec.name.trim().slice(0, 60)
        : i === 0
          ? 'Lonny'
          : 'Manday';
    const elementKey: ElementKey = isValidElementKey(rec.elementKey)
      ? rec.elementKey
      : i === 0
        ? 'ice'
        : 'lightning';
    const elementLabel =
      typeof rec.elementLabel === 'string' && rec.elementLabel.trim()
        ? rec.elementLabel.trim().slice(0, 60)
        : ELEMENT_META[elementKey].label;
    const title =
      typeof rec.title === 'string' && rec.title.trim()
        ? rec.title.trim().slice(0, 100)
        : undefined;
    const rawAvatar = typeof rec.avatarUrl === 'string' ? rec.avatarUrl.trim() : '';
    const avatarUrl =
      rawAvatar &&
      (rawAvatar.length <= maxImageLen
        ? rawAvatar
        : rawAvatar.startsWith('data:')
          ? ''
          : rawAvatar.slice(0, maxImageLen))
        ? rawAvatar.length <= maxImageLen
          ? rawAvatar
          : rawAvatar.slice(0, maxImageLen)
        : undefined;
    const note =
      typeof rec.note === 'string' && rec.note.trim()
        ? rec.note.trim().slice(0, 300)
        : undefined;

    cleaned.push({
      name,
      elementKey,
      ...(elementLabel ? { elementLabel } : {}),
      ...(title ? { title } : {}),
      ...(avatarUrl ? { avatarUrl } : {}),
      ...(note ? { note } : {}),
    });
    if (cleaned.length >= 2) break;
  }
  return cleaned;
}

export function createDefaultLonnyMandayProfile(): CharacterProfile {
  return {
    name: LONNY_MANDAY_CHARACTER_NAME,
    title: 'Song Sinh Triệu Hồi · Hai Trong Một',
    rarity: 5,
    characterKind: 'duo',
    element: 'Băng & Điện',
    elementKey: 'ice',
    role: 'Summoner · Song Hệ',
    combatRoleKey: 'summoner',
    faction: 'Aurelle Đặc Biệt',
    nation: 'Aurelle Atelier',
    species: 'Nhân Vật Đặc Biệt 2 Trong 1',
    versionAdded: '1.0',
    cv: 'Song Tuyến Đặc Biệt',
    birthday: '—',
    avatarUrl: '',
    e6ImageUrl: '',
    bio: 'Nhân vật đặc biệt 2 trong 1 vận mệnh Summoner: Lonny và Manday chiến đấu chung trong một ô đội hình nhưng mang hai thuộc tính nguyên tố độc lập. Bạn có thể tải ảnh Song Hành, ảnh riêng từng người, ảnh E6 và đổi hệ cho Lonny & Manday ngay tại đây.',
    duoPartners: [
      {
        name: 'Lonny',
        elementKey: 'ice',
        elementLabel: 'Băng',
        title: 'Cộng Sự Khởi Đầu',
        note: 'Mở nhịp triệu hồi đầu trận với thuộc tính riêng của Lonny.',
      },
      {
        name: 'Manday',
        elementKey: 'lightning',
        elementLabel: 'Điện',
        title: 'Cộng Sự Hưởng Ứng',
        note: 'Kích hoạt cộng hưởng song hệ khi triệu hồi phối hợp cùng Lonny.',
      },
    ],
  };
}

export function createDefaultMainProfile(): CharacterProfile {
  return {
    name: 'Main',
    title: 'Nhân Vật Chính · Người Du Hành Đa Hệ',
    rarity: 5,
    characterKind: 'protagonist',
    element: 'Đa Hệ (Gió · Lửa)',
    elementKey: 'quantum',
    role: 'Đa Năng · Chủ Lực',
    combatRoleKey: 'allrounder',
    faction: 'Nhân Vật Chính',
    nation: 'Aurelle Atelier',
    species: 'Người Du Hành',
    versionAdded: '1.0',
    cv: 'Đang cập nhật',
    birthday: '—',
    avatarUrl: '',
    e6ImageUrl: '',
    bio: 'Nhân vật chính (Main) có thể chuyển đổi qua lại nhiều Form nguyên tố và trang bị Skin riêng theo từng chặng hành trình.',
    elementForms: [
      {
        id: 'form-main-quantum',
        formName: 'Main · Khởi Nguyên',
        elementKey: 'quantum',
        elementLabel: 'Gió · Khởi Nguyên',
        combatRoleKey: 'allrounder',
        roleLabel: 'Đa Năng',
        versionAdded: '1.0',
        note: 'Form nguyên bản mở đầu cốt truyện của Main.',
      },
      {
        id: 'form-main-fire',
        formName: 'Main · Hỏa Diễm',
        elementKey: 'fire',
        elementLabel: 'Lửa · Thức Tỉnh',
        combatRoleKey: 'attacker',
        roleLabel: 'Chủ Lực',
        versionAdded: '1.1',
        note: 'Form thức tỉnh nguyên tố thứ hai của Main.',
      },
    ],
    bonds: [],
    recommendedTeams: [],
  };
}

export function resolveCharacterElementKeys(
  profile: Pick<
    CharacterProfile,
    'elementKey' | 'element' | 'elementForms' | 'duoPartners'
  > & { characterKind?: CharacterProfile['characterKind'] }
): ElementKey[] {
  const keys: ElementKey[] = [];
  const seen = new Set<ElementKey>();
  const addKey = (k: ElementKey) => {
    if (!seen.has(k)) {
      seen.add(k);
      keys.push(k);
    }
  };

  const duoPartners = sanitizeCharacterDuoPartners(profile.duoPartners);
  if (duoPartners.length > 0) {
    for (const p of duoPartners) {
      addKey(p.elementKey);
    }
    return keys;
  }

  const forms = sanitizeCharacterElementForms(profile.elementForms);
  if (forms.length > 0 && resolveCharacterKind(profile) === 'protagonist') {
    for (const f of forms) {
      addKey(f.elementKey);
    }
    return keys;
  }

  addKey(resolveCharacterElementKey(profile));
  for (const f of forms) {
    addKey(f.elementKey);
  }
  return keys;
}

export function resolveCharacterPrimaryPortrait(
  profile: Pick<CharacterProfile, 'avatarUrl' | 'elementForms' | 'duoPartners'>
): string {
  const base = (profile.avatarUrl || '').trim();
  if (base) return base;
  if (Array.isArray(profile.elementForms)) {
    for (const f of profile.elementForms) {
      if (f?.avatarUrl?.trim()) return f.avatarUrl.trim();
    }
  }
  if (Array.isArray(profile.duoPartners)) {
    for (const p of profile.duoPartners) {
      if (p?.avatarUrl?.trim()) return p.avatarUrl.trim();
    }
  }
  return '';
}

export function resolveMainFormCombatRoleKey(
  form: Pick<CharacterElementForm, 'combatRoleKey' | 'roleLabel'>,
  profile: Pick<CharacterProfile, 'combatRoleKey' | 'role'>
): CombatRoleKey {
  if (isValidCombatRoleKey(form.combatRoleKey)) {
    return form.combatRoleKey;
  }
  if (form.roleLabel && form.roleLabel.trim()) {
    return resolveCharacterCombatRoleKey({ role: form.roleLabel });
  }
  return resolveCharacterCombatRoleKey(profile);
}

export interface CharacterDisplayFields {
  elementKey: ElementKey;
  elementMeta: ElementMeta;
  allElementMetas: ElementMeta[];
  characterKind: CharacterSpecialKind;
  combatRoleKey: CombatRoleKey;
  combatRoleMeta: CombatRoleMeta;
  nation: string;
  species: string;
  hasE6: boolean;
}

export function resolveCharacterDisplay(
  profile: CharacterProfile
): CharacterDisplayFields {
  const characterKind = resolveCharacterKind(profile);
  const allElementKeys = resolveCharacterElementKeys(profile);
  const forms = sanitizeCharacterElementForms(profile.elementForms);
  const elementKey =
    characterKind === 'protagonist' && forms.length > 0
      ? forms[0].elementKey
      : allElementKeys[0] || resolveCharacterElementKey(profile);
  const combatRoleKey =
    characterKind === 'protagonist' && forms.length > 0
      ? resolveMainFormCombatRoleKey(forms[0], profile)
      : resolveCharacterCombatRoleKey(profile);
  const hasFormE6 = forms.some((f) => Boolean(f.e6ImageUrl && f.e6ImageUrl.trim()));
  return {
    elementKey,
    elementMeta: ELEMENT_META[elementKey],
    allElementMetas: allElementKeys.map((k) => ELEMENT_META[k]),
    characterKind,
    combatRoleKey,
    combatRoleMeta: COMBAT_ROLE_META[combatRoleKey],
    nation: profile.nation?.trim() || 'Chưa cập nhật',
    species: profile.species?.trim() || 'Chưa cập nhật',
    hasE6: Boolean((profile.e6ImageUrl && profile.e6ImageUrl.trim()) || hasFormE6),
  };
}

export interface CharacterFilterOptions {
  elementFilter?: 'all' | ElementKey;
  combatRoleFilter?: 'all' | CombatRoleKey;
  factionFilter?: string;
  nationFilter?: string;
  rarityFilter?: 'all' | 4 | 5;
  versionMajorFilter?: string;
  versionExactFilter?: string;
  query?: string;
}

function doesMainFormMatchFilter(
  form: CharacterElementForm,
  char: CharacterProfile,
  opts: CharacterFilterOptions
): boolean {
  if (opts.elementFilter && opts.elementFilter !== 'all') {
    if (form.elementKey !== opts.elementFilter) {
      return false;
    }
  }
  const formRoleKey = resolveMainFormCombatRoleKey(form, char);
  if (opts.combatRoleFilter && opts.combatRoleFilter !== 'all') {
    if (formRoleKey !== opts.combatRoleFilter) {
      return false;
    }
  }
  const versionMatches = matchesVersionFilter(
    form.versionAdded || char.versionAdded,
    opts.versionMajorFilter || 'all',
    opts.versionExactFilter || 'all'
  );
  if (!versionMatches) {
    return false;
  }
  const q = (opts.query || '').trim().toLowerCase();
  if (q) {
    const formRoleMeta = COMBAT_ROLE_META[formRoleKey];
    const formElMeta = ELEMENT_META[form.elementKey];
    const hay = [
      char.name,
      char.title,
      char.faction,
      char.nation || '',
      char.species || '',
      char.cv,
      form.formName,
      form.elementLabel || '',
      formElMeta.label,
      form.roleLabel || '',
      formRoleMeta.label,
      formRoleMeta.sublabel,
      form.versionAdded || '',
      form.note || '',
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) {
      return false;
    }
  }
  return true;
}

export function getMatchingMainFormIndices(
  char: CharacterProfile,
  opts: CharacterFilterOptions
): number[] {
  if (opts.rarityFilter && opts.rarityFilter !== 'all' && char.rarity !== opts.rarityFilter) {
    return [];
  }
  if (
    opts.factionFilter &&
    opts.factionFilter !== 'all' &&
    (char.faction || '').trim() !== opts.factionFilter
  ) {
    return [];
  }
  if (
    opts.nationFilter &&
    opts.nationFilter !== 'all' &&
    (char.nation || 'Chưa cập nhật').trim() !== opts.nationFilter
  ) {
    return [];
  }
  const forms = sanitizeCharacterElementForms(char.elementForms);
  if (resolveCharacterKind(char) !== 'protagonist' || forms.length === 0) {
    return [];
  }
  const indices: number[] = [];
  for (let i = 0; i < forms.length; i += 1) {
    if (doesMainFormMatchFilter(forms[i], char, opts)) {
      indices.push(i);
    }
  }
  return indices;
}

export function filterCharacters(
  characters: CharacterProfile[],
  opts: CharacterFilterOptions
): CharacterProfile[] {
  const q = (opts.query || '').trim().toLowerCase();
  return characters.filter((char) => {
    if (opts.rarityFilter && opts.rarityFilter !== 'all' && char.rarity !== opts.rarityFilter) {
      return false;
    }
    if (
      opts.factionFilter &&
      opts.factionFilter !== 'all' &&
      (char.faction || '').trim() !== opts.factionFilter
    ) {
      return false;
    }
    if (
      opts.nationFilter &&
      opts.nationFilter !== 'all' &&
      (char.nation || 'Chưa cập nhật').trim() !== opts.nationFilter
    ) {
      return false;
    }

    const forms = sanitizeCharacterElementForms(char.elementForms);
    if (resolveCharacterKind(char) === 'protagonist' && forms.length > 0) {
      return getMatchingMainFormIndices(char, opts).length > 0;
    }

    const allElKeys = resolveCharacterElementKeys(char);
    const baseRoleKey = resolveCharacterCombatRoleKey(char);
    const duoPartners = sanitizeCharacterDuoPartners(char.duoPartners);

    if (
      opts.elementFilter &&
      opts.elementFilter !== 'all' &&
      !allElKeys.includes(opts.elementFilter)
    ) {
      return false;
    }
    if (opts.combatRoleFilter && opts.combatRoleFilter !== 'all') {
      if (baseRoleKey !== opts.combatRoleFilter) {
        return false;
      }
    }
    const versionMatches = matchesVersionFilter(
      char.versionAdded,
      opts.versionMajorFilter || 'all',
      opts.versionExactFilter || 'all'
    );
    if (!versionMatches) {
      return false;
    }
    if (q) {
      const hay = [
        char.name,
        char.title,
        char.element,
        char.role,
        char.faction,
        char.nation || '',
        char.species || '',
        char.versionAdded || '',
        char.cv,
        ...duoPartners.flatMap((p) => [
          p.name,
          p.title || '',
          p.elementLabel || '',
          ELEMENT_META[p.elementKey].label,
          p.note || '',
        ]),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export const BOND_RELATION_PRESETS = [
  'Đồng đội',
  'Tri kỷ',
  'Bạn thân',
  'Chị em / Gia đình',
  'Đối thủ',
  'Cộng sự sân khấu',
  'Sư đồ',
  'Ân nhân',
] as const;

export interface ResolvedBondEntry {
  targetName: string;
  relation: string;
  note: string;
  targetCharacter: CharacterProfile | null;
  direction: 'direct' | 'incoming';
}

export function sanitizeCharacterBonds(raw: unknown): CharacterBond[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const cleaned: CharacterBond[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterBond>;
    const targetName = typeof rec.targetName === 'string' ? rec.targetName.trim().slice(0, 80) : '';
    const relation = typeof rec.relation === 'string' ? rec.relation.trim().slice(0, 60) : '';
    const note = typeof rec.note === 'string' ? rec.note.trim().slice(0, 300) : '';
    if (!targetName || !relation) continue;
    const dedupKey = `${targetName.toLowerCase()}::${relation.toLowerCase()}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    cleaned.push(note ? { targetName, relation, note } : { targetName, relation });
    if (cleaned.length >= 20) break;
  }
  return cleaned;
}

export function resolveCharacterBonds(
  character: CharacterProfile,
  allCharacters: CharacterProfile[]
): { direct: ResolvedBondEntry[]; incoming: ResolvedBondEntry[] } {
  const byNameLower = new Map<string, CharacterProfile>();
  for (const c of allCharacters) {
    byNameLower.set(c.name.trim().toLowerCase(), c);
  }

  const directList = sanitizeCharacterBonds(character.bonds);
  const directTargets = new Set<string>();
  const direct: ResolvedBondEntry[] = directList.map((b) => {
    const key = b.targetName.toLowerCase();
    directTargets.add(key);
    return {
      targetName: b.targetName,
      relation: b.relation,
      note: b.note || '',
      targetCharacter: byNameLower.get(key) || null,
      direction: 'direct',
    };
  });

  const selfLower = character.name.trim().toLowerCase();
  const incoming: ResolvedBondEntry[] = [];
  for (const other of allCharacters) {
    const otherLower = other.name.trim().toLowerCase();
    if (otherLower === selfLower || directTargets.has(otherLower)) continue;
    const otherBonds = sanitizeCharacterBonds(other.bonds);
    for (const ob of otherBonds) {
      if (ob.targetName.toLowerCase() === selfLower) {
        incoming.push({
          targetName: other.name,
          relation: ob.relation,
          note: ob.note || '',
          targetCharacter: other,
          direction: 'incoming',
        });
        break;
      }
    }
  }

  return { direct, incoming };
}

export function getBondBadgeStyle(relation: string): string {
  const lower = relation.toLowerCase();
  if (/đối thủ|kình địch|rival|địch/.test(lower)) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (/gia đình|chị em|anh em|huyết thống|family|sister|brother/.test(lower)) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (/tri kỷ|bạn thân|bạn diễn|tình|ân nhân|friend/.test(lower)) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (/sư đồ|thầy|trò|mentor|chỉ huy/.test(lower)) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  }
  return 'bg-sky-50 text-sky-800 border-sky-200';
}
