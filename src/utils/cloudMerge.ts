import {
  CharacterProfile,
  GachaBanner,
  NewsSlide,
  PlotArc,
  PlotChapterNode,
  Skin,
  SkinCombo,
  WeaponProfile,
  WorkspaceSubmission,
} from '../types';
import { toSafeDocId } from './cloudPayload';
import {
  isValidCharacterSpecialKind,
  isValidCombatRoleKey,
  isValidElementKey,
  sanitizeCharacterBonds,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from './elementMeta';
import {
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from './characterKit';
import {
  normalizeWeaponRarity,
  sanitizeRecommendedTeams,
  sanitizeWeaponProfile,
  sanitizeWeaponStats,
} from './weaponMeta';

export interface LocalSeedBaseline {
  skins: Skin[];
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  combos: SkinCombo[];
  banners: GachaBanner[];
  newsSlides: NewsSlide[];
  plotArcs?: PlotArc[];
  plotNodes?: PlotChapterNode[];
}

export interface UnsubmittedLocalDiffs {
  skins: Skin[];
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  combos: SkinCombo[];
  banners: GachaBanner[];
  newsSlides: NewsSlide[];
  totalCount: number;
}

function stableSkinSignature(sk: Skin): string {
  return JSON.stringify({
    name: sk.name.trim(),
    character: sk.character.trim(),
    theme: (sk.theme || '').trim(),
    tier: sk.tier,
    acquisitionType: sk.acquisitionType,
    priceAmount: Number(sk.priceAmount) || 0,
    originalPrice: sk.originalPrice ?? null,
    priceCurrency: sk.priceCurrency,
    gachaPointCost: sk.gachaPointCost ?? null,
    bannerId: sk.bannerId ?? null,
    imageUrl: (sk.imageUrl || '').trim(),
    splashUrl: (sk.splashUrl || '').trim(),
    tagline: (sk.tagline || '').trim(),
    description: (sk.description || '').trim(),
    effectSummary: (sk.effectSummary || '').trim(),
    versionAdded: (sk.versionAdded || '').trim(),
    releaseDate: (sk.releaseDate || '').trim(),
    specialTag: sk.specialTag ?? null,
    crystalGemCost: sk.crystalGemCost ?? null,
  });
}

function stableCharSignature(ch: CharacterProfile): string {
  return JSON.stringify({
    name: ch.name.trim().toLowerCase(),
    title: (ch.title || '').trim(),
    rarity: ch.rarity,
    element: (ch.element || '').trim(),
    elementKey: ch.elementKey ?? null,
    role: (ch.role || '').trim(),
    combatRoleKey: ch.combatRoleKey ?? null,
    characterKind: ch.characterKind ?? 'standard',
    elementForms: sanitizeCharacterElementForms(ch.elementForms),
    duoPartners: sanitizeCharacterDuoPartners(ch.duoPartners),
    faction: (ch.faction || '').trim(),
    nation: (ch.nation || '').trim(),
    species: (ch.species || '').trim(),
    versionAdded: (ch.versionAdded || '').trim(),
    cv: (ch.cv || '').trim(),
    birthday: (ch.birthday || '').trim(),
    avatarUrl: (ch.avatarUrl || '').trim(),
    e6ImageUrl: (ch.e6ImageUrl || '').trim(),
    bio: (ch.bio || '').trim(),
    bonds: sanitizeCharacterBonds(ch.bonds),
    recommendedTeams: sanitizeRecommendedTeams(ch.recommendedTeams),
    recommendedWeaponIds: sanitizeRecommendedWeaponIds(ch.recommendedWeaponIds),
    kit: sanitizeCharacterKit(ch.kit) ?? null,
  });
}

function stableWeaponSignature(wp: WeaponProfile): string {
  return JSON.stringify({
    name: wp.name.trim(),
    rarity: wp.rarity,
    weaponType: (wp.weaponType || '').trim(),
    combatRoleKey: wp.combatRoleKey ?? null,
    elementKey: wp.elementKey ?? null,
    signatureCharacter: (wp.signatureCharacter || '').trim(),
    versionAdded: (wp.versionAdded || '').trim(),
    imageUrl: (wp.imageUrl || '').trim(),
    stats: sanitizeWeaponStats(wp.stats),
    passiveName: (wp.passiveName || '').trim(),
    passiveDescription: (wp.passiveDescription || '').trim(),
    description: (wp.description || '').trim(),
    releaseDate: (wp.releaseDate || '').trim(),
  });
}

function stableComboSignature(c: SkinCombo): string {
  return JSON.stringify({
    title: c.title.trim(),
    description: (c.description || '').trim(),
    skinIds: c.skinIds,
    priceCurrency: c.priceCurrency,
    comboPrice: Number(c.comboPrice) || 0,
    originalTotalPrice: Number(c.originalTotalPrice) || 0,
    badgeLabel: (c.badgeLabel || '').trim(),
    discountEndLabel: (c.discountEndLabel || '').trim(),
  });
}

function stableBannerSignature(b: GachaBanner): string {
  return JSON.stringify({
    title: b.title.trim(),
    subtitle: (b.subtitle || '').trim(),
    period: (b.period || '').trim(),
    kind: b.kind,
    featuredSkinIds: [...(b.featuredSkinIds || [])],
    heroImageUrl: (b.heroImageUrl || '').trim(),
    accentFrom: (b.accentFrom || '').trim(),
    accentTo: (b.accentTo || '').trim(),
  });
}

function stableNewsSignature(n: NewsSlide): string {
  return JSON.stringify({
    kicker: (n.kicker || '').trim(),
    title: n.title.trim(),
    subtitle: (n.subtitle || '').trim(),
    dateLabel: (n.dateLabel || '').trim(),
    imageUrl: (n.imageUrl || '').trim(),
    actionLabel: (n.actionLabel || '').trim(),
    targetTab: n.targetTab,
    targetBannerId: n.targetBannerId ?? null,
    targetSkinId: n.targetSkinId ?? null,
  });
}

function stableCharStructureSignature(ch: CharacterProfile): string {
  const forms = sanitizeCharacterElementForms(ch.elementForms).map((f) => ({
    id: f.id,
    formName: f.formName.trim(),
    elementKey: f.elementKey,
    elementLabel: (f.elementLabel || '').trim(),
    combatRoleKey: f.combatRoleKey ?? null,
    roleLabel: (f.roleLabel || '').trim(),
    versionAdded: (f.versionAdded || '').trim(),
    hasAvatar: Boolean(f.avatarUrl && f.avatarUrl.trim()),
    hasE6: Boolean(f.e6ImageUrl && f.e6ImageUrl.trim()),
  }));
  const partners = sanitizeCharacterDuoPartners(ch.duoPartners).map((p) => ({
    name: p.name.trim(),
    elementKey: p.elementKey,
    elementLabel: (p.elementLabel || '').trim(),
    title: (p.title || '').trim(),
    hasAvatar: Boolean(p.avatarUrl && p.avatarUrl.trim()),
  }));
  return JSON.stringify({
    name: ch.name.trim().toLowerCase(),
    title: (ch.title || '').trim(),
    rarity: ch.rarity,
    element: (ch.element || '').trim(),
    elementKey: ch.elementKey ?? null,
    role: (ch.role || '').trim(),
    combatRoleKey: ch.combatRoleKey ?? null,
    characterKind: ch.characterKind ?? 'standard',
    elementForms: forms,
    duoPartners: partners,
    faction: (ch.faction || '').trim(),
    nation: (ch.nation || '').trim(),
    species: (ch.species || '').trim(),
    versionAdded: (ch.versionAdded || '').trim(),
    cv: (ch.cv || '').trim(),
    birthday: (ch.birthday || '').trim(),
    hasAvatar: Boolean(ch.avatarUrl && ch.avatarUrl.trim()),
    hasE6: Boolean(ch.e6ImageUrl && ch.e6ImageUrl.trim()),
    bio: (ch.bio || '').trim(),
    bonds: sanitizeCharacterBonds(ch.bonds),
    recommendedTeams: sanitizeRecommendedTeams(ch.recommendedTeams),
    recommendedWeaponIds: sanitizeRecommendedWeaponIds(ch.recommendedWeaponIds),
    kit: sanitizeCharacterKit(ch.kit) ?? null,
  });
}

export function parseSkinFromPayload(
  raw: Record<string, unknown>,
  fallbackId = ''
): Skin {
  const sk: Skin = {
    id: String(raw.id || fallbackId),
    name: String(raw.name || 'Trang phục'),
    character: String(raw.character || 'Nhân vật'),
    theme: String(raw.theme || 'Bộ sưu tập'),
    tier: raw.tier === 'crystal' ? 'crystal' : raw.tier === 4 ? 4 : 5,
    acquisitionType:
      raw.acquisitionType === 'normal' ||
      raw.acquisitionType === 'special' ||
      raw.acquisitionType === 'free'
        ? raw.acquisitionType
        : 'gacha',
    priceAmount: Math.max(0, Number(raw.priceAmount) || 0),
    priceCurrency: (raw.priceCurrency || 'gacha_points') as Skin['priceCurrency'],
    imageUrl: String(raw.imageUrl || ''),
    tagline: String(raw.tagline || ''),
    description: String(raw.description || ''),
    releaseDate: String(raw.releaseDate || '2026-12-01'),
  };
  if (typeof raw.originalPrice === 'number') sk.originalPrice = raw.originalPrice;
  if (typeof raw.discountEndLabel === 'string' && raw.discountEndLabel) {
    sk.discountEndLabel = raw.discountEndLabel;
  }
  if (typeof raw.gachaPointCost === 'number') sk.gachaPointCost = raw.gachaPointCost;
  if (typeof raw.bannerId === 'string' && raw.bannerId) sk.bannerId = raw.bannerId;
  if (typeof raw.splashUrl === 'string' && raw.splashUrl) sk.splashUrl = raw.splashUrl;
  if (typeof raw.effectSummary === 'string' && raw.effectSummary) {
    sk.effectSummary = raw.effectSummary;
  }
  if (typeof raw.versionAdded === 'string' && raw.versionAdded) {
    sk.versionAdded = raw.versionAdded;
  }
  if (raw.specialTag === 'crystal' || raw.tier === 'crystal') {
    sk.specialTag = 'crystal';
    sk.crystalGemCost =
      typeof raw.crystalGemCost === 'number' && raw.crystalGemCost > 0
        ? Math.round(raw.crystalGemCost)
        : 1;
  } else if (raw.specialTag === 'battle_pass') {
    sk.specialTag = 'battle_pass';
    sk.tier = 5;
  }
  return sk;
}

export function parseCharacterFromPayload(raw: Record<string, unknown>): CharacterProfile {
  const parsedForms = sanitizeCharacterElementForms(raw.elementForms);
  const parsedPartners = sanitizeCharacterDuoPartners(raw.duoPartners);
  const item: CharacterProfile = {
    name: String(raw.name || ''),
    title: String(raw.title || ''),
    rarity: raw.rarity === 4 ? 4 : 5,
    element: String(raw.element || 'Tinh Tú'),
    role: String(raw.role || ''),
    faction: String(raw.faction || ''),
    cv: String(raw.cv || ''),
    birthday: String(raw.birthday || ''),
    avatarUrl: String(raw.avatarUrl || ''),
    bio: String(raw.bio || ''),
  };
  if (isValidElementKey(raw.elementKey)) item.elementKey = raw.elementKey;
  if (isValidCombatRoleKey(raw.combatRoleKey)) item.combatRoleKey = raw.combatRoleKey;
  if (isValidCharacterSpecialKind(raw.characterKind) && raw.characterKind !== 'standard') {
    item.characterKind = raw.characterKind;
  }
  if (parsedForms.length > 0) item.elementForms = parsedForms;
  if (parsedPartners.length > 0) item.duoPartners = parsedPartners;
  if (typeof raw.nation === 'string' && raw.nation) item.nation = raw.nation;
  if (typeof raw.species === 'string' && raw.species) item.species = raw.species;
  if (typeof raw.versionAdded === 'string' && raw.versionAdded) {
    item.versionAdded = raw.versionAdded;
  }
  if (typeof raw.e6ImageUrl === 'string' && raw.e6ImageUrl) item.e6ImageUrl = raw.e6ImageUrl;
  const parsedBonds = sanitizeCharacterBonds(raw.bonds);
  if (parsedBonds.length > 0) item.bonds = parsedBonds;
  const parsedTeams = sanitizeRecommendedTeams(raw.recommendedTeams);
  if (parsedTeams.length > 0) item.recommendedTeams = parsedTeams;
  const parsedRecWeapons = sanitizeRecommendedWeaponIds(raw.recommendedWeaponIds);
  if (parsedRecWeapons.length > 0) item.recommendedWeaponIds = parsedRecWeapons;
  const parsedKit = sanitizeCharacterKit(raw.kit);
  if (parsedKit) item.kit = parsedKit;
  return item;
}

export function parseWeaponFromPayload(
  raw: Record<string, unknown>,
  fallbackId = ''
): WeaponProfile {
  const wp: WeaponProfile = {
    id: String(raw.id || fallbackId),
    name: String(raw.name || 'Odoramenta'),
    rarity: normalizeWeaponRarity(raw.rarity),
    weaponType: String(raw.weaponType || 'Odoramenta'),
    imageUrl: String(raw.imageUrl || ''),
    stats: sanitizeWeaponStats(raw.stats),
    passiveDescription: String(raw.passiveDescription || ''),
  };
  if (isValidCombatRoleKey(raw.combatRoleKey)) wp.combatRoleKey = raw.combatRoleKey;
  if (isValidElementKey(raw.elementKey)) wp.elementKey = raw.elementKey;
  if (typeof raw.signatureCharacter === 'string' && raw.signatureCharacter) {
    wp.signatureCharacter = raw.signatureCharacter;
  }
  if (typeof raw.versionAdded === 'string' && raw.versionAdded) {
    wp.versionAdded = raw.versionAdded;
  }
  if (typeof raw.passiveName === 'string' && raw.passiveName) {
    wp.passiveName = raw.passiveName;
  }
  if (typeof raw.description === 'string' && raw.description) {
    wp.description = raw.description;
  }
  if (typeof raw.releaseDate === 'string' && raw.releaseDate) {
    wp.releaseDate = raw.releaseDate;
  }
  return wp;
}

export function parseComboFromPayload(
  raw: Record<string, unknown>,
  fallbackId = ''
): SkinCombo {
  return {
    id: String(raw.id || fallbackId),
    title: String(raw.title || 'Combo 2 Skin'),
    description: String(raw.description || ''),
    skinIds: Array.isArray(raw.skinIds) ? raw.skinIds.map(String).slice(0, 2) : ['', ''],
    priceCurrency: raw.priceCurrency === 'stone_star' ? 'stone_star' : 'stone_normal',
    comboPrice: Math.max(0, Number(raw.comboPrice) || 0),
    originalTotalPrice: Math.max(0, Number(raw.originalTotalPrice) || 0),
    ...(typeof raw.badgeLabel === 'string' && raw.badgeLabel
      ? { badgeLabel: raw.badgeLabel }
      : {}),
    ...(typeof raw.discountEndLabel === 'string' && raw.discountEndLabel
      ? { discountEndLabel: raw.discountEndLabel }
      : {}),
  };
}

export function parseBannerFromPayload(
  raw: Record<string, unknown>,
  fallbackId = ''
): GachaBanner {
  return {
    id: String(raw.id || fallbackId),
    title: String(raw.title || 'Banner Gacha'),
    subtitle: String(raw.subtitle || ''),
    period: String(raw.period || 'Giới hạn'),
    kind: raw.kind === 'normal' ? 'normal' : 'limit',
    featuredSkinIds: Array.isArray(raw.featuredSkinIds) ? raw.featuredSkinIds.map(String) : [],
    heroImageUrl: String(raw.heroImageUrl || ''),
    accentFrom: String(raw.accentFrom || '#1E1B4B'),
    accentTo: String(raw.accentTo || '#9A3412'),
  };
}

export function parseNewsFromPayload(
  raw: Record<string, unknown>,
  fallbackId = ''
): NewsSlide {
  return {
    id: String(raw.id || fallbackId),
    kicker: String(raw.kicker || 'Tin Mới'),
    title: String(raw.title || 'Thông báo'),
    subtitle: String(raw.subtitle || ''),
    dateLabel: String(raw.dateLabel || 'Mới Cập Nhật'),
    imageUrl: String(raw.imageUrl || ''),
    actionLabel: String(raw.actionLabel || 'Xem Ngay'),
    targetTab: (raw.targetTab || 'recommended') as NewsSlide['targetTab'],
    ...(typeof raw.targetBannerId === 'string' && raw.targetBannerId
      ? { targetBannerId: raw.targetBannerId }
      : {}),
    ...(typeof raw.targetSkinId === 'string' && raw.targetSkinId
      ? { targetSkinId: raw.targetSkinId }
      : {}),
  };
}

export function makeDirtyEntityKey(
  entityType: WorkspaceSubmission['entityType'],
  idOrName: string
): string {
  const clean =
    entityType === 'character'
      ? idOrName.trim().toLowerCase()
      : idOrName.trim();
  return `${entityType}:${clean}`;
}

export function findUnsubmittedLocalDiffs(
  localData: LocalSeedBaseline,
  cloudData: LocalSeedBaseline,
  seedData: LocalSeedBaseline,
  dirtyKeys?: string[]
): UnsubmittedLocalDiffs {
  const dirtySet = new Set(dirtyKeys || []);
  const checkAllAgainstSeed = dirtyKeys === undefined;

  const cloudSkinMap = new Map(cloudData.skins.map((s) => [s.id, s]));
  const seedSkinMap = new Map(seedData.skins.map((s) => [s.id, s]));

  const diffSkins = localData.skins.filter((sk) => {
    const dirty = dirtySet.has(makeDirtyEntityKey('skin', sk.id));
    const cloudMatch = cloudSkinMap.get(sk.id);
    if (cloudMatch && stableSkinSignature(sk) === stableSkinSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedSkinMap.get(sk.id);
    if (!seedMatch) {
      // Custom skin not in cloud and not a built-in seed skin
      return true;
    }
    // Seed skin modified locally compared to both seed and cloud
    return stableSkinSignature(sk) !== stableSkinSignature(seedMatch);
  });

  const cloudCharMap = new Map(
    cloudData.characters.map((c) => [c.name.trim().toLowerCase(), c])
  );
  const seedCharMap = new Map(
    seedData.characters.map((c) => [c.name.trim().toLowerCase(), c])
  );

  const diffChars = localData.characters.filter((ch) => {
    const keyName = ch.name.trim().toLowerCase();
    const dirty = dirtySet.has(makeDirtyEntityKey('character', keyName));
    const cloudMatch = cloudCharMap.get(keyName);
    if (cloudMatch && stableCharSignature(ch) === stableCharSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedCharMap.get(keyName);
    if (!seedMatch) return true;
    return stableCharSignature(ch) !== stableCharSignature(seedMatch);
  });

  const cloudComboMap = new Map(cloudData.combos.map((c) => [c.id, c]));
  const seedComboMap = new Map(seedData.combos.map((c) => [c.id, c]));
  const diffCombos = localData.combos.filter((c) => {
    const dirty = dirtySet.has(makeDirtyEntityKey('combo', c.id));
    const cloudMatch = cloudComboMap.get(c.id);
    if (cloudMatch && stableComboSignature(c) === stableComboSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedComboMap.get(c.id);
    if (!seedMatch) return true;
    return stableComboSignature(c) !== stableComboSignature(seedMatch);
  });

  const cloudBannerMap = new Map(cloudData.banners.map((b) => [b.id, b]));
  const seedBannerMap = new Map(seedData.banners.map((b) => [b.id, b]));
  const diffBanners = localData.banners.filter((b) => {
    const dirty = dirtySet.has(makeDirtyEntityKey('banner', b.id));
    const cloudMatch = cloudBannerMap.get(b.id);
    if (cloudMatch && stableBannerSignature(b) === stableBannerSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedBannerMap.get(b.id);
    if (!seedMatch) return true;
    return stableBannerSignature(b) !== stableBannerSignature(seedMatch);
  });

  const cloudNewsMap = new Map(cloudData.newsSlides.map((n) => [n.id, n]));
  const seedNewsMap = new Map(seedData.newsSlides.map((n) => [n.id, n]));
  const diffNews = localData.newsSlides.filter((n) => {
    const dirty = dirtySet.has(makeDirtyEntityKey('news', n.id));
    const cloudMatch = cloudNewsMap.get(n.id);
    if (cloudMatch && stableNewsSignature(n) === stableNewsSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedNewsMap.get(n.id);
    if (!seedMatch) return true;
    return stableNewsSignature(n) !== stableNewsSignature(seedMatch);
  });

  const cloudWeaponMap = new Map((cloudData.weapons || []).map((w) => [w.id, w]));
  const seedWeaponMap = new Map((seedData.weapons || []).map((w) => [w.id, w]));
  const diffWeapons = (localData.weapons || []).filter((wp) => {
    const dirty = dirtySet.has(makeDirtyEntityKey('weapon', wp.id));
    const cloudMatch = cloudWeaponMap.get(wp.id);
    if (cloudMatch && stableWeaponSignature(wp) === stableWeaponSignature(cloudMatch)) {
      return false;
    }
    if (dirty) return true;
    if (!checkAllAgainstSeed) return false;
    const seedMatch = seedWeaponMap.get(wp.id);
    if (!seedMatch) return true;
    return stableWeaponSignature(wp) !== stableWeaponSignature(seedMatch);
  });

  const totalCount =
    diffSkins.length +
    diffChars.length +
    diffWeapons.length +
    diffCombos.length +
    diffBanners.length +
    diffNews.length;

  return {
    skins: diffSkins,
    characters: diffChars,
    weapons: diffWeapons,
    combos: diffCombos,
    banners: diffBanners,
    newsSlides: diffNews,
    totalCount,
  };
}

export function filterUnsubmittedDiffsAgainstPendingSubmissions(
  diffs: UnsubmittedLocalDiffs,
  submissions: WorkspaceSubmission[]
): UnsubmittedLocalDiffs {
  const pendingSubs = submissions.filter((s) => s.status === 'pending');
  if (pendingSubs.length === 0) return diffs;

  const isSkinCovered = (sk: Skin) =>
    pendingSubs.some((sub) => {
      if (sub.entityType !== 'skin') return false;
      const parsed = parseSkinFromPayload(sub.payload || {}, sub.targetId);
      if (sub.targetId !== sk.id && parsed.id !== sk.id) return false;
      return (
        stableSkinSignature(sk) === stableSkinSignature(parsed) ||
        (sk.name.trim() === parsed.name.trim() &&
          sk.character.trim() === parsed.character.trim() &&
          Boolean(sk.imageUrl?.trim()) === Boolean(parsed.imageUrl?.trim()))
      );
    });

  const isCharCovered = (ch: CharacterProfile) => {
    const chDocId = toSafeDocId('char', ch.name);
    const chNameKey = ch.name.trim().toLowerCase();
    return pendingSubs.some((sub) => {
      if (sub.entityType !== 'character') return false;
      const parsed = parseCharacterFromPayload(sub.payload || {});
      const sameTarget =
        sub.targetId === chDocId || parsed.name.trim().toLowerCase() === chNameKey;
      if (!sameTarget) return false;
      return (
        stableCharSignature(ch) === stableCharSignature(parsed) ||
        stableCharStructureSignature(ch) === stableCharStructureSignature(parsed)
      );
    });
  };

  const isWeaponCovered = (wp: WeaponProfile) =>
    pendingSubs.some((sub) => {
      if (sub.entityType !== 'weapon') return false;
      const parsed = parseWeaponFromPayload(sub.payload || {}, sub.targetId);
      if (sub.targetId !== wp.id && parsed.id !== wp.id) return false;
      return (
        stableWeaponSignature(wp) === stableWeaponSignature(parsed) ||
        (wp.name.trim() === parsed.name.trim() &&
          Boolean(wp.imageUrl?.trim()) === Boolean(parsed.imageUrl?.trim()) &&
          wp.passiveDescription.trim() === parsed.passiveDescription.trim())
      );
    });

  const isComboCovered = (c: SkinCombo) =>
    pendingSubs.some((sub) => {
      if (sub.entityType !== 'combo') return false;
      const parsed = parseComboFromPayload(sub.payload || {}, sub.targetId);
      return (
        (sub.targetId === c.id || parsed.id === c.id) &&
        stableComboSignature(c) === stableComboSignature(parsed)
      );
    });

  const isBannerCovered = (b: GachaBanner) =>
    pendingSubs.some((sub) => {
      if (sub.entityType !== 'banner') return false;
      const parsed = parseBannerFromPayload(sub.payload || {}, sub.targetId);
      if (sub.targetId !== b.id && parsed.id !== b.id) return false;
      return (
        stableBannerSignature(b) === stableBannerSignature(parsed) ||
        (b.title.trim() === parsed.title.trim() &&
          b.period.trim() === parsed.period.trim() &&
          JSON.stringify(b.featuredSkinIds) === JSON.stringify(parsed.featuredSkinIds))
      );
    });

  const isNewsCovered = (n: NewsSlide) =>
    pendingSubs.some((sub) => {
      if (sub.entityType !== 'news') return false;
      const parsed = parseNewsFromPayload(sub.payload || {}, sub.targetId);
      if (sub.targetId !== n.id && parsed.id !== n.id) return false;
      return (
        stableNewsSignature(n) === stableNewsSignature(parsed) ||
        (n.title.trim() === parsed.title.trim() && n.subtitle.trim() === parsed.subtitle.trim())
      );
    });

  const skins = diffs.skins.filter((s) => !isSkinCovered(s));
  const characters = diffs.characters.filter((c) => !isCharCovered(c));
  const weapons = (diffs.weapons || []).filter((w) => !isWeaponCovered(w));
  const combos = diffs.combos.filter((c) => !isComboCovered(c));
  const banners = diffs.banners.filter((b) => !isBannerCovered(b));
  const newsSlides = diffs.newsSlides.filter((n) => !isNewsCovered(n));

  const totalCount =
    skins.length +
    characters.length +
    weapons.length +
    combos.length +
    banners.length +
    newsSlides.length;

  return {
    skins,
    characters,
    weapons,
    combos,
    banners,
    newsSlides,
    totalCount,
  };
}

export interface CloudSyncComparisonStats {
  skinCount: number;
  charCount: number;
  weaponCount: number;
  e6Count: number;
  bondCharCount: number;
  totalBondCount: number;
  bannerCount: number;
  comboCount: number;
  newsCount: number;
}

export interface SessionSeenCloudState {
  skinIds: Set<string>;
  charKeys: Set<string>;
  charHadE6Keys: Set<string>;
  charHadBondKeys: Set<string>;
  charHadVersionKeys: Set<string>;
  charHadTeamKeys: Set<string>;
  charHadRoleKeys: Set<string>;
  charHadFormKeys: Set<string>;
  charHadDuoKeys: Set<string>;
  charHadRecWeaponKeys: Set<string>;
  charHadKitKeys: Set<string>;
  weaponIds: Set<string>;
  weaponHadRoleIds: Set<string>;
  comboIds: Set<string>;
  bannerIds: Set<string>;
  newsIds: Set<string>;
}

export function createSessionSeenCloudState(): SessionSeenCloudState {
  return {
    skinIds: new Set<string>(),
    charKeys: new Set<string>(),
    charHadE6Keys: new Set<string>(),
    charHadBondKeys: new Set<string>(),
    charHadVersionKeys: new Set<string>(),
    charHadTeamKeys: new Set<string>(),
    charHadRoleKeys: new Set<string>(),
    charHadFormKeys: new Set<string>(),
    charHadDuoKeys: new Set<string>(),
    charHadRecWeaponKeys: new Set<string>(),
    charHadKitKeys: new Set<string>(),
    weaponIds: new Set<string>(),
    weaponHadRoleIds: new Set<string>(),
    comboIds: new Set<string>(),
    bannerIds: new Set<string>(),
    newsIds: new Set<string>(),
  };
}

export function summarizeSeedBaseline(
  data: Pick<
    LocalSeedBaseline,
    'skins' | 'characters' | 'weapons' | 'combos' | 'banners' | 'newsSlides'
  >
): CloudSyncComparisonStats {
  let e6Count = 0;
  let bondCharCount = 0;
  let totalBondCount = 0;

  for (const ch of data.characters) {
    if (ch.e6ImageUrl && ch.e6ImageUrl.trim()) {
      e6Count += 1;
    }
    const cleanBonds = sanitizeCharacterBonds(ch.bonds);
    if (cleanBonds.length > 0) {
      bondCharCount += 1;
      totalBondCount += cleanBonds.length;
    }
  }

  return {
    skinCount: data.skins.length,
    charCount: data.characters.length,
    weaponCount: (data.weapons || []).length,
    e6Count,
    bondCharCount,
    totalBondCount,
    bannerCount: data.banners.length,
    comboCount: data.combos.length,
    newsCount: data.newsSlides.length,
  };
}

export function mergeWorkspaceStateFromCloud(
  localData: LocalSeedBaseline,
  cloudPartial: Partial<LocalSeedBaseline>,
  seedData: LocalSeedBaseline,
  seenState: SessionSeenCloudState,
  dirtyKeys?: string[],
  options?: { authoritativeCloud?: boolean }
): {
  merged: LocalSeedBaseline;
  resolvedDirtyKeys: string[];
} {
  const dirtySet = new Set(dirtyKeys || []);
  const authoritativeCloud = Boolean(options?.authoritativeCloud);

  // 1. Skins
  let nextSkins = localData.skins;
  if (cloudPartial.skins !== undefined) {
    const localSkinMap = new Map(localData.skins.map((s) => [s.id, s]));
    const seedSkinMap = new Map(seedData.skins.map((s) => [s.id, s]));
    const cloudSkinIds = new Set(cloudPartial.skins.map((s) => s.id));

    const mergedSkins: Skin[] = [];
    for (const cloudSkin of cloudPartial.skins) {
      const localMatch = localSkinMap.get(cloudSkin.id);
      const dirtyKey = makeDirtyEntityKey('skin', cloudSkin.id);
      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableSkinSignature(localMatch) === stableSkinSignature(cloudSkin)) {
          dirtySet.delete(dirtyKey);
          mergedSkins.push(cloudSkin);
        } else {
          mergedSkins.push(localMatch);
        }
      } else {
        mergedSkins.push(cloudSkin);
      }
    }

    for (const localSkin of localData.skins) {
      if (cloudSkinIds.has(localSkin.id)) continue;
      const dirtyKey = makeDirtyEntityKey('skin', localSkin.id);
      if (authoritativeCloud) {
        if (dirtySet.has(dirtyKey)) {
          mergedSkins.push(localSkin);
        }
        continue;
      }
      if (seenState.skinIds.has(localSkin.id) && !dirtySet.has(dirtyKey)) {
        // Cloud genuinely deleted an item that existed on Cloud in this session
        continue;
      }
      const seedMatch = seedSkinMap.get(localSkin.id);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableSkinSignature(localSkin) === stableSkinSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.skins.length > 0) {
        continue;
      }
      mergedSkins.push(localSkin);
    }

    seenState.skinIds = new Set(cloudSkinIds);
    nextSkins = mergedSkins;
  }

  // 2. Characters (explicitly preserves local e6ImageUrl & bonds if Cloud copy lacks them!)
  let nextChars = localData.characters;
  if (cloudPartial.characters !== undefined) {
    const localCharMap = new Map(
      localData.characters.map((c) => [c.name.trim().toLowerCase(), c])
    );
    const seedCharMap = new Map(
      seedData.characters.map((c) => [c.name.trim().toLowerCase(), c])
    );
    const cloudCharKeys = new Set<string>();
    const nextCloudHadE6 = new Set<string>();
    const nextCloudHadBonds = new Set<string>();
    const nextCloudHadVersions = new Set<string>();
    const nextCloudHadTeams = new Set<string>();
    const nextCloudHadRoles = new Set<string>();
    const nextCloudHadForms = new Set<string>();
    const nextCloudHadDuos = new Set<string>();
    const nextCloudHadRecWeapons = new Set<string>();
    const nextCloudHadKits = new Set<string>();

    const mergedChars: CharacterProfile[] = [];
    for (const cloudChar of cloudPartial.characters) {
      const key = cloudChar.name.trim().toLowerCase();
      cloudCharKeys.add(key);
      const cloudHasE6 = Boolean(cloudChar.e6ImageUrl && cloudChar.e6ImageUrl.trim());
      const cloudBonds = sanitizeCharacterBonds(cloudChar.bonds);
      const cloudHasBonds = cloudBonds.length > 0;
      const cloudHasVersion = Boolean(cloudChar.versionAdded && cloudChar.versionAdded.trim());
      const cloudTeams = sanitizeRecommendedTeams(cloudChar.recommendedTeams);
      const cloudHasTeams = cloudTeams.length > 0;
      const cloudHasRoleKey = isValidCombatRoleKey(cloudChar.combatRoleKey);
      const cloudForms = sanitizeCharacterElementForms(cloudChar.elementForms);
      const cloudHasForms = cloudForms.length > 0;
      const cloudPartners = sanitizeCharacterDuoPartners(cloudChar.duoPartners);
      const cloudHasPartners = cloudPartners.length > 0;
      const cloudRecWeapons = sanitizeRecommendedWeaponIds(cloudChar.recommendedWeaponIds);
      const cloudHasRecWeapons = cloudRecWeapons.length > 0;
      const cloudKit = sanitizeCharacterKit(cloudChar.kit);
      const cloudHasKit = Boolean(cloudKit);
      if (cloudHasE6) nextCloudHadE6.add(key);
      if (cloudHasBonds) nextCloudHadBonds.add(key);
      if (cloudHasVersion) nextCloudHadVersions.add(key);
      if (cloudHasTeams) nextCloudHadTeams.add(key);
      if (cloudHasRoleKey) nextCloudHadRoles.add(key);
      if (cloudHasForms) nextCloudHadForms.add(key);
      if (cloudHasPartners) nextCloudHadDuos.add(key);
      if (cloudHasRecWeapons) nextCloudHadRecWeapons.add(key);
      if (cloudHasKit) nextCloudHadKits.add(key);

      const localMatch = localCharMap.get(key);
      const dirtyKey = makeDirtyEntityKey('character', key);

      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableCharSignature(localMatch) === stableCharSignature(cloudChar)) {
          dirtySet.delete(dirtyKey);
          mergedChars.push(cloudChar);
        } else {
          mergedChars.push(localMatch);
        }
        continue;
      }

      if (localMatch && authoritativeCloud) {
        mergedChars.push({ ...cloudChar });
        continue;
      }

      if (localMatch) {
        const mergedChar: CharacterProfile = { ...cloudChar };
        if (!mergedChar.avatarUrl?.trim() && localMatch.avatarUrl?.trim()) {
          mergedChar.avatarUrl = localMatch.avatarUrl;
        }
        if (
          !cloudHasE6 &&
          localMatch.e6ImageUrl &&
          localMatch.e6ImageUrl.trim() &&
          !seenState.charHadE6Keys.has(key)
        ) {
          mergedChar.e6ImageUrl = localMatch.e6ImageUrl;
        }
        const localBonds = sanitizeCharacterBonds(localMatch.bonds);
        if (
          !cloudHasBonds &&
          localBonds.length > 0 &&
          !seenState.charHadBondKeys.has(key)
        ) {
          mergedChar.bonds = localBonds;
        }
        if (
          !cloudHasVersion &&
          localMatch.versionAdded &&
          localMatch.versionAdded.trim() &&
          !seenState.charHadVersionKeys.has(key)
        ) {
          mergedChar.versionAdded = localMatch.versionAdded;
        }
        const localTeams = sanitizeRecommendedTeams(localMatch.recommendedTeams);
        if (
          !cloudHasTeams &&
          localTeams.length > 0 &&
          !seenState.charHadTeamKeys.has(key)
        ) {
          mergedChar.recommendedTeams = localTeams;
        }
        if (
          !cloudHasRoleKey &&
          isValidCombatRoleKey(localMatch.combatRoleKey) &&
          !seenState.charHadRoleKeys.has(key)
        ) {
          mergedChar.combatRoleKey = localMatch.combatRoleKey;
        }
        const localForms = sanitizeCharacterElementForms(localMatch.elementForms);
        if (
          !cloudHasForms &&
          localForms.length > 0 &&
          !seenState.charHadFormKeys.has(key)
        ) {
          mergedChar.characterKind = isValidCharacterSpecialKind(localMatch.characterKind)
            ? localMatch.characterKind
            : 'protagonist';
          mergedChar.elementForms = localForms;
        }
        const localPartners = sanitizeCharacterDuoPartners(localMatch.duoPartners);
        if (localPartners.length > 0) {
          if (!cloudHasPartners && !seenState.charHadDuoKeys.has(key)) {
            mergedChar.characterKind = 'duo';
            mergedChar.duoPartners = localPartners;
          } else if (cloudHasPartners) {
            mergedChar.duoPartners = cloudPartners.map((cp, idx) => ({
              ...cp,
              avatarUrl: cp.avatarUrl || localPartners[idx]?.avatarUrl,
            }));
          }
        }
        const localRecWeapons = sanitizeRecommendedWeaponIds(localMatch.recommendedWeaponIds);
        if (
          !cloudHasRecWeapons &&
          localRecWeapons.length > 0 &&
          !seenState.charHadRecWeaponKeys.has(key)
        ) {
          mergedChar.recommendedWeaponIds = localRecWeapons;
        }
        const localKit = sanitizeCharacterKit(localMatch.kit);
        if (!cloudHasKit && localKit && !seenState.charHadKitKeys.has(key)) {
          mergedChar.kit = localKit;
        }
        mergedChars.push(mergedChar);
      } else {
        mergedChars.push(cloudChar);
      }
    }

    for (const localChar of localData.characters) {
      const key = localChar.name.trim().toLowerCase();
      if (cloudCharKeys.has(key)) continue;
      const dirtyKey = makeDirtyEntityKey('character', key);
      if (authoritativeCloud) {
        if (dirtySet.has(dirtyKey)) {
          mergedChars.push(localChar);
        }
        continue;
      }
      if (seenState.charKeys.has(key) && !dirtySet.has(dirtyKey)) {
        continue;
      }
      const seedMatch = seedCharMap.get(key);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableCharSignature(localChar) === stableCharSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.characters.length > 0) {
        continue;
      }
      mergedChars.push(localChar);
    }

    seenState.charKeys = cloudCharKeys;
    seenState.charHadE6Keys = nextCloudHadE6;
    seenState.charHadBondKeys = nextCloudHadBonds;
    seenState.charHadVersionKeys = nextCloudHadVersions;
    seenState.charHadTeamKeys = nextCloudHadTeams;
    seenState.charHadRoleKeys = nextCloudHadRoles;
    seenState.charHadFormKeys = nextCloudHadForms;
    seenState.charHadDuoKeys = nextCloudHadDuos;
    seenState.charHadRecWeaponKeys = nextCloudHadRecWeapons;
    seenState.charHadKitKeys = nextCloudHadKits;
    nextChars = mergedChars;
  }

  // 3. Combos
  let nextCombos = localData.combos;
  if (cloudPartial.combos !== undefined) {
    const localMap = new Map(localData.combos.map((c) => [c.id, c]));
    const seedMap = new Map(seedData.combos.map((c) => [c.id, c]));
    const cloudIds = new Set(cloudPartial.combos.map((c) => c.id));
    const mergedCombos: SkinCombo[] = [];

    for (const cloudCombo of cloudPartial.combos) {
      const localMatch = localMap.get(cloudCombo.id);
      const dirtyKey = makeDirtyEntityKey('combo', cloudCombo.id);
      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableComboSignature(localMatch) === stableComboSignature(cloudCombo)) {
          dirtySet.delete(dirtyKey);
          mergedCombos.push(cloudCombo);
        } else {
          mergedCombos.push(localMatch);
        }
      } else {
        mergedCombos.push(cloudCombo);
      }
    }

    for (const localCombo of localData.combos) {
      if (cloudIds.has(localCombo.id)) continue;
      const dirtyKey = makeDirtyEntityKey('combo', localCombo.id);
      if (authoritativeCloud) {
        if (dirtySet.has(dirtyKey)) mergedCombos.push(localCombo);
        continue;
      }
      if (seenState.comboIds.has(localCombo.id) && !dirtySet.has(dirtyKey)) continue;
      const seedMatch = seedMap.get(localCombo.id);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableComboSignature(localCombo) === stableComboSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.combos.length > 0) continue;
      mergedCombos.push(localCombo);
    }

    seenState.comboIds = cloudIds;
    nextCombos = mergedCombos;
  }

  // 4. Banners
  let nextBanners = localData.banners;
  if (cloudPartial.banners !== undefined) {
    const localMap = new Map(localData.banners.map((b) => [b.id, b]));
    const seedMap = new Map(seedData.banners.map((b) => [b.id, b]));
    const cloudIds = new Set(cloudPartial.banners.map((b) => b.id));
    const mergedBanners: GachaBanner[] = [];

    for (const cloudBanner of cloudPartial.banners) {
      const localMatch = localMap.get(cloudBanner.id);
      const dirtyKey = makeDirtyEntityKey('banner', cloudBanner.id);
      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableBannerSignature(localMatch) === stableBannerSignature(cloudBanner)) {
          dirtySet.delete(dirtyKey);
          mergedBanners.push(cloudBanner);
        } else {
          mergedBanners.push(localMatch);
        }
      } else {
        mergedBanners.push(cloudBanner);
      }
    }

    for (const localBanner of localData.banners) {
      if (cloudIds.has(localBanner.id)) continue;
      const dirtyKey = makeDirtyEntityKey('banner', localBanner.id);
      if (authoritativeCloud && cloudPartial.banners.length > 0) {
        if (dirtySet.has(dirtyKey)) mergedBanners.push(localBanner);
        continue;
      }
      if (seenState.bannerIds.has(localBanner.id) && !dirtySet.has(dirtyKey)) continue;
      const seedMatch = seedMap.get(localBanner.id);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableBannerSignature(localBanner) === stableBannerSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.banners.length > 0) continue;
      mergedBanners.push(localBanner);
    }

    seenState.bannerIds = cloudIds;
    if (mergedBanners.length > 0) {
      nextBanners = mergedBanners;
    }
  }

  // 5. News slides
  let nextNews = localData.newsSlides;
  if (cloudPartial.newsSlides !== undefined) {
    const localMap = new Map(localData.newsSlides.map((n) => [n.id, n]));
    const seedMap = new Map(seedData.newsSlides.map((n) => [n.id, n]));
    const cloudIds = new Set(cloudPartial.newsSlides.map((n) => n.id));
    const mergedNews: NewsSlide[] = [];

    for (const cloudSlide of cloudPartial.newsSlides) {
      const localMatch = localMap.get(cloudSlide.id);
      const dirtyKey = makeDirtyEntityKey('news', cloudSlide.id);
      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableNewsSignature(localMatch) === stableNewsSignature(cloudSlide)) {
          dirtySet.delete(dirtyKey);
          mergedNews.push(cloudSlide);
        } else {
          mergedNews.push(localMatch);
        }
      } else {
        mergedNews.push(cloudSlide);
      }
    }

    for (const localSlide of localData.newsSlides) {
      if (cloudIds.has(localSlide.id)) continue;
      const dirtyKey = makeDirtyEntityKey('news', localSlide.id);
      if (authoritativeCloud) {
        if (dirtySet.has(dirtyKey)) mergedNews.push(localSlide);
        continue;
      }
      if (seenState.newsIds.has(localSlide.id) && !dirtySet.has(dirtyKey)) continue;
      const seedMatch = seedMap.get(localSlide.id);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableNewsSignature(localSlide) === stableNewsSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.newsSlides.length > 0) continue;
      mergedNews.push(localSlide);
    }

    seenState.newsIds = cloudIds;
    nextNews = mergedNews;
  }

  // 6. Weapons
  let nextWeapons = localData.weapons || [];
  if (cloudPartial.weapons !== undefined) {
    const localMap = new Map(nextWeapons.map((w) => [w.id, w]));
    const seedMap = new Map((seedData.weapons || []).map((w) => [w.id, w]));
    const cloudIds = new Set(cloudPartial.weapons.map((w) => w.id));
    const nextCloudHadWeaponRoles = new Set<string>();
    const mergedWeapons: WeaponProfile[] = [];

    for (const cloudWp of cloudPartial.weapons) {
      const cloudHasRole = isValidCombatRoleKey(cloudWp.combatRoleKey);
      if (cloudHasRole) nextCloudHadWeaponRoles.add(cloudWp.id);
      const localMatch = localMap.get(cloudWp.id);
      const dirtyKey = makeDirtyEntityKey('weapon', cloudWp.id);
      if (localMatch && dirtySet.has(dirtyKey)) {
        if (stableWeaponSignature(localMatch) === stableWeaponSignature(cloudWp)) {
          dirtySet.delete(dirtyKey);
          mergedWeapons.push(cloudWp);
        } else {
          mergedWeapons.push(localMatch);
        }
        continue;
      }
      if (localMatch && authoritativeCloud) {
        mergedWeapons.push({ ...cloudWp });
        continue;
      }
      if (localMatch) {
        const mergedWp: WeaponProfile = { ...cloudWp };
        if (
          !cloudHasRole &&
          isValidCombatRoleKey(localMatch.combatRoleKey) &&
          !seenState.weaponHadRoleIds.has(cloudWp.id)
        ) {
          mergedWp.combatRoleKey = localMatch.combatRoleKey;
        }
        mergedWeapons.push(mergedWp);
      } else {
        mergedWeapons.push(cloudWp);
      }
    }

    for (const localWp of nextWeapons) {
      if (cloudIds.has(localWp.id)) continue;
      const dirtyKey = makeDirtyEntityKey('weapon', localWp.id);
      if (authoritativeCloud) {
        if (dirtySet.has(dirtyKey)) mergedWeapons.push(localWp);
        continue;
      }
      if (seenState.weaponIds.has(localWp.id) && !dirtySet.has(dirtyKey)) continue;
      const seedMatch = seedMap.get(localWp.id);
      const isUntouchedSeed =
        Boolean(seedMatch) &&
        stableWeaponSignature(localWp) === stableWeaponSignature(seedMatch!) &&
        !dirtySet.has(dirtyKey);
      if (isUntouchedSeed && cloudPartial.weapons.length > 0) continue;
      mergedWeapons.push(localWp);
    }

    seenState.weaponIds = cloudIds;
    seenState.weaponHadRoleIds = nextCloudHadWeaponRoles;
    nextWeapons = mergedWeapons;
  }

  return {
    merged: {
      skins: nextSkins,
      characters: nextChars,
      weapons: nextWeapons,
      combos: nextCombos,
      banners: nextBanners,
      newsSlides: nextNews,
    },
    resolvedDirtyKeys: Array.from(dirtySet),
  };
}

export function findChangedBanners(
  prevBanners: GachaBanner[],
  nextBanners: GachaBanner[]
): GachaBanner[] {
  const prevMap = new Map(prevBanners.map((b) => [b.id, stableBannerSignature(b)]));
  return nextBanners.filter((b) => prevMap.get(b.id) !== stableBannerSignature(b));
}

export function buildSubmissionId(
  entityType: WorkspaceSubmission['entityType'],
  targetId: string,
  authorUid: string
): string {
  const raw = `${entityType}-${targetId}-${authorUid.slice(0, 12)}`;
  return toSafeDocId('sub', raw);
}

export function approximateJsonBytes(value: unknown): number {
  const json = JSON.stringify(value);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length * 2;
}

export function chunkItemsByByteAndCount<T>(
  items: T[],
  estimateBytes: (item: T) => number,
  maxOpsPerChunk = 4,
  maxBytesPerChunk = 2_000_000
): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  let current: T[] = [];
  let currentBytes = 0;

  for (const item of items) {
    const itemBytes = Math.max(128, estimateBytes(item));
    const wouldOverflowOps = current.length >= maxOpsPerChunk;
    const wouldOverflowBytes =
      current.length > 0 && currentBytes + itemBytes > maxBytesPerChunk;
    if (wouldOverflowOps || wouldOverflowBytes) {
      chunks.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(item);
    currentBytes += itemBytes;
  }

  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

export function shouldRefreshWorkspaceCollections(params: {
  remoteUpdatedAtMs: number;
  lastSyncedUpdatedAtMs: number;
  force?: boolean;
  localSkinCount: number;
  localCharCount: number;
}): boolean {
  if (params.force) return true;
  if (params.localSkinCount === 0 || params.localCharCount === 0) return true;
  if (params.lastSyncedUpdatedAtMs <= 0) return true;
  if (params.remoteUpdatedAtMs <= 0) return false;
  return params.remoteUpdatedAtMs > params.lastSyncedUpdatedAtMs;
}

const VOLATILE_CLOUD_META_KEYS = new Set([
  'updatedByUid',
  'createdAt',
  'updatedAt',
  'updatedAtMs',
]);

function normalizeCanonicalValue(value: unknown, isRoot = false): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => normalizeCanonicalValue(item, false));
  }
  const src = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  const keys = Object.keys(src).sort();
  for (const key of keys) {
    if (isRoot && VOLATILE_CLOUD_META_KEYS.has(key)) continue;
    const v = src[key];
    if (v === undefined) continue;
    sorted[key] = normalizeCanonicalValue(v, false);
  }
  return sorted;
}

export function canonicalizeCloudPayloadSignature(
  payload: Record<string, unknown>
): string {
  return JSON.stringify(normalizeCanonicalValue(payload, true));
}

export function shouldSkipCloudWrite(params: {
  docId: string;
  existingIds: Set<string>;
  localPayload: Record<string, unknown>;
  baselinePayloadById?: Map<string, Record<string, unknown>> | null;
}): boolean {
  if (!params.existingIds.has(params.docId)) return false;
  const baselinePayload = params.baselinePayloadById?.get(params.docId);
  if (!baselinePayload) return false;
  return (
    canonicalizeCloudPayloadSignature(params.localPayload) ===
    canonicalizeCloudPayloadSignature(baselinePayload)
  );
}

export const WORKSPACE_TRANSFER_FORMAT = 'aurelle-atelier-sync-v1';

export interface WorkspaceTransferBundle {
  format: string;
  exportedAt: number;
  skins: Skin[];
  characters: CharacterProfile[];
  weapons?: WeaponProfile[];
  combos: SkinCombo[];
  banners: GachaBanner[];
  newsSlides: NewsSlide[];
  plotArcs?: PlotArc[];
  plotNodes?: PlotChapterNode[];
}

export function buildWorkspaceTransferBundle(
  baseline: LocalSeedBaseline
): WorkspaceTransferBundle {
  return {
    format: WORKSPACE_TRANSFER_FORMAT,
    exportedAt: Date.now(),
    skins: baseline.skins,
    characters: baseline.characters,
    weapons: baseline.weapons,
    combos: baseline.combos,
    banners: baseline.banners,
    newsSlides: baseline.newsSlides,
    ...(baseline.plotArcs ? { plotArcs: baseline.plotArcs } : {}),
    ...(baseline.plotNodes ? { plotNodes: baseline.plotNodes } : {}),
  };
}

export function parseWorkspaceTransferBundle(
  rawText: string
): { ok: true; bundle: LocalSeedBaseline } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Tệp không đúng định dạng JSON.' };
    }
    if (!Array.isArray(parsed.skins) || !Array.isArray(parsed.characters)) {
      return {
        ok: false,
        error: 'Tệp đồng bộ thiếu danh sách skin hoặc nhân vật hợp lệ.',
      };
    }
    const parsedWeapons = Array.isArray(parsed.weapons)
      ? parsed.weapons
          .map((w) => sanitizeWeaponProfile(w))
          .filter((w): w is WeaponProfile => Boolean(w))
      : [];
    return {
      ok: true,
      bundle: {
        skins: parsed.skins as Skin[],
        characters: parsed.characters as CharacterProfile[],
        weapons: parsedWeapons,
        combos: Array.isArray(parsed.combos) ? (parsed.combos as SkinCombo[]) : [],
        banners: Array.isArray(parsed.banners) ? (parsed.banners as GachaBanner[]) : [],
        newsSlides: Array.isArray(parsed.newsSlides) ? (parsed.newsSlides as NewsSlide[]) : [],
        ...(Array.isArray(parsed.plotArcs) ? { plotArcs: parsed.plotArcs as PlotArc[] } : {}),
        ...(Array.isArray(parsed.plotNodes) ? { plotNodes: parsed.plotNodes as PlotChapterNode[] } : {}),
      },
    };
  } catch {
    return { ok: false, error: 'Không đọc được nội dung JSON từ tệp này.' };
  }
}

export function mergeImportedTransferBundle(
  local: LocalSeedBaseline,
  imported: LocalSeedBaseline,
  seed: LocalSeedBaseline,
  existingDirtyKeys: string[] = []
): {
  merged: LocalSeedBaseline;
  dirtyKeys: string[];
  addedOrUpdatedCount: number;
} {
  const dirtySet = new Set(existingDirtyKeys);
  const seedSkinMap = new Map(seed.skins.map((s) => [s.id, s]));
  const seedCharMap = new Map(seed.characters.map((c) => [c.name.trim().toLowerCase(), c]));
  const seedWeaponMap = new Map((seed.weapons || []).map((w) => [w.id, w]));
  let addedOrUpdatedCount = 0;

  // 1. Skins (union, imported updates existing matching id while keeping local-only items)
  const localSkinMap = new Map(local.skins.map((s) => [s.id, s]));
  const importedSkinIds = new Set<string>();
  const mergedSkins: Skin[] = [];
  for (const imp of imported.skins) {
    if (!imp?.id) continue;
    importedSkinIds.add(imp.id);
    const loc = localSkinMap.get(imp.id);
    const resolved: Skin = loc
      ? {
          ...loc,
          ...imp,
          imageUrl: imp.imageUrl || loc.imageUrl,
          splashUrl: imp.splashUrl || loc.splashUrl,
        }
      : imp;
    if (!loc || stableSkinSignature(loc) !== stableSkinSignature(resolved)) {
      addedOrUpdatedCount += 1;
      const seedMatch = seedSkinMap.get(resolved.id);
      if (!seedMatch || stableSkinSignature(seedMatch) !== stableSkinSignature(resolved)) {
        dirtySet.add(makeDirtyEntityKey('skin', resolved.id));
      }
    }
    mergedSkins.push(resolved);
  }
  for (const loc of local.skins) {
    if (!importedSkinIds.has(loc.id)) {
      mergedSkins.push(loc);
    }
  }

  // 2. Characters (union + non-destructive merge of E6 image & Bonds from both sides)
  const localCharMap = new Map(
    local.characters.map((c) => [c.name.trim().toLowerCase(), c])
  );
  const importedCharKeys = new Set<string>();
  const mergedChars: CharacterProfile[] = [];
  for (const imp of imported.characters) {
    if (!imp?.name) continue;
    const key = imp.name.trim().toLowerCase();
    importedCharKeys.add(key);
    const loc = localCharMap.get(key);
    let resolved: CharacterProfile;
    if (loc) {
      const bondMap = new Map<string, NonNullable<CharacterProfile['bonds']>[number]>();
      for (const b of sanitizeCharacterBonds(loc.bonds)) {
        bondMap.set(b.targetName.trim().toLowerCase(), b);
      }
      for (const b of sanitizeCharacterBonds(imp.bonds)) {
        bondMap.set(b.targetName.trim().toLowerCase(), b);
      }
      const mergedBonds = Array.from(bondMap.values()).slice(0, 20);
      const teamMap = new Map<string, NonNullable<CharacterProfile['recommendedTeams']>[number]>();
      for (const t of sanitizeRecommendedTeams(loc.recommendedTeams)) {
        teamMap.set(t.id || t.name.trim().toLowerCase(), t);
      }
      for (const t of sanitizeRecommendedTeams(imp.recommendedTeams)) {
        teamMap.set(t.id || t.name.trim().toLowerCase(), t);
      }
      const mergedTeams = Array.from(teamMap.values()).slice(0, 6);
      const localForms = sanitizeCharacterElementForms(loc.elementForms);
      const impForms = sanitizeCharacterElementForms(imp.elementForms);
      const mergedForms =
        impForms.length > 0
          ? impForms.map((f, idx) => ({
              ...f,
              avatarUrl: f.avatarUrl || localForms.find((lf) => lf.id === f.id)?.avatarUrl || localForms[idx]?.avatarUrl,
              e6ImageUrl: f.e6ImageUrl || localForms.find((lf) => lf.id === f.id)?.e6ImageUrl || localForms[idx]?.e6ImageUrl,
            }))
          : localForms;
      const localPartners = sanitizeCharacterDuoPartners(loc.duoPartners);
      const impPartners = sanitizeCharacterDuoPartners(imp.duoPartners);
      const mergedPartners =
        impPartners.length > 0
          ? impPartners.map((p, idx) => ({
              ...p,
              avatarUrl: p.avatarUrl || localPartners[idx]?.avatarUrl,
            }))
          : localPartners;
      const resolvedKind = isValidCharacterSpecialKind(imp.characterKind)
        ? imp.characterKind
        : loc.characterKind;
      resolved = {
        ...loc,
        ...imp,
        ...(resolvedKind ? { characterKind: resolvedKind } : {}),
        ...(mergedForms.length > 0 ? { elementForms: mergedForms } : {}),
        ...(mergedPartners.length > 0 ? { duoPartners: mergedPartners } : {}),
        combatRoleKey: isValidCombatRoleKey(imp.combatRoleKey)
          ? imp.combatRoleKey
          : loc.combatRoleKey,
        versionAdded: imp.versionAdded || loc.versionAdded,
        avatarUrl: imp.avatarUrl || loc.avatarUrl,
        ...(imp.e6ImageUrl || loc.e6ImageUrl
          ? { e6ImageUrl: imp.e6ImageUrl || loc.e6ImageUrl }
          : {}),
        ...(mergedBonds.length > 0 ? { bonds: mergedBonds } : {}),
        ...(mergedTeams.length > 0 ? { recommendedTeams: mergedTeams } : {}),
      };
    } else {
      resolved = imp;
    }

    if (!loc || stableCharSignature(loc) !== stableCharSignature(resolved)) {
      addedOrUpdatedCount += 1;
      const seedMatch = seedCharMap.get(key);
      if (!seedMatch || stableCharSignature(seedMatch) !== stableCharSignature(resolved)) {
        dirtySet.add(makeDirtyEntityKey('character', key));
      }
    }
    mergedChars.push(resolved);
  }
  for (const loc of local.characters) {
    const key = loc.name.trim().toLowerCase();
    if (!importedCharKeys.has(key)) {
      mergedChars.push(loc);
    }
  }

  // 3. Combos
  const localComboMap = new Map(local.combos.map((c) => [c.id, c]));
  const importedComboIds = new Set<string>();
  const mergedCombos: SkinCombo[] = [];
  for (const imp of imported.combos) {
    if (!imp?.id) continue;
    importedComboIds.add(imp.id);
    const loc = localComboMap.get(imp.id);
    if (!loc || stableComboSignature(loc) !== stableComboSignature(imp)) {
      addedOrUpdatedCount += 1;
      dirtySet.add(makeDirtyEntityKey('combo', imp.id));
    }
    mergedCombos.push(imp);
  }
  for (const loc of local.combos) {
    if (!importedComboIds.has(loc.id)) mergedCombos.push(loc);
  }

  // 4. Banners
  const localBannerMap = new Map(local.banners.map((b) => [b.id, b]));
  const importedBannerIds = new Set<string>();
  const mergedBanners: GachaBanner[] = [];
  for (const imp of imported.banners) {
    if (!imp?.id) continue;
    importedBannerIds.add(imp.id);
    const loc = localBannerMap.get(imp.id);
    const mergedFeatured = Array.from(
      new Set([...(imp.featuredSkinIds || []), ...(loc?.featuredSkinIds || [])])
    );
    const resolved: GachaBanner = {
      ...(loc || imp),
      ...imp,
      heroImageUrl: imp.heroImageUrl || loc?.heroImageUrl || '',
      featuredSkinIds: mergedFeatured,
    };
    if (!loc || stableBannerSignature(loc) !== stableBannerSignature(resolved)) {
      addedOrUpdatedCount += 1;
      dirtySet.add(makeDirtyEntityKey('banner', resolved.id));
    }
    mergedBanners.push(resolved);
  }
  for (const loc of local.banners) {
    if (!importedBannerIds.has(loc.id)) mergedBanners.push(loc);
  }

  // 5. News slides
  const localNewsMap = new Map(local.newsSlides.map((n) => [n.id, n]));
  const importedNewsIds = new Set<string>();
  const mergedNews: NewsSlide[] = [];
  for (const imp of imported.newsSlides) {
    if (!imp?.id) continue;
    importedNewsIds.add(imp.id);
    const loc = localNewsMap.get(imp.id);
    if (!loc || stableNewsSignature(loc) !== stableNewsSignature(imp)) {
      addedOrUpdatedCount += 1;
      dirtySet.add(makeDirtyEntityKey('news', imp.id));
    }
    mergedNews.push(imp);
  }
  for (const loc of local.newsSlides) {
    if (!importedNewsIds.has(loc.id)) mergedNews.push(loc);
  }

  // 6. Weapons (union by id, preserving non-empty artwork)
  const localWeaponMap = new Map((local.weapons || []).map((w) => [w.id, w]));
  const importedWeaponIds = new Set<string>();
  const mergedWeapons: WeaponProfile[] = [];
  for (const imp of imported.weapons || []) {
    if (!imp?.id) continue;
    importedWeaponIds.add(imp.id);
    const loc = localWeaponMap.get(imp.id);
    const resolved: WeaponProfile = loc
      ? {
          ...loc,
          ...imp,
          combatRoleKey: isValidCombatRoleKey(imp.combatRoleKey)
            ? imp.combatRoleKey
            : loc.combatRoleKey,
          imageUrl: imp.imageUrl || loc.imageUrl,
          stats:
            sanitizeWeaponStats(imp.stats).length > 0
              ? sanitizeWeaponStats(imp.stats)
              : sanitizeWeaponStats(loc.stats),
        }
      : imp;
    if (!loc || stableWeaponSignature(loc) !== stableWeaponSignature(resolved)) {
      addedOrUpdatedCount += 1;
      const seedMatch = seedWeaponMap.get(resolved.id);
      if (!seedMatch || stableWeaponSignature(seedMatch) !== stableWeaponSignature(resolved)) {
        dirtySet.add(makeDirtyEntityKey('weapon', resolved.id));
      }
    }
    mergedWeapons.push(resolved);
  }
  for (const loc of local.weapons || []) {
    if (!importedWeaponIds.has(loc.id)) {
      mergedWeapons.push(loc);
    }
  }

  return {
    merged: {
      skins: mergedSkins,
      characters: mergedChars,
      weapons: mergedWeapons,
      combos: mergedCombos,
      banners: mergedBanners.length > 0 ? mergedBanners : local.banners,
      newsSlides: mergedNews,
    },
    dirtyKeys: Array.from(dirtySet),
    addedOrUpdatedCount,
  };
}

export interface PendingSubmissionAuthorSummary {
  authorName: string;
  total: number;
  charCount: number;
  skinCount: number;
  weaponCount: number;
  otherCount: number;
}

export function mergeSubmissionsLists(
  primary: WorkspaceSubmission[],
  secondary: WorkspaceSubmission[]
): WorkspaceSubmission[] {
  const byId = new Map<string, WorkspaceSubmission>();

  const upsert = (candidate: WorkspaceSubmission) => {
    if (!candidate?.id) return;
    const existing = byId.get(candidate.id);
    if (!existing) {
      byId.set(candidate.id, candidate);
      return;
    }
    if (candidate.updatedAtMs > existing.updatedAtMs) {
      byId.set(candidate.id, candidate);
      return;
    }
    if (candidate.updatedAtMs === existing.updatedAtMs) {
      const existingTerminal = existing.status !== 'pending';
      const candidateTerminal = candidate.status !== 'pending';
      if (candidateTerminal && !existingTerminal) {
        byId.set(candidate.id, candidate);
        return;
      }
      if (!existingTerminal && candidateTerminal) {
        return;
      }
      byId.set(candidate.id, candidate);
    }
  };

  for (const item of secondary) upsert(item);
  for (const item of primary) upsert(item);

  return Array.from(byId.values()).sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (a.status !== 'pending' && b.status === 'pending') return 1;
    if (b.updatedAtMs !== a.updatedAtMs) return b.updatedAtMs - a.updatedAtMs;
    return a.id.localeCompare(b.id);
  });
}

export function summarizePendingSubmissionsByAuthor(
  submissions: WorkspaceSubmission[]
): PendingSubmissionAuthorSummary[] {
  const grouped = new Map<string, PendingSubmissionAuthorSummary>();

  for (const sub of submissions) {
    if (sub.status !== 'pending') continue;
    const authorName = (sub.authorName || '').trim() || 'Cộng tác viên';
    const key = authorName.toLowerCase();
    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        authorName,
        total: 0,
        charCount: 0,
        skinCount: 0,
        weaponCount: 0,
        otherCount: 0,
      };
      grouped.set(key, entry);
    }
    entry.total += 1;
    if (sub.entityType === 'character') entry.charCount += 1;
    else if (sub.entityType === 'skin') entry.skinCount += 1;
    else if (sub.entityType === 'weapon') entry.weaponCount += 1;
    else entry.otherCount += 1;
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    return a.authorName.localeCompare(b.authorName, 'vi');
  });
}


