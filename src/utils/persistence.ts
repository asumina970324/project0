import {
  CRYSTAL_CHEST_CHARACTER_NAMES,
  DEFAULT_CRYSTAL_FOUR_STAR_SKIN_IDS,
  INITIAL_BANNERS,
  INITIAL_CHARACTERS,
  INITIAL_COMBOS,
  INITIAL_NEWS_SLIDES,
  INITIAL_SKINS,
  INITIAL_WALLET,
  INITIAL_WEAPONS,
} from '../data/seedData';
import liveSnapshotRaw from '../data/liveSnapshot.json';
import {
  BattlePassSeason,
  BattlePassUserState,
  CharacterProfile,
  GachaBanner,
  NewsSlide,
  PlotArc,
  PlotChapterNode,
  Skin,
  SkinCombo,
  WeaponProfile,
} from '../types';
import {
  createDefaultBattlePassSeason,
  createDefaultBattlePassUserState,
  sanitizeBattlePassSeasons,
  sanitizeBattlePassState,
} from './battlePass';
import {
  buildGrisDefaultKit,
  hasAnyKitContent,
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from './characterKit';
import { resolveCrystalChestCharacters } from './elementKitTheme';
import {
  createDefaultLonnyMandayProfile,
  LONNY_MANDAY_CHARACTER_NAME,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from './elementMeta';
import { GachaState } from './gachaEngine';
import {
  DEFAULT_PLOT_ARCS,
  DEFAULT_PLOT_NODES,
  sanitizePlotArcs,
  sanitizePlotNodes,
} from './plotAtlas';
import { isLegacyOrCrystalSkin } from './skinTier';
import { sanitizeWeaponProfile } from './weaponMeta';

export const STORAGE_KEY = 'aurelle_skin_gacha_v2';
const IDB_NAME = 'aurelle_atelier_db';
const IDB_STORE = 'atelier_state';
const IDB_KEY = 'main';

export interface PersistedData {
  skins: Skin[];
  combos: SkinCombo[];
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  newsSlides: NewsSlide[];
  banners: GachaBanner[];
  plotArcs?: PlotArc[];
  plotNodes?: PlotChapterNode[];
  battlePassSeasons?: BattlePassSeason[];
  activeBattlePassId?: string;
  battlePassState?: BattlePassUserState;
  gachaState: GachaState;
  dirtyLocalKeys?: string[];
  updatedAt?: number;
}

export function createDefaultData(): PersistedData {
  return {
    skins: INITIAL_SKINS,
    combos: INITIAL_COMBOS,
    characters: INITIAL_CHARACTERS,
    weapons: INITIAL_WEAPONS,
    newsSlides: INITIAL_NEWS_SLIDES,
    banners: INITIAL_BANNERS,
    plotArcs: DEFAULT_PLOT_ARCS,
    plotNodes: DEFAULT_PLOT_NODES,
    battlePassSeasons: [
      createDefaultBattlePassSeason(
        INITIAL_SKINS.find((s) => s.tier === 5)?.id || INITIAL_SKINS[0]?.id || '',
        1,
        '1.0 – 1.1'
      ),
    ],
    activeBattlePassId: 'bp-season-1',
    battlePassState: createDefaultBattlePassUserState(),
    gachaState: {
      wallet: { ...INITIAL_WALLET },
      pity4: 0,
      pity5: 0,
      totalRolls: 0,
      ownedSkinIds: [],
      claimedMilestones: [],
      boxPurchaseCounts: {},
      crystalPity: 0,
      crystalTotalRolls: 0,
      crystalChestCount: 0,
      crystalChestPicks: {},
      crystalPoolSkinIds: [...DEFAULT_CRYSTAL_FOUR_STAR_SKIN_IDS],
      crystalChestCharacters: [...CRYSTAL_CHEST_CHARACTER_NAMES],
      crystalMaterials: {},
    },
    dirtyLocalKeys: [],
    updatedAt: 0,
  };
}

export function sanitizePersistedData(raw: unknown): PersistedData {
  const defaults = createDefaultData();
  if (!raw || typeof raw !== 'object') return defaults;

  const parsed = raw as Partial<PersistedData>;
  if (!parsed.gachaState || !Array.isArray(parsed.skins)) return defaults;

  const filteredBanners = Array.isArray(parsed.banners)
    ? parsed.banners.filter((b) => b && b.kind === 'limit' && b.id !== 'banner-gala-normal')
    : [];
  const resolvedBanners = filteredBanners.length > 0 ? filteredBanners : defaults.banners;
  const primaryBannerId = resolvedBanners[0].id;

  const migratedSkins = (parsed.skins.length > 0 ? parsed.skins : defaults.skins).map(
    (sk) => {
      const isCrystal = isLegacyOrCrystalSkin(sk);
      const normalizedTier =
        sk.tier === 'crystal' || (isCrystal && sk.tier !== 4)
          ? ('crystal' as const)
          : sk.tier === 4
            ? (4 as const)
            : (5 as const);
      return isCrystal
        ? {
            ...sk,
            tier: normalizedTier,
            acquisitionType: 'gacha' as const,
            specialTag: 'crystal' as const,
            bannerId: 'banner-crystal-permanent',
            priceCurrency: 'crystal_gem' as const,
            gachaPointCost: undefined,
            crystalGemCost:
              typeof sk.crystalGemCost === 'number' && sk.crystalGemCost > 0
                ? Math.round(sk.crystalGemCost)
                : 1,
          }
        : sk.acquisitionType === 'gacha'
          ? {
              ...sk,
              tier: normalizedTier,
              bannerId:
                !sk.bannerId ||
                sk.bannerId === 'banner-gala-normal' ||
                sk.bannerId === 'banner-crystal-permanent'
                  ? primaryBannerId
                  : sk.bannerId,
              gachaPointCost:
                sk.gachaPointCost && sk.gachaPointCost > 0
                  ? sk.gachaPointCost
                  : normalizedTier === 5
                    ? 999
                    : 399,
            }
          : {
              ...sk,
              tier: normalizedTier,
              bannerId: undefined,
              gachaPointCost: undefined,
            };
    }
  );

  const gachaSkinIds = new Set(
    migratedSkins
      .filter((s) => s.acquisitionType === 'gacha' && !isLegacyOrCrystalSkin(s))
      .map((s) => s.id)
  );
  const sanitizedBanners = resolvedBanners.map((b) => ({
    ...b,
    featuredSkinIds: Array.isArray(b.featuredSkinIds)
      ? b.featuredSkinIds.filter((id) => gachaSkinIds.has(id))
      : [],
  }));

  const sanitizedWeapons = Array.isArray(parsed.weapons)
    ? parsed.weapons
        .map((w) => sanitizeWeaponProfile(w))
        .filter((w): w is WeaponProfile => Boolean(w))
    : defaults.weapons;

  const sanitizedCharacters = ensureBuiltInSpecialCharacters(
    Array.isArray(parsed.characters) ? parsed.characters : defaults.characters
  );

  const sanitizedPlotArcs = sanitizePlotArcs(parsed.plotArcs);
  const sanitizedPlotNodes = sanitizePlotNodes(parsed.plotNodes, sanitizedPlotArcs);

  const sanitizedSkins = migratedSkins.map((sk) => {
    const isCrystal = isLegacyOrCrystalSkin(sk);
    const isBp = !isCrystal && sk.specialTag === 'battle_pass';
    return {
      ...sk,
      tier: sk.tier === 'crystal' ? ('crystal' as const) : isBp ? (5 as const) : sk.tier === 4 ? (4 as const) : (5 as const),
      specialTag: isCrystal ? ('crystal' as const) : isBp ? ('battle_pass' as const) : undefined,
      crystalGemCost: isCrystal
        ? typeof sk.crystalGemCost === 'number' && sk.crystalGemCost > 0
          ? Math.round(sk.crystalGemCost)
          : 1
        : undefined,
    };
  });

  const resolvedChestCharacters = resolveCrystalChestCharacters(
    Array.isArray(parsed.gachaState.crystalChestCharacters)
      ? parsed.gachaState.crystalChestCharacters.filter((c): c is string => typeof c === 'string')
      : undefined,
    CRYSTAL_CHEST_CHARACTER_NAMES
  );
  const allowedChestSet = new Set(resolvedChestCharacters.map((n) => n.toLowerCase()));
  const cleanChestPicks: Record<string, number> = {};
  const rawPicks = parsed.gachaState.crystalChestPicks;
  if (rawPicks && typeof rawPicks === 'object') {
    for (const [k, v] of Object.entries(rawPicks)) {
      if (
        (CRYSTAL_CHEST_CHARACTER_NAMES.includes(
          k as (typeof CRYSTAL_CHEST_CHARACTER_NAMES)[number]
        ) ||
          allowedChestSet.has(k.toLowerCase())) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= 0
      ) {
        cleanChestPicks[k] = Math.floor(v);
      }
    }
  }

  const rawPoolIds = Array.isArray(parsed.gachaState.crystalPoolSkinIds)
    ? parsed.gachaState.crystalPoolSkinIds.filter(
        (id): id is string => typeof id === 'string' && id.trim().length > 0
      )
    : [...DEFAULT_CRYSTAL_FOUR_STAR_SKIN_IDS];

  const cleanMaterials: Record<string, number> = {};
  const rawMaterials = parsed.gachaState.crystalMaterials;
  if (rawMaterials && typeof rawMaterials === 'object') {
    for (const [k, v] of Object.entries(rawMaterials)) {
      if (typeof k === 'string' && k.trim() && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        cleanMaterials[k.trim().slice(0, 60)] = Math.floor(v);
      }
    }
  }

  return {
    skins: sanitizedSkins,
    combos: Array.isArray(parsed.combos) ? parsed.combos : defaults.combos,
    characters: sanitizedCharacters,
    weapons: sanitizedWeapons,
    newsSlides: Array.isArray(parsed.newsSlides)
      ? parsed.newsSlides
      : defaults.newsSlides,
    banners: sanitizedBanners,
    plotArcs: sanitizedPlotArcs,
    plotNodes: sanitizedPlotNodes,
    battlePassSeasons: (() => {
      return sanitizeBattlePassSeasons(parsed.battlePassSeasons, sanitizedSkins);
    })(),
    activeBattlePassId: (() => {
      const seasons = sanitizeBattlePassSeasons(parsed.battlePassSeasons, sanitizedSkins);
      const requested =
        typeof parsed.activeBattlePassId === 'string' ? parsed.activeBattlePassId : '';
      return seasons.some((s) => s.id === requested) ? requested : seasons[0]?.id || 'bp-season-1';
    })(),
    battlePassState: sanitizeBattlePassState(parsed.battlePassState),
    gachaState: {
      ...defaults.gachaState,
      ...parsed.gachaState,
      pity4: Math.max(0, Number(parsed.gachaState.pity4) || 0),
      pity5: Math.max(0, Number(parsed.gachaState.pity5) || 0),
      crystalPity: Math.max(0, Math.floor(Number(parsed.gachaState.crystalPity) || 0)),
      crystalTotalRolls: Math.max(
        0,
        Math.floor(Number(parsed.gachaState.crystalTotalRolls) || 0)
      ),
      crystalChestCount: Math.max(
        0,
        Math.floor(Number(parsed.gachaState.crystalChestCount) || 0)
      ),
      crystalChestPicks: cleanChestPicks,
      crystalPoolSkinIds: Array.from(new Set(rawPoolIds)).slice(0, 4),
      crystalChestCharacters: resolvedChestCharacters,
      crystalMaterials: cleanMaterials,
      wallet: {
        ...defaults.gachaState.wallet,
        ...(parsed.gachaState.wallet || {}),
        stonePurple: Math.max(
          0,
          Number(parsed.gachaState.wallet?.stonePurple ?? defaults.gachaState.wallet.stonePurple ?? 0) || 0
        ),
        crystalGem: Math.max(
          0,
          Number(parsed.gachaState.wallet?.crystalGem ?? defaults.gachaState.wallet.crystalGem ?? 0) || 0
        ),
        crystalShards: Math.max(
          0,
          Number(parsed.gachaState.wallet?.crystalShards ?? defaults.gachaState.wallet.crystalShards ?? 0) || 0
        ),
      },
      ownedSkinIds: Array.isArray(parsed.gachaState.ownedSkinIds)
        ? parsed.gachaState.ownedSkinIds
        : [],
      claimedMilestones: Array.isArray(parsed.gachaState.claimedMilestones)
        ? parsed.gachaState.claimedMilestones
        : [],
      boxPurchaseCounts:
        parsed.gachaState.boxPurchaseCounts &&
        typeof parsed.gachaState.boxPurchaseCounts === 'object'
          ? parsed.gachaState.boxPurchaseCounts
          : {},
    },
    dirtyLocalKeys: Array.isArray(parsed.dirtyLocalKeys)
      ? parsed.dirtyLocalKeys.filter((k): k is string => typeof k === 'string').slice(0, 1000)
      : undefined,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 1,
  };
}

export function ensureBuiltInSpecialCharacters(
  characters: CharacterProfile[]
): CharacterProfile[] {
  const defaultDuo = createDefaultLonnyMandayProfile();
  const targetLower = LONNY_MANDAY_CHARACTER_NAME.toLowerCase();
  let foundLonnyManday = false;

  const normalized = characters.map((char) => {
    const cleanForms = sanitizeCharacterElementForms(char.elementForms);
    const cleanPartners = sanitizeCharacterDuoPartners(char.duoPartners);
    const cleanRecWeapons = sanitizeRecommendedWeaponIds(char.recommendedWeaponIds);
    const cleanKit = sanitizeCharacterKit(char.kit);
    const isGris = char.name?.trim().toLowerCase() === 'gris';
    const resolvedKit =
      cleanKit && hasAnyKitContent(cleanKit)
        ? cleanKit
        : isGris
          ? buildGrisDefaultKit()
          : undefined;
    const isLonnyManday = char.name?.trim().toLowerCase() === targetLower;
    if (isLonnyManday) {
      foundLonnyManday = true;
      const mergedPartners =
        cleanPartners.length >= 2
          ? cleanPartners
          : defaultDuo.duoPartners!;
      return {
        ...defaultDuo,
        ...char,
        name: LONNY_MANDAY_CHARACTER_NAME,
        characterKind: 'duo' as const,
        combatRoleKey: 'summoner' as const,
        duoPartners: mergedPartners,
        ...(cleanRecWeapons.length > 0 ? { recommendedWeaponIds: cleanRecWeapons } : {}),
        ...(resolvedKit ? { kit: resolvedKit } : {}),
      };
    }
    return {
      ...char,
      ...(cleanForms.length > 0 ? { elementForms: cleanForms } : {}),
      ...(cleanPartners.length > 0 ? { duoPartners: cleanPartners } : {}),
      ...(cleanRecWeapons.length > 0 ? { recommendedWeaponIds: cleanRecWeapons } : {}),
      ...(resolvedKit ? { kit: resolvedKit } : {}),
    };
  });

  if (!foundLonnyManday) {
    normalized.push(defaultDuo);
  }
  return normalized;
}

export function syncSkinWithBanners(
  banners: GachaBanner[],
  updatedSkin: Skin
): GachaBanner[] {
  const isCrystal = isLegacyOrCrystalSkin(updatedSkin);
  if (updatedSkin.acquisitionType !== 'gacha' || isCrystal) {
    return banners.map((b) => ({
      ...b,
      featuredSkinIds: b.featuredSkinIds.filter((id) => id !== updatedSkin.id),
    }));
  }
  const targetBannerId =
    updatedSkin.bannerId && updatedSkin.bannerId !== 'banner-crystal-permanent'
      ? updatedSkin.bannerId
      : banners[0]?.id;
  if (!targetBannerId) return banners;
  return banners.map((b) => {
    if (b.id === targetBannerId) {
      return b.featuredSkinIds.includes(updatedSkin.id)
        ? b
        : { ...b, featuredSkinIds: [...b.featuredSkinIds, updatedSkin.id] };
    }
    return {
      ...b,
      featuredSkinIds: b.featuredSkinIds.filter((id) => id !== updatedSkin.id),
    };
  });
}

export function removeBannerAndReassign(
  banners: GachaBanner[],
  skins: Skin[],
  newsSlides: NewsSlide[],
  bannerId: string
): {
  removed: boolean;
  banners: GachaBanner[];
  skins: Skin[];
  newsSlides: NewsSlide[];
  affectedSkinIds: string[];
  affectedNewsIds: string[];
} {
  if (banners.length <= 1 || !banners.some((b) => b.id === bannerId)) {
    return {
      removed: false,
      banners,
      skins,
      newsSlides,
      affectedSkinIds: [],
      affectedNewsIds: [],
    };
  }

  const remainingBanners = banners.filter((b) => b.id !== bannerId);
  const fallbackId = remainingBanners[0].id;
  const affectedSkinIds: string[] = [];
  const affectedNewsIds: string[] = [];

  const nextSkins = skins.map((sk) => {
    if (sk.acquisitionType === 'gacha' && sk.bannerId === bannerId) {
      affectedSkinIds.push(sk.id);
      return { ...sk, bannerId: fallbackId };
    }
    return sk;
  });

  const nextNewsSlides = newsSlides.map((slide) => {
    if (slide.targetBannerId === bannerId) {
      affectedNewsIds.push(slide.id);
      return { ...slide, targetBannerId: fallbackId };
    }
    return slide;
  });

  return {
    removed: true,
    banners: remainingBanners,
    skins: nextSkins,
    newsSlides: nextNewsSlides,
    affectedSkinIds,
    affectedNewsIds,
  };
}

export function upsertCharacterProfile(
  characters: CharacterProfile[],
  skins: Skin[],
  profile: CharacterProfile,
  previousName?: string,
  weapons: WeaponProfile[] = []
): { characters: CharacterProfile[]; skins: Skin[]; weapons: WeaponProfile[] } {
  const cleanName = profile.name.trim();
  const prevClean = previousName?.trim();
  const targetKey = (prevClean || cleanName).toLowerCase();

  const existingIdx = characters.findIndex(
    (c) => c.name.toLowerCase() === targetKey
  );

  let nextChars: CharacterProfile[];
  if (existingIdx >= 0) {
    // Also remove any accidental duplicate if renamed to match another case
    nextChars = characters
      .map((c, idx) => (idx === existingIdx ? { ...profile, name: cleanName } : c))
      .filter(
        (c, idx) =>
          idx === existingIdx || c.name.toLowerCase() !== cleanName.toLowerCase()
      );
  } else {
    const byNewNameIdx = characters.findIndex(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (byNewNameIdx >= 0) {
      nextChars = characters.map((c, idx) =>
        idx === byNewNameIdx ? { ...profile, name: cleanName } : c
      );
    } else {
      nextChars = [...characters, { ...profile, name: cleanName }];
    }
  }

  let nextSkins = skins;
  let nextWeapons = weapons;
  if (prevClean && prevClean.toLowerCase() !== cleanName.toLowerCase()) {
    const prevLower = prevClean.toLowerCase();
    nextSkins = skins.map((sk) =>
      sk.character.toLowerCase() === prevLower
        ? { ...sk, character: cleanName }
        : sk
    );
    nextWeapons = weapons.map((wp) =>
      wp.signatureCharacter?.toLowerCase() === prevLower
        ? { ...wp, signatureCharacter: cleanName }
        : wp
    );
    nextChars = nextChars.map((ch) => {
      const hasBondRef =
        Array.isArray(ch.bonds) &&
        ch.bonds.some((b) => b.targetName.toLowerCase() === prevLower);
      const hasTeamRef =
        Array.isArray(ch.recommendedTeams) &&
        ch.recommendedTeams.some((t) =>
          t.slots.some((s) => s.characterName.toLowerCase() === prevLower)
        );
      if (!hasBondRef && !hasTeamRef) return ch;
      return {
        ...ch,
        ...(hasBondRef && ch.bonds
          ? {
              bonds: ch.bonds.map((b) =>
                b.targetName.toLowerCase() === prevLower
                  ? { ...b, targetName: cleanName }
                  : b
              ),
            }
          : {}),
        ...(hasTeamRef && ch.recommendedTeams
          ? {
              recommendedTeams: ch.recommendedTeams.map((t) => ({
                ...t,
                slots: t.slots.map((s) =>
                  s.characterName.toLowerCase() === prevLower
                    ? { ...s, characterName: cleanName }
                    : s
                ),
              })),
            }
          : {}),
      };
    });
  }

  return { characters: nextChars, skins: nextSkins, weapons: nextWeapons };
}

export function reorderSkinsById(
  skins: Skin[],
  draggedId: string,
  targetId: string
): Skin[] {
  if (!draggedId || !targetId || draggedId === targetId) return skins;
  const fromIndex = skins.findIndex((s) => s.id === draggedId);
  const toIndex = skins.findIndex((s) => s.id === targetId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return skins;

  const next = [...skins];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveSkinByStep(
  skins: Skin[],
  skinId: string,
  delta: -1 | 1
): Skin[] {
  const idx = skins.findIndex((s) => s.id === skinId);
  if (idx < 0) return skins;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= skins.length) return skins;
  const next = [...skins];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function loadLocalStorageSync(): PersistedData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return sanitizePersistedData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalStorageMirror(data: PersistedData): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    // Remove potentially stale smaller mirror if quota is exceeded by large images
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    return false;
  }
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadIndexedDbState(): Promise<PersistedData | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        db.close();
        if (!getReq.result) {
          resolve(null);
          return;
        }
        resolve(sanitizePersistedData(getReq.result));
      };
      getReq.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveIndexedDbState(data: PersistedData): Promise<boolean> {
  const db = await openIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // ignore
      }
      resolve(ok);
    };
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const putReq = store.put(data, IDB_KEY);
      putReq.onerror = () => finish(false);
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
    } catch {
      finish(false);
    }
  });
}

export async function clearIndexedDbState(): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

const SERVER_CHUNK_THRESHOLD = 3_500_000;
const SERVER_CHUNK_BYTES = 4 * 1024 * 1024;

let serverSaveInFlight = false;
let serverSavePending: PersistedData | null = null;
let serverSaveWaiters: Array<(ok: boolean) => void> = [];

export async function fetchServerState(): Promise<PersistedData | null> {
  try {
    const metaRes = await fetch('/api/state/meta', { cache: 'no-store' });
    const metaType = metaRes.headers.get('content-type') || '';
    if (metaRes.ok && metaType.includes('application/json')) {
      const meta = (await metaRes.json()) as {
        exists?: boolean;
        totalBytes?: number;
        totalChunks?: number;
      };
      if (!meta.exists) return null;
      if ((meta.totalBytes ?? 0) > SERVER_CHUNK_THRESHOLD && (meta.totalChunks ?? 0) > 1) {
        const count = meta.totalChunks!;
        const buffers: Uint8Array[] = [];
        let totalLen = 0;
        for (let i = 0; i < count; i += 1) {
          const chunkRes = await fetch(`/api/state/chunk/${i}`, { cache: 'no-store' });
          if (!chunkRes.ok) return null;
          const part = new Uint8Array(await chunkRes.arrayBuffer());
          buffers.push(part);
          totalLen += part.byteLength;
        }
        const merged = new Uint8Array(totalLen);
        let offset = 0;
        for (const part of buffers) {
          merged.set(part, offset);
          offset += part.byteLength;
        }
        const decoded = new TextDecoder('utf-8').decode(merged);
        return sanitizePersistedData(JSON.parse(decoded));
      }
    } else if (metaRes.ok && metaType.includes('text/html')) {
      // Static host SPA fallback (e.g. Vercel/Netlify/Cloudflare Pages) — no Express API present
      return null;
    }

    const res = await fetch('/api/state', { cache: 'no-store' });
    const resType = res.headers.get('content-type') || '';
    if (!res.ok || !resType.includes('application/json')) return null;
    const payload = (await res.json()) as { exists?: boolean; data?: unknown };
    if (!payload.exists || !payload.data) return null;
    return sanitizePersistedData(payload.data);
  } catch {
    return null;
  }
}

export const APPLIED_SNAPSHOT_TS_KEY = 'aurelle_applied_snapshot_ts';

let cachedBundledSnapshot: PersistedData | null = null;

export function getBundledStaticSnapshot(): PersistedData {
  if (!cachedBundledSnapshot) {
    cachedBundledSnapshot = sanitizePersistedData(liveSnapshotRaw);
  }
  return cachedBundledSnapshot;
}

export const BUNDLED_SNAPSHOT_UPDATED_AT =
  getBundledStaticSnapshot().updatedAt ?? 0;

export async function fetchStaticSnapshot(): Promise<PersistedData | null> {
  try {
    const res = await fetch('/atelier-snapshot.json', { cache: 'no-store' });
    const resType = res.headers.get('content-type') || '';
    if (res.ok && resType.includes('application/json')) {
      const raw = (await res.json()) as { data?: unknown } | unknown;
      const payload =
        raw && typeof raw === 'object' && 'data' in raw && (raw as { data?: unknown }).data
          ? (raw as { data: unknown }).data
          : raw;
      return sanitizePersistedData(payload);
    }
  } catch {
    // Fall back to bundled snapshot below
  }
  return getBundledStaticSnapshot();
}

export interface HydratedStartupParams {
  serverData: PersistedData | null;
  idbData: PersistedData | null;
  lsData: PersistedData | null;
  staticSnapshot: PersistedData | null;
  appliedSnapshotTs: number;
  lastCloudSyncedAt: number;
}

export interface HydratedStartupResult {
  data: PersistedData | null;
  shouldSaveServer: boolean;
  shouldSaveIdb: boolean;
  shouldSaveLs: boolean;
  appliedSnapshotTsToRecord: number | null;
}

export function resolveHydratedStartupState({
  serverData,
  idbData,
  lsData,
  staticSnapshot,
  appliedSnapshotTs,
  lastCloudSyncedAt,
}: HydratedStartupParams): HydratedStartupResult {
  const serverTs = serverData?.updatedAt ?? -1;
  const idbTs = idbData?.updatedAt ?? -1;
  const lsTs = lsData?.updatedAt ?? -1;

  let localBest: PersistedData | null = null;
  if (serverData && serverTs >= idbTs && serverTs >= lsTs) {
    localBest = serverData;
  } else if (idbData && idbTs >= lsTs) {
    localBest = idbData;
  } else if (lsData) {
    localBest = lsData;
  }

  if (!serverData && staticSnapshot) {
    const snapshotTs = staticSnapshot.updatedAt ?? 0;
    const hasUnsavedLocal = (localBest?.dirtyLocalKeys?.length ?? 0) > 0;
    const cloudIsNewerThanSnapshot = lastCloudSyncedAt > snapshotTs;
    const alreadyAppliedSnapshot = appliedSnapshotTs >= snapshotTs;

    if (
      !localBest ||
      (!hasUnsavedLocal && !cloudIsNewerThanSnapshot && !alreadyAppliedSnapshot)
    ) {
      const merged: PersistedData = localBest
        ? {
            ...staticSnapshot,
            gachaState: localBest.gachaState,
          }
        : staticSnapshot;
      return {
        data: merged,
        shouldSaveServer: false,
        shouldSaveIdb: true,
        shouldSaveLs: true,
        appliedSnapshotTsToRecord: snapshotTs,
      };
    }
  }

  if (!localBest) {
    return {
      data: null,
      shouldSaveServer: false,
      shouldSaveIdb: false,
      shouldSaveLs: false,
      appliedSnapshotTsToRecord: null,
    };
  }

  return {
    data: localBest,
    shouldSaveServer: !serverData || (localBest.updatedAt ?? 0) > serverTs,
    shouldSaveIdb: !idbData || (localBest.updatedAt ?? 0) > idbTs,
    shouldSaveLs: false,
    appliedSnapshotTsToRecord: null,
  };
}

async function uploadServerStateOnce(data: PersistedData): Promise<boolean> {
  try {
    const jsonText = JSON.stringify(data);
    const bytes = new TextEncoder().encode(jsonText);

    if (bytes.byteLength <= SERVER_CHUNK_THRESHOLD) {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: jsonText,
      });
      return res.ok;
    }

    // Large states (>3.5 MB, e.g. 36+ MB with many images) upload in 4 MB chunks
    // to stay well under Cloud Run's 32 MB HTTP/1.1 request body ceiling.
    const startRes = await fetch('/api/state/upload/start', { method: 'POST' });
    if (!startRes.ok) return false;
    const startData = (await startRes.json()) as {
      ok?: boolean;
      uploadId?: string;
      chunkSize?: number;
      maxChunks?: number;
    };
    if (!startData.ok || !startData.uploadId) return false;

    const uploadId = startData.uploadId;
    const chunkSize =
      typeof startData.chunkSize === 'number' && startData.chunkSize > 0
        ? startData.chunkSize
        : SERVER_CHUNK_BYTES;
    const totalChunks = Math.ceil(bytes.byteLength / chunkSize);
    if (startData.maxChunks && totalChunks > startData.maxChunks) {
      await fetch(`/api/state/upload/${encodeURIComponent(uploadId)}`, {
        method: 'DELETE',
      }).catch(() => {});
      return false;
    }

    for (let i = 0; i < totalChunks; i += 1) {
      const start = i * chunkSize;
      const end = Math.min(bytes.byteLength, start + chunkSize);
      const chunkBuf = bytes.slice(start, end);
      const chunkRes = await fetch(
        `/api/state/upload/${encodeURIComponent(uploadId)}/chunk/${i}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: chunkBuf,
        }
      );
      if (!chunkRes.ok) {
        await fetch(`/api/state/upload/${encodeURIComponent(uploadId)}`, {
          method: 'DELETE',
        }).catch(() => {});
        return false;
      }
    }

    const commitRes = await fetch(
      `/api/state/upload/${encodeURIComponent(uploadId)}/commit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ totalChunks }),
      }
    );
    return commitRes.ok;
  } catch {
    return false;
  }
}

export async function saveServerState(data: PersistedData): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    serverSavePending = data;
    serverSaveWaiters.push(resolve);
    if (serverSaveInFlight) return;

    const drain = async () => {
      serverSaveInFlight = true;
      while (serverSavePending) {
        const snapshot = serverSavePending;
        const batchWaiters = serverSaveWaiters;
        serverSavePending = null;
        serverSaveWaiters = [];
        const ok = await uploadServerStateOnce(snapshot);
        for (const w of batchWaiters) {
          w(ok);
        }
      }
      serverSaveInFlight = false;
    };
    void drain();
  });
}

export async function resetServerState(): Promise<boolean> {
  try {
    const res = await fetch('/api/state', { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function persistAllTargets(
  data: PersistedData
): Promise<{ saved: boolean; serverOk: boolean; idbOk: boolean; lsOk: boolean }> {
  const stamped: PersistedData = {
    ...data,
    updatedAt: data.updatedAt || Date.now(),
  };
  const lsOk = saveLocalStorageMirror(stamped);
  const [idbOk, serverOk] = await Promise.all([
    saveIndexedDbState(stamped),
    saveServerState(stamped),
  ]);
  return {
    saved: serverOk || idbOk || lsOk,
    serverOk,
    idbOk,
    lsOk,
  };
}

export async function clearAllPersistedTargets(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  await Promise.all([clearIndexedDbState(), resetServerState()]);
}
