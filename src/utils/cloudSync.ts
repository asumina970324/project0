import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  DocumentReference,
  DocumentSnapshot,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  query,
  Query,
  QuerySnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAPPED_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  CharacterProfile,
  GachaBanner,
  NewsSlide,
  PlotArc,
  PlotChapterNode,
  Skin,
  SkinCombo,
  SubmissionEntityType,
  WeaponProfile,
  WorkspaceSubmission,
} from '../types';
import {
  approximateJsonBytes,
  buildSubmissionId,
  chunkItemsByByteAndCount,
  findChangedBanners,
  mergeSubmissionsLists,
  parseBannerFromPayload,
  parseCharacterFromPayload,
  parseComboFromPayload,
  parseNewsFromPayload,
  parseSkinFromPayload,
  parseWeaponFromPayload,
  shouldRefreshWorkspaceCollections,
  shouldSkipCloudWrite,
} from './cloudMerge';
import {
  buildBannerCloudPayload,
  buildCharacterCloudPayload,
  buildComboCloudPayload,
  buildNewsCloudPayload,
  buildPlotArcCloudPayload,
  buildPlotNodeCloudPayload,
  buildSkinCloudPayload,
  buildUserGachaStateCloudPayload,
  buildWeaponCloudPayload,
  clampStr,
  compressCharacterToCloudBudget,
  formatCloudSyncErrorVi,
  isPermissionDeniedError,
  isQuotaExceededError,
  isValidInviteEmail,
  MAX_IMAGE_CHARS,
  normalizeInviteEmail,
  orderSkinsByWorkspaceOrder,
  toSafeDocId,
} from './cloudPayload';
import {
  isValidCharacterSpecialKind,
  isValidCombatRoleKey,
  isValidElementKey,
  sanitizeCharacterBonds,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from './elementMeta';
import { GachaState } from './gachaEngine';
import { PersistedData, sanitizePersistedData, syncSkinWithBanners } from './persistence';
import {
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from './characterKit';
import {
  normalizeWeaponRarity,
  sanitizeRecommendedTeams,
  sanitizeWeaponStats,
} from './weaponMeta';
import {
  DEFAULT_PLOT_ARCS,
  DEFAULT_PLOT_NODES,
  isValidPlotNodeKind,
  sortPlotArcs,
  sortPlotNodes,
} from './plotAtlas';

export interface CloudWorkspaceMeta {
  id: string;
  name: string;
  ownerUid: string;
  openEditForSignedIn: boolean;
  requireApproval: boolean;
  skinOrder: string[];
  updatedAtMs?: number;
}

export interface CloudInviteEntry {
  email: string;
  addedByUid: string;
}

export interface CloudSnapshotPayload {
  meta: CloudWorkspaceMeta;
  skins: Skin[];
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  combos: SkinCombo[];
  banners: GachaBanner[];
  newsSlides: NewsSlide[];
  plotArcs?: PlotArc[];
  plotNodes?: PlotChapterNode[];
}

export interface PushWorkspaceResult extends CloudWorkspaceMeta {
  syncStats?: {
    written: number;
    deleted: number;
    skipped: number;
  };
}

const SKIN_OPTIONAL_KEYS = [
  'originalPrice',
  'discountEndLabel',
  'gachaPointCost',
  'bannerId',
  'specialTag',
  'crystalGemCost',
  'splashUrl',
  'effectSummary',
  'versionAdded',
] as const;

const CHAR_OPTIONAL_KEYS = [
  'elementKey',
  'combatRoleKey',
  'characterKind',
  'elementForms',
  'duoPartners',
  'nation',
  'species',
  'versionAdded',
  'e6ImageUrl',
  'bonds',
  'recommendedTeams',
  'recommendedWeaponIds',
  'kit',
] as const;

const WEAPON_OPTIONAL_KEYS = [
  'combatRoleKey',
  'elementKey',
  'signatureCharacter',
  'versionAdded',
  'passiveName',
  'description',
  'releaseDate',
] as const;

const COMBO_OPTIONAL_KEYS = ['badgeLabel', 'discountEndLabel'] as const;

const NEWS_OPTIONAL_KEYS = ['targetBannerId', 'targetSkinId'] as const;

const PLOT_ARC_OPTIONAL_KEYS = ['subtitle', 'versionRange', 'description'] as const;

const PLOT_NODE_OPTIONAL_KEYS = [
  'parentId',
  'branchSide',
  'versionLabel',
  'subtitle',
  'keyBeats',
  'featuredCharacters',
  'imageUrl',
  'isHighlight',
] as const;

function withDeletedOptionalFields(
  updateFields: Record<string, unknown>,
  optionalKeys: readonly string[],
  existingDoc?: Record<string, unknown>
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...updateFields };
  for (const key of optionalKeys) {
    if (!(key in next) || next[key] === undefined) {
      if (!existingDoc || (key in existingDoc && existingDoc[key] !== undefined)) {
        next[key] = deleteField();
      } else {
        delete next[key];
      }
    }
  }
  return next;
}

function isOfflineLikeError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('client is offline') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('unavailable') ||
    msg.includes('network')
  );
}

async function getDocFresh<T>(ref: DocumentReference<T>): Promise<DocumentSnapshot<T>> {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (isOfflineLikeError(err)) {
      return getDoc(ref);
    }
    throw err;
  }
}

async function getDocsFresh<T>(q: Query<T>): Promise<QuerySnapshot<T>> {
  try {
    return await getDocsFromServer(q);
  } catch (err) {
    if (isOfflineLikeError(err)) {
      return getDocs(q);
    }
    throw err;
  }
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const runWorker = async () => {
    while (nextIndex < items.length) {
      const idx = nextIndex;
      nextIndex += 1;
      results[idx] = await worker(items[idx], idx);
    }
  };
  const workers = Array.from(
    { length: Math.min(Math.max(1, concurrency), items.length) },
    () => runWorker()
  );
  await Promise.all(workers);
  return results;
}

export async function compressDataUrlToBudget(
  url: string,
  maxChars = 420_000,
  maxStartDim = 960
): Promise<string> {
  if (!url || !url.startsWith('data:image/') || url.length <= maxChars) {
    return url;
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return url;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const rawSteps = [
        ...(maxStartDim > 960
          ? [
              { maxDim: maxStartDim, quality: 0.9, mime: 'image/webp' },
              { maxDim: 1280, quality: 0.85, mime: 'image/webp' },
            ]
          : []),
        { maxDim: Math.min(960, maxStartDim), quality: 0.84, mime: 'image/webp' },
        { maxDim: Math.min(820, maxStartDim), quality: 0.74, mime: 'image/webp' },
        { maxDim: Math.min(680, maxStartDim), quality: 0.64, mime: 'image/webp' },
        { maxDim: Math.min(560, maxStartDim), quality: 0.56, mime: 'image/webp' },
        { maxDim: Math.min(560, maxStartDim), quality: 0.6, mime: 'image/jpeg' },
        { maxDim: Math.min(460, maxStartDim), quality: 0.52, mime: 'image/jpeg' },
        { maxDim: Math.min(360, maxStartDim), quality: 0.45, mime: 'image/jpeg' },
        { maxDim: Math.min(280, maxStartDim), quality: 0.4, mime: 'image/jpeg' },
        { maxDim: Math.min(220, maxStartDim), quality: 0.35, mime: 'image/jpeg' },
        { maxDim: Math.min(160, maxStartDim), quality: 0.3, mime: 'image/jpeg' },
      ];
      const seenStep = new Set<string>();
      const steps = rawSteps.filter((s) => {
        const key = `${s.mime}:${s.maxDim}:${s.quality}`;
        if (seenStep.has(key)) return false;
        seenStep.add(key);
        return true;
      });
      let best = url;

      for (const step of steps) {
        let width = img.naturalWidth || 800;
        let height = img.naturalHeight || 800;
        if (width > step.maxDim || height > step.maxDim) {
          const ratio = Math.min(step.maxDim / width, step.maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        if (step.mime === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const encoded = canvas.toDataURL(step.mime, step.quality);
        if (encoded.length < best.length) {
          best = encoded;
        }
        if (encoded.length <= maxChars) {
          resolve(encoded);
          return;
        }
      }
      resolve(best);
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

async function prepareSkinForCloud(skin: Skin): Promise<Skin> {
  let imageUrl = await compressDataUrlToBudget(skin.imageUrl, 240_000, 880);
  let splashUrl = skin.splashUrl
    ? await compressDataUrlToBudget(skin.splashUrl, 200_000, 880)
    : undefined;

  if (splashUrl && imageUrl.length + splashUrl.length > 520_000) {
    const remainingForSplash = Math.max(140_000, 500_000 - imageUrl.length);
    splashUrl = await compressDataUrlToBudget(splashUrl, remainingForSplash, 680);
  }
  if (splashUrl && imageUrl.length + splashUrl.length > 560_000) {
    const remainingForMain = Math.max(160_000, 520_000 - splashUrl.length);
    imageUrl = await compressDataUrlToBudget(imageUrl, remainingForMain, 680);
  }
  if (imageUrl.startsWith('data:') && imageUrl.length > MAX_IMAGE_CHARS) {
    throw new Error(`Ảnh skin "${skin.name}" quá lớn (> 850 KB). Hãy chọn ảnh nhẹ hơn.`);
  }
  if (splashUrl && splashUrl.startsWith('data:') && splashUrl.length > MAX_IMAGE_CHARS) {
    splashUrl = await compressDataUrlToBudget(splashUrl, 240_000, 600);
    if (splashUrl.startsWith('data:') && splashUrl.length > MAX_IMAGE_CHARS) {
      throw new Error(`Ảnh nền skin "${skin.name}" quá lớn (> 850 KB). Hãy chọn ảnh nhẹ hơn.`);
    }
  }
  return {
    ...skin,
    imageUrl,
    ...(splashUrl ? { splashUrl } : { splashUrl: undefined }),
  };
}

export async function prepareCharacterForCloud(
  profile: CharacterProfile
): Promise<CharacterProfile> {
  return compressCharacterToCloudBudget(profile, compressDataUrlToBudget);
}

async function prepareWeaponForCloud(weapon: WeaponProfile): Promise<WeaponProfile> {
  const imageUrl = weapon.imageUrl
    ? await compressDataUrlToBudget(weapon.imageUrl, 240_000, 880)
    : '';
  if (imageUrl.startsWith('data:') && imageUrl.length > MAX_IMAGE_CHARS) {
    throw new Error(`Ảnh Odoramenta "${weapon.name}" quá lớn (> 850 KB). Hãy chọn ảnh nhẹ hơn.`);
  }
  return {
    ...weapon,
    imageUrl,
  };
}

export function isBootstrappedAdmin(user: User | null): boolean {
  return Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === ADMIN_BOOTSTRAPPED_EMAIL
  );
}

export async function probeWorkspaceAccess(
  workspaceId: string,
  user: User
): Promise<
  | { status: 'ready'; meta: CloudWorkspaceMeta }
  | { status: 'missing' }
  | { status: 'denied' }
> {
  const path = `workspaces/${workspaceId}`;
  try {
    const snap = await getDocFresh(doc(db, 'workspaces', workspaceId));
    if (!snap.exists()) {
      return { status: 'missing' };
    }
    const raw = snap.data();
    const updatedAtMs =
      typeof raw.updatedAt?.toMillis === 'function' ? raw.updatedAt.toMillis() : 0;
    return {
      status: 'ready',
      meta: {
        id: workspaceId,
        name: String(raw.name || 'Aurelle Atelier'),
        ownerUid: String(raw.ownerUid || ''),
        openEditForSignedIn: Boolean(raw.openEditForSignedIn),
        requireApproval: raw.requireApproval !== false,
        skinOrder: Array.isArray(raw.skinOrder) ? raw.skinOrder.map(String) : [],
        updatedAtMs,
      },
    };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Diagnostics logged by handleFirestoreError; report denied status cleanly to UI
      }
      return { status: 'denied' };
    }
    throw error;
  }
}

export interface CloudRealtimeErrorInfo {
  isPermissionDenied: boolean;
  message: string;
}

export interface SubscribeWorkspaceOptions {
  getLastSyncedUpdatedAtMs?: () => number;
  getLocalCounts?: () => { skinCount: number; charCount: number };
  onSyncedUpdatedAt?: (updatedAtMs: number) => void;
  isLocalPlotAtlasMissing?: () => boolean;
  onPlotAtlasError?: (message: string) => void;
}

export interface WorkspaceCollectionsResult extends Partial<CloudSnapshotPayload> {
  plotAtlasError?: string;
}

function mapSkinDoc(d: { id: string; data: () => Record<string, unknown> }): Skin {
  const raw = d.data();
  const id = String(raw.id || d.id);
  const name = String(raw.name || 'Trang phục');
  const isCrystal =
    raw.tier === 'crystal' ||
    raw.tier === 'CRYSTAL' ||
    raw.specialTag === 'crystal' ||
    raw.priceCurrency === 'crystal_gem' ||
    raw.bannerId === 'banner-crystal-permanent' ||
    id === 'skin-crystal-moonlit-reverie' ||
    /^\s*crystal\s*:/i.test(name);
  const resolvedTier: Skin['tier'] =
    raw.tier === 'crystal' ||
    raw.tier === 'CRYSTAL' ||
    (isCrystal && raw.tier !== 4)
      ? 'crystal'
      : raw.tier === 4
        ? 4
        : 5;
  const sk: Skin = {
    id,
    name,
    character: String(raw.character || 'Nhân vật'),
    theme: String(raw.theme || 'Bộ sưu tập'),
    tier: resolvedTier,
    acquisitionType: isCrystal
      ? 'gacha'
      : raw.acquisitionType === 'normal' ||
          raw.acquisitionType === 'special' ||
          raw.acquisitionType === 'free'
        ? raw.acquisitionType
        : 'gacha',
    priceAmount: Math.max(0, Number(raw.priceAmount) || (isCrystal ? 1 : 0)),
    priceCurrency: isCrystal
      ? 'crystal_gem'
      : ((raw.priceCurrency || 'gacha_points') as Skin['priceCurrency']),
    imageUrl: String(raw.imageUrl || ''),
    tagline: String(raw.tagline || ''),
    description: String(raw.description || ''),
    releaseDate: String(raw.releaseDate || '2026-12-01'),
  };
  if (typeof raw.originalPrice === 'number') sk.originalPrice = raw.originalPrice;
  if (typeof raw.discountEndLabel === 'string' && raw.discountEndLabel) {
    sk.discountEndLabel = raw.discountEndLabel;
  }
  if (isCrystal) {
    sk.specialTag = 'crystal';
    sk.bannerId = 'banner-crystal-permanent';
    sk.crystalGemCost =
      typeof raw.crystalGemCost === 'number' && raw.crystalGemCost > 0
        ? Math.round(raw.crystalGemCost)
        : 1;
  } else {
    if (raw.specialTag === 'battle_pass') {
      sk.specialTag = 'battle_pass';
      sk.tier = 5;
    }
    if (typeof raw.gachaPointCost === 'number') sk.gachaPointCost = raw.gachaPointCost;
    if (typeof raw.bannerId === 'string' && raw.bannerId) sk.bannerId = raw.bannerId;
  }
  if (typeof raw.splashUrl === 'string' && raw.splashUrl) sk.splashUrl = raw.splashUrl;
  if (typeof raw.effectSummary === 'string' && raw.effectSummary) {
    sk.effectSummary = raw.effectSummary;
  }
  if (typeof raw.versionAdded === 'string' && raw.versionAdded) {
    sk.versionAdded = raw.versionAdded;
  }
  return sk;
}

function mapCharacterDoc(d: { data: () => Record<string, unknown> }): CharacterProfile {
  const raw = d.data();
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

function mapWeaponDoc(d: { id: string; data: () => Record<string, unknown> }): WeaponProfile {
  const raw = d.data();
  const wp: WeaponProfile = {
    id: String(raw.id || d.id),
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

function mapPlotArcsSnapshot(
  snap: QuerySnapshot<Record<string, unknown>>
): PlotArc[] {
  return sortPlotArcs(
    snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: String(raw.id || d.id),
        title: String(raw.title || 'Hồi truyện'),
        ...(typeof raw.subtitle === 'string' && raw.subtitle ? { subtitle: raw.subtitle } : {}),
        ...(typeof raw.versionRange === 'string' && raw.versionRange
          ? { versionRange: raw.versionRange }
          : {}),
        order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : 1,
        ...(typeof raw.description === 'string' && raw.description
          ? { description: raw.description }
          : {}),
        updatedAt: Number.isFinite(Number(raw.updatedAtMs)) ? Number(raw.updatedAtMs) : 1,
      };
    })
  );
}

function mapPlotNodesSnapshot(
  snap: QuerySnapshot<Record<string, unknown>>
): PlotChapterNode[] {
  return sortPlotNodes(
    snap.docs.map((d) => {
      const raw = d.data();
      const kind = isValidPlotNodeKind(raw.kind) ? raw.kind : 'main';
      return {
        id: String(raw.id || d.id),
        arcId: String(raw.arcId || ''),
        ...(typeof raw.parentId === 'string' && raw.parentId ? { parentId: raw.parentId } : {}),
        kind,
        ...(kind !== 'main' && kind !== 'landmark'
          ? { branchSide: raw.branchSide === 'above' ? 'above' : 'below' }
          : {}),
        title: String(raw.title || 'Chương'),
        ...(typeof raw.versionLabel === 'string' && raw.versionLabel
          ? { versionLabel: raw.versionLabel }
          : {}),
        ...(typeof raw.subtitle === 'string' && raw.subtitle ? { subtitle: raw.subtitle } : {}),
        summary: String(raw.summary || ''),
        ...(Array.isArray(raw.keyBeats)
          ? { keyBeats: raw.keyBeats.map(String).filter(Boolean) }
          : {}),
        ...(Array.isArray(raw.featuredCharacters)
          ? { featuredCharacters: raw.featuredCharacters.map(String).filter(Boolean) }
          : {}),
        ...(typeof raw.imageUrl === 'string' && raw.imageUrl ? { imageUrl: raw.imageUrl } : {}),
        order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : 1,
        ...(raw.isHighlight ? { isHighlight: true } : {}),
        updatedAt: Number.isFinite(Number(raw.updatedAtMs)) ? Number(raw.updatedAtMs) : 1,
      };
    })
  );
}

export async function fetchPlotAtlasOnce(
  workspaceId: string
): Promise<{ plotArcs: PlotArc[]; plotNodes: PlotChapterNode[] }> {
  const plotArcsPath = `workspaces/${workspaceId}/plotArcs`;
  const plotNodesPath = `workspaces/${workspaceId}/plotNodes`;
  try {
    const plotArcsSnap = await getDocsFresh(
      query(collection(db, plotArcsPath), where('workspaceId', '==', workspaceId), limit(60))
    );
    const plotArcs = mapPlotArcsSnapshot(plotArcsSnap);
    if (plotArcs.length === 0) {
      return { plotArcs: [], plotNodes: [] };
    }
    const plotNodesSnap = await getDocsFresh(
      query(collection(db, plotNodesPath), where('workspaceId', '==', workspaceId), limit(250))
    );
    const plotNodes = mapPlotNodesSnapshot(plotNodesSnap);
    return { plotArcs, plotNodes };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, plotArcsPath);
  }
}

export async function fetchWorkspaceCollectionsOnce(
  workspaceId: string,
  skinOrder: string[] = []
): Promise<WorkspaceCollectionsResult> {
  const skinsPath = `workspaces/${workspaceId}/skins`;
  const charsPath = `workspaces/${workspaceId}/characters`;
  const weaponsPath = `workspaces/${workspaceId}/weapons`;
  const combosPath = `workspaces/${workspaceId}/combos`;
  const bannersPath = `workspaces/${workspaceId}/banners`;
  const newsPath = `workspaces/${workspaceId}/news`;
  const plotArcsPath = `workspaces/${workspaceId}/plotArcs`;
  const plotNodesPath = `workspaces/${workspaceId}/plotNodes`;

  let plotAtlasErr: unknown = null;

  try {
    const [
      skinsSnap,
      charsSnap,
      weaponsSnap,
      combosSnap,
      bannersSnap,
      newsSnap,
      plotArcsSnap,
      plotNodesSnap,
    ] = await Promise.all([
      getDocsFresh(query(collection(db, skinsPath), where('workspaceId', '==', workspaceId), limit(400))),
      getDocsFresh(query(collection(db, charsPath), where('workspaceId', '==', workspaceId), limit(500))),
      getDocsFresh(query(collection(db, weaponsPath), where('workspaceId', '==', workspaceId), limit(350))),
      getDocsFresh(query(collection(db, combosPath), where('workspaceId', '==', workspaceId), limit(80))),
      getDocsFresh(query(collection(db, bannersPath), where('workspaceId', '==', workspaceId), limit(40))),
      getDocsFresh(query(collection(db, newsPath), where('workspaceId', '==', workspaceId), limit(60))),
      getDocsFresh(query(collection(db, plotArcsPath), where('workspaceId', '==', workspaceId), limit(60))).catch(
        (err) => {
          plotAtlasErr = plotAtlasErr || err;
          return null;
        }
      ),
      getDocsFresh(query(collection(db, plotNodesPath), where('workspaceId', '==', workspaceId), limit(250))).catch(
        (err) => {
          plotAtlasErr = plotAtlasErr || err;
          return null;
        }
      ),
    ]);

    const skins = orderSkinsByWorkspaceOrder(
      skinsSnap.docs.map((d) => mapSkinDoc({ id: d.id, data: () => d.data() })),
      skinOrder
    );
    const characters = charsSnap.docs.map((d) => mapCharacterDoc({ data: () => d.data() }));
    const weapons = weaponsSnap.docs.map((d) => mapWeaponDoc({ id: d.id, data: () => d.data() }));
    const combos: SkinCombo[] = combosSnap.docs.map((d) => {
      const raw = d.data();
      const combo: SkinCombo = {
        id: String(raw.id || d.id),
        title: String(raw.title || 'Combo 2 Skin'),
        description: String(raw.description || ''),
        skinIds: Array.isArray(raw.skinIds) ? raw.skinIds.map(String).slice(0, 2) : ['', ''],
        priceCurrency: raw.priceCurrency === 'stone_star' ? 'stone_star' : 'stone_normal',
        comboPrice: Math.max(0, Number(raw.comboPrice) || 0),
        originalTotalPrice: Math.max(0, Number(raw.originalTotalPrice) || 0),
      };
      if (typeof raw.badgeLabel === 'string' && raw.badgeLabel) combo.badgeLabel = raw.badgeLabel;
      if (typeof raw.discountEndLabel === 'string' && raw.discountEndLabel) {
        combo.discountEndLabel = raw.discountEndLabel;
      }
      return combo;
    });

    const sortedBanners = [...bannersSnap.docs].sort((a, b) => {
      const aData = a.data();
      const bData = b.data();
      const aMs = typeof aData.createdAt?.toMillis === 'function' ? aData.createdAt.toMillis() : 0;
      const bMs = typeof bData.createdAt?.toMillis === 'function' ? bData.createdAt.toMillis() : 0;
      if (aMs !== bMs) return aMs - bMs;
      return a.id.localeCompare(b.id);
    });
    const banners: GachaBanner[] = sortedBanners.map((d) => {
      const raw = d.data();
      return {
        id: String(raw.id || d.id),
        title: String(raw.title || 'Banner Gacha'),
        subtitle: String(raw.subtitle || ''),
        period: String(raw.period || 'Giới hạn'),
        kind: raw.kind === 'normal' ? 'normal' : 'limit',
        featuredSkinIds: Array.isArray(raw.featuredSkinIds) ? raw.featuredSkinIds.map(String) : [],
        heroImageUrl: String(raw.heroImageUrl || ''),
        accentFrom: String(raw.accentFrom || '#111827'),
        accentTo: String(raw.accentTo || '#B45309'),
      };
    });

    const newsSlides: NewsSlide[] = newsSnap.docs.map((d) => {
      const raw = d.data();
      const slide: NewsSlide = {
        id: String(raw.id || d.id),
        kicker: String(raw.kicker || 'Tin Mới'),
        title: String(raw.title || 'Thông báo'),
        subtitle: String(raw.subtitle || ''),
        dateLabel: String(raw.dateLabel || 'Mới Cập Nhật'),
        imageUrl: String(raw.imageUrl || ''),
        actionLabel: String(raw.actionLabel || 'Xem Ngay'),
        targetTab: (raw.targetTab || 'recommended') as NewsSlide['targetTab'],
      };
      if (typeof raw.targetBannerId === 'string' && raw.targetBannerId) {
        slide.targetBannerId = raw.targetBannerId;
      }
      if (typeof raw.targetSkinId === 'string' && raw.targetSkinId) {
        slide.targetSkinId = raw.targetSkinId;
      }
      return slide;
    });

    const plotArcs: PlotArc[] | undefined = plotArcsSnap
      ? mapPlotArcsSnapshot(plotArcsSnap)
      : undefined;

    const plotNodes: PlotChapterNode[] | undefined = plotNodesSnap
      ? mapPlotNodesSnapshot(plotNodesSnap)
      : undefined;

    return {
      skins,
      characters,
      weapons,
      combos,
      banners,
      newsSlides,
      ...(plotArcs !== undefined ? { plotArcs } : {}),
      ...(plotNodes !== undefined ? { plotNodes } : {}),
      ...(plotAtlasErr ? { plotAtlasError: formatCloudSyncErrorVi(plotAtlasErr) } : {}),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `workspaces/${workspaceId}`);
  }
}

export async function touchWorkspaceUpdatedAt(workspaceId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Best-effort bump for remote listeners; ignore if role cannot touch root doc
  }
}

export function subscribeWorkspaceRealtime(
  workspaceId: string,
  onUpdate: (partial: Partial<CloudSnapshotPayload>, skippedHeavyFetch?: boolean) => void,
  onAccessError: (info: CloudRealtimeErrorInfo) => void,
  options?: SubscribeWorkspaceOptions
): () => void {
  let active = true;
  let fetchingCollections = false;
  let checkedPlotAtlasThisSession = false;
  let pendingResync: { meta: CloudWorkspaceMeta; order: string[]; updatedAtMs: number } | null = null;
  let lastHandledRemoteAt = Math.max(0, Number(options?.getLastSyncedUpdatedAtMs?.()) || 0);

  const handleSnapErr = (op: OperationType, path: string) => (err: unknown) => {
    const denied = isPermissionDeniedError(err);
    const friendlyMsg = formatCloudSyncErrorVi(err);
    try {
      handleFirestoreError(err, op, path);
    } catch {
      if (active) {
        onAccessError({
          isPermissionDenied: denied,
          message: friendlyMsg,
        });
      }
    }
  };

  const runCollectionFetch = (
    meta: CloudWorkspaceMeta,
    currentOrder: string[],
    updatedAtMs: number
  ) => {
    if (!active) return;
    if (fetchingCollections) {
      pendingResync = { meta, order: currentOrder, updatedAtMs };
      return;
    }
    fetchingCollections = true;
    void fetchWorkspaceCollectionsOnce(workspaceId, currentOrder)
      .then((collections) => {
        if (!active) return;
        const { plotAtlasError, ...payload } = collections;
        checkedPlotAtlasThisSession = true;
        // Only mark this remote timestamp synced when Plot Atlas also succeeded
        if (
          updatedAtMs > 0 &&
          !plotAtlasError &&
          payload.plotArcs !== undefined &&
          payload.plotNodes !== undefined
        ) {
          lastHandledRemoteAt = Math.max(lastHandledRemoteAt, updatedAtMs);
          options?.onSyncedUpdatedAt?.(lastHandledRemoteAt);
        }
        onUpdate({ meta, ...payload }, false);
        if (plotAtlasError) {
          options?.onPlotAtlasError?.(plotAtlasError);
        }
      })
      .catch((err) => {
        if (!active) return;
        const denied = isPermissionDeniedError(err);
        onAccessError({
          isPermissionDenied: denied,
          message: formatCloudSyncErrorVi(err),
        });
      })
      .finally(() => {
        fetchingCollections = false;
        if (active && pendingResync) {
          const queued = pendingResync;
          pendingResync = null;
          runCollectionFetch(queued.meta, queued.order, queued.updatedAtMs);
        }
      });
  };

  // Single lightweight root-doc listener (~500 bytes = 1 read unit) gates heavy collection reads
  const unsubWorkspace = onSnapshot(
    doc(db, 'workspaces', workspaceId),
    (snap) => {
      if (!active || !snap.exists()) return;
      const d = snap.data();
      const updatedAtMs =
        typeof d.updatedAt?.toMillis === 'function' ? d.updatedAt.toMillis() : 0;
      const currentOrder = Array.isArray(d.skinOrder) ? d.skinOrder.map(String) : [];
      const meta: CloudWorkspaceMeta = {
        id: workspaceId,
        name: String(d.name || 'Aurelle Atelier'),
        ownerUid: String(d.ownerUid || ''),
        openEditForSignedIn: Boolean(d.openEditForSignedIn),
        requireApproval: d.requireApproval !== false,
        skinOrder: currentOrder,
        updatedAtMs,
      };
      onUpdate({ meta }, true);

      const counts = options?.getLocalCounts?.() ?? { skinCount: 0, charCount: 0 };
      const needsFetch = shouldRefreshWorkspaceCollections({
        remoteUpdatedAtMs: updatedAtMs,
        lastSyncedUpdatedAtMs: lastHandledRemoteAt,
        localSkinCount: counts.skinCount,
        localCharCount: counts.charCount,
      });

      if (!needsFetch) {
        // Lightweight auto-heal: if browser cached lastSyncedUpdatedAtMs before Plot Atlas synced
        // (or when only default demo arcs remain), fetch only plotArcs/plotNodes without re-reading skins/chars.
        if (!checkedPlotAtlasThisSession && options?.isLocalPlotAtlasMissing?.()) {
          checkedPlotAtlasThisSession = true;
          void fetchPlotAtlasOnce(workspaceId)
            .then(({ plotArcs, plotNodes }) => {
              if (!active) return;
              if (plotArcs.length > 0 || plotNodes.length > 0) {
                onUpdate({ meta, plotArcs, plotNodes }, false);
              }
            })
            .catch((err) => {
              if (!active) return;
              options?.onPlotAtlasError?.(formatCloudSyncErrorVi(err));
            });
        }
        return;
      }

      runCollectionFetch(meta, currentOrder, updatedAtMs);
    },
    handleSnapErr(OperationType.GET, `workspaces/${workspaceId}`)
  );

  return () => {
    active = false;
    unsubWorkspace();
  };
}

export async function pushLocalWorkspaceToCloud(
  workspaceId: string,
  user: User,
  localData: PersistedData,
  options?: {
    openEditForSignedIn?: boolean;
    requireApproval?: boolean;
    existingBaseline?: Partial<CloudSnapshotPayload> | null;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<PushWorkspaceResult> {
  const openEditForSignedIn = options?.openEditForSignedIn ?? true;
  const requireApproval = options?.requireApproval ?? true;
  const sanitized = sanitizePersistedData(localData);
  const wsRef = doc(db, 'workspaces', workspaceId);
  const wsPath = `workspaces/${workspaceId}`;

  let existingCreatedAt: unknown = null;
  let existingOwnerUid = user.uid;
  let existingOpenEdit = openEditForSignedIn;
  let existingRequireApproval = requireApproval;
  let existingSkinOrder: string[] = [];
  let existingUpdatedAtMs: number | undefined;

  try {
    const existingSnap = await getDocFresh(wsRef);
    if (existingSnap.exists()) {
      const d = existingSnap.data();
      existingCreatedAt = d.createdAt;
      existingOwnerUid = String(d.ownerUid || user.uid);
      existingOpenEdit = Boolean(d.openEditForSignedIn);
      existingRequireApproval = d.requireApproval !== false;
      existingSkinOrder = Array.isArray(d.skinOrder) ? d.skinOrder.map(String) : [];
      if (typeof d.updatedAt?.toMillis === 'function') {
        existingUpdatedAtMs = d.updatedAt.toMillis();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, wsPath);
  }

  const skinOrder = sanitized.skins.map((s) => s.id).slice(0, 200);

  if (!existingCreatedAt) {
    try {
      await setDoc(wsRef, {
        name: 'Aurelle Atelier Studio',
        ownerUid: user.uid,
        openEditForSignedIn,
        requireApproval,
        skinOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, wsPath);
    }
  }

  // Compress oversized data-URLs cleanly with bounded concurrency so every single doc stays < 880 KB
  const compressedSkins = await mapWithConcurrency(
    sanitized.skins,
    4,
    (sk) => prepareSkinForCloud(sk)
  );
  const compressedChars = await mapWithConcurrency(
    sanitized.characters,
    4,
    (c) => prepareCharacterForCloud(c)
  );
  const compressedWeapons = await mapWithConcurrency(
    sanitized.weapons,
    4,
    (w) => prepareWeaponForCloud(w)
  );
  const compressedBanners = await mapWithConcurrency(
    sanitized.banners,
    2,
    async (b) => ({
      ...b,
      heroImageUrl: await compressDataUrlToBudget(b.heroImageUrl, 600_000, 1600),
    })
  );
  const compressedNews = await mapWithConcurrency(
    sanitized.newsSlides,
    2,
    async (n) => ({
      ...n,
      imageUrl: await compressDataUrlToBudget(n.imageUrl, 400_000, 1280),
    })
  );
  const localPlotArcs = sanitized.plotArcs || DEFAULT_PLOT_ARCS;
  const localPlotNodes = sanitized.plotNodes || DEFAULT_PLOT_NODES;
  const compressedPlotNodes = await mapWithConcurrency(
    localPlotNodes,
    3,
    async (node) => ({
      ...node,
      imageUrl: node.imageUrl
        ? await compressDataUrlToBudget(node.imageUrl, 320_000, 1280)
        : node.imageUrl,
    })
  );

  const baseline = options?.existingBaseline ?? null;
  const hasCompleteBaseline = Boolean(
    baseline &&
      Array.isArray(baseline.skins) &&
      Array.isArray(baseline.characters) &&
      Array.isArray(baseline.weapons) &&
      Array.isArray(baseline.combos) &&
      Array.isArray(baseline.banners) &&
      Array.isArray(baseline.newsSlides) &&
      Array.isArray(baseline.plotArcs) &&
      Array.isArray(baseline.plotNodes)
  );

  const fetchExistingDocs = async (
    sub: string,
    maxDocs = 300
  ): Promise<Map<string, Record<string, unknown>>> => {
    const p = `workspaces/${workspaceId}/${sub}`;
    try {
      const snap = await getDocsFresh(
        query(collection(db, p), where('workspaceId', '==', workspaceId), limit(maxDocs))
      );
      const map = new Map<string, Record<string, unknown>>();
      for (const d of snap.docs) {
        map.set(d.id, d.data() as Record<string, unknown>);
      }
      return map;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, p);
    }
  };

  let existingSkinPayloads: Map<string, Record<string, unknown>>;
  let existingCharPayloads: Map<string, Record<string, unknown>>;
  let existingWeaponPayloads: Map<string, Record<string, unknown>>;
  let existingComboPayloads: Map<string, Record<string, unknown>>;
  let existingBannerPayloads: Map<string, Record<string, unknown>>;
  let existingNewsPayloads: Map<string, Record<string, unknown>>;
  let existingPlotArcPayloads: Map<string, Record<string, unknown>>;
  let existingPlotNodePayloads: Map<string, Record<string, unknown>>;

  if (hasCompleteBaseline && baseline) {
    // Zero extra collection reads when we already have this session's full cloud snapshot
    existingSkinPayloads = new Map(
      (baseline.skins || []).map((sk) => [sk.id, buildSkinCloudPayload(sk, workspaceId, user.uid)])
    );
    existingCharPayloads = new Map(
      (baseline.characters || []).map((ch) => {
        const charId = toSafeDocId('char', ch.name);
        return [charId, buildCharacterCloudPayload(ch, charId, workspaceId, user.uid)];
      })
    );
    existingWeaponPayloads = new Map(
      (baseline.weapons || []).map((wp) => [wp.id, buildWeaponCloudPayload(wp, workspaceId, user.uid)])
    );
    existingComboPayloads = new Map(
      (baseline.combos || []).map((c) => [c.id, buildComboCloudPayload(c, workspaceId, user.uid)])
    );
    existingBannerPayloads = new Map(
      (baseline.banners || []).map((b) => [b.id, buildBannerCloudPayload(b, workspaceId, user.uid)])
    );
    existingNewsPayloads = new Map(
      (baseline.newsSlides || []).map((n) => [n.id, buildNewsCloudPayload(n, workspaceId, user.uid)])
    );
    existingPlotArcPayloads = new Map(
      (baseline.plotArcs || []).map((a) => [a.id, buildPlotArcCloudPayload(a, workspaceId, user.uid)])
    );
    existingPlotNodePayloads = new Map(
      (baseline.plotNodes || []).map((n) => [n.id, buildPlotNodeCloudPayload(n, workspaceId, user.uid)])
    );
  } else {
    [
      existingSkinPayloads,
      existingCharPayloads,
      existingWeaponPayloads,
      existingComboPayloads,
      existingBannerPayloads,
      existingNewsPayloads,
      existingPlotArcPayloads,
      existingPlotNodePayloads,
    ] = await Promise.all([
      fetchExistingDocs('skins', 400),
      fetchExistingDocs('characters', 500),
      fetchExistingDocs('weapons', 350),
      fetchExistingDocs('combos', 80),
      fetchExistingDocs('banners', 40),
      fetchExistingDocs('news', 60),
      fetchExistingDocs('plotArcs', 60),
      fetchExistingDocs('plotNodes', 250),
    ]);
  }

  const existingSkinIds = new Set(existingSkinPayloads.keys());
  const existingCharIds = new Set(existingCharPayloads.keys());
  const existingWeaponIds = new Set(existingWeaponPayloads.keys());
  const existingComboIds = new Set(existingComboPayloads.keys());
  const existingBannerIds = new Set(existingBannerPayloads.keys());
  const existingNewsIds = new Set(existingNewsPayloads.keys());
  const existingPlotArcIds = new Set(existingPlotArcPayloads.keys());
  const existingPlotNodeIds = new Set(existingPlotNodePayloads.keys());

  interface SizedWriteOp {
    approxBytes: number;
    kind: 'write' | 'delete';
    path: string;
    opType: OperationType;
    apply: (batch: ReturnType<typeof writeBatch>) => void;
    applySingle: () => Promise<void>;
  }
  const ops: SizedWriteOp[] = [];
  let skippedCount = 0;
  const pushedSkinIds = new Set<string>();
  const pushedCharIds = new Set<string>();
  const pushedWeaponIds = new Set<string>();
  const pushedComboIds = new Set<string>();
  const pushedBannerIds = new Set<string>();
  const pushedNewsIds = new Set<string>();
  const pushedPlotArcIds = new Set<string>();
  const pushedPlotNodeIds = new Set<string>();

  for (const sk of compressedSkins) {
    pushedSkinIds.add(sk.id);
    const payload = buildSkinCloudPayload(sk, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: sk.id,
        existingIds: existingSkinIds,
        localPayload: payload,
        baselinePayloadById: existingSkinPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'skins', sk.id);
    const docPath = `workspaces/${workspaceId}/skins/${sk.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingSkinIds.has(sk.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        SKIN_OPTIONAL_KEYS,
        existingSkinPayloads.get(sk.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingSkinIds) {
    if (!pushedSkinIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'skins', existingId);
      const docPath = `workspaces/${workspaceId}/skins/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const ch of compressedChars) {
    const charId = toSafeDocId('char', ch.name);
    pushedCharIds.add(charId);
    const payload = buildCharacterCloudPayload(ch, charId, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: charId,
        existingIds: existingCharIds,
        localPayload: payload,
        baselinePayloadById: existingCharPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'characters', charId);
    const docPath = `workspaces/${workspaceId}/characters/${charId}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingCharIds.has(charId)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        CHAR_OPTIONAL_KEYS,
        existingCharPayloads.get(charId)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingCharIds) {
    if (!pushedCharIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'characters', existingId);
      const docPath = `workspaces/${workspaceId}/characters/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const wp of compressedWeapons) {
    pushedWeaponIds.add(wp.id);
    const payload = buildWeaponCloudPayload(wp, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: wp.id,
        existingIds: existingWeaponIds,
        localPayload: payload,
        baselinePayloadById: existingWeaponPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'weapons', wp.id);
    const docPath = `workspaces/${workspaceId}/weapons/${wp.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingWeaponIds.has(wp.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        WEAPON_OPTIONAL_KEYS,
        existingWeaponPayloads.get(wp.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingWeaponIds) {
    if (!pushedWeaponIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'weapons', existingId);
      const docPath = `workspaces/${workspaceId}/weapons/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const combo of sanitized.combos) {
    pushedComboIds.add(combo.id);
    const payload = buildComboCloudPayload(combo, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: combo.id,
        existingIds: existingComboIds,
        localPayload: payload,
        baselinePayloadById: existingComboPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'combos', combo.id);
    const docPath = `workspaces/${workspaceId}/combos/${combo.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingComboIds.has(combo.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        COMBO_OPTIONAL_KEYS,
        existingComboPayloads.get(combo.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingComboIds) {
    if (!pushedComboIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'combos', existingId);
      const docPath = `workspaces/${workspaceId}/combos/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const banner of compressedBanners) {
    pushedBannerIds.add(banner.id);
    const payload = buildBannerCloudPayload(banner, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: banner.id,
        existingIds: existingBannerIds,
        localPayload: payload,
        baselinePayloadById: existingBannerPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'banners', banner.id);
    const docPath = `workspaces/${workspaceId}/banners/${banner.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingBannerIds.has(banner.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...updateFields, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...updateFields, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  if (compressedBanners.length > 0) {
    for (const existingId of existingBannerIds) {
      if (!pushedBannerIds.has(existingId)) {
        const ref = doc(db, 'workspaces', workspaceId, 'banners', existingId);
        const docPath = `workspaces/${workspaceId}/banners/${existingId}`;
        ops.push({
          approxBytes: 128,
          kind: 'delete',
          path: docPath,
          opType: OperationType.DELETE,
          apply: (b) => b.delete(ref),
          applySingle: () => deleteDoc(ref),
        });
      }
    }
  }

  for (const slide of compressedNews) {
    pushedNewsIds.add(slide.id);
    const payload = buildNewsCloudPayload(slide, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: slide.id,
        existingIds: existingNewsIds,
        localPayload: payload,
        baselinePayloadById: existingNewsPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'news', slide.id);
    const docPath = `workspaces/${workspaceId}/news/${slide.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingNewsIds.has(slide.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        NEWS_OPTIONAL_KEYS,
        existingNewsPayloads.get(slide.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingNewsIds) {
    if (!pushedNewsIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'news', existingId);
      const docPath = `workspaces/${workspaceId}/news/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const arc of localPlotArcs) {
    pushedPlotArcIds.add(arc.id);
    const payload = buildPlotArcCloudPayload(arc, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: arc.id,
        existingIds: existingPlotArcIds,
        localPayload: payload,
        baselinePayloadById: existingPlotArcPayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'plotArcs', arc.id);
    const docPath = `workspaces/${workspaceId}/plotArcs/${arc.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingPlotArcIds.has(arc.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        PLOT_ARC_OPTIONAL_KEYS,
        existingPlotArcPayloads.get(arc.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingPlotArcIds) {
    if (!pushedPlotArcIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'plotArcs', existingId);
      const docPath = `workspaces/${workspaceId}/plotArcs/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  for (const node of compressedPlotNodes) {
    pushedPlotNodeIds.add(node.id);
    const payload = buildPlotNodeCloudPayload(node, workspaceId, user.uid);
    if (
      shouldSkipCloudWrite({
        docId: node.id,
        existingIds: existingPlotNodeIds,
        localPayload: payload,
        baselinePayloadById: existingPlotNodePayloads,
      })
    ) {
      skippedCount += 1;
      continue;
    }
    const ref = doc(db, 'workspaces', workspaceId, 'plotNodes', node.id);
    const docPath = `workspaces/${workspaceId}/plotNodes/${node.id}`;
    const approxBytes = approximateJsonBytes(payload);
    if (existingPlotNodeIds.has(node.id)) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        PLOT_NODE_OPTIONAL_KEYS,
        existingPlotNodePayloads.get(node.id)
      );
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.UPDATE,
        apply: (b) => b.update(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
        applySingle: () => updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() }),
      });
    } else {
      ops.push({
        approxBytes,
        kind: 'write',
        path: docPath,
        opType: OperationType.CREATE,
        apply: (b) =>
          b.set(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
        applySingle: () =>
          setDoc(ref, { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
      });
    }
  }
  for (const existingId of existingPlotNodeIds) {
    if (!pushedPlotNodeIds.has(existingId)) {
      const ref = doc(db, 'workspaces', workspaceId, 'plotNodes', existingId);
      const docPath = `workspaces/${workspaceId}/plotNodes/${existingId}`;
      ops.push({
        approxBytes: 128,
        kind: 'delete',
        path: docPath,
        opType: OperationType.DELETE,
        apply: (b) => b.delete(ref),
        applySingle: () => deleteDoc(ref),
      });
    }
  }

  const writtenCount = ops.filter((o) => o.kind === 'write').length;
  const deletedCount = ops.filter((o) => o.kind === 'delete').length;

  // Commit in byte-bounded batches (<= 4 ops & <= 2 MiB per batch) so Firestore never hits 10 MiB limit
  const chunks = chunkItemsByByteAndCount(ops, (o) => o.approxBytes, 4, 2_000_000);
  let committed = 0;
  const failedOps: Array<{ op: SizedWriteOp; err: unknown; errJson: string }> = [];
  let hitQuota = false;
  options?.onProgress?.(0, ops.length);

  for (const chunk of chunks) {
    if (hitQuota) break;
    const batch = writeBatch(db);
    for (const op of chunk) {
      op.apply(batch);
    }
    try {
      await batch.commit();
      committed += chunk.length;
      options?.onProgress?.(committed, ops.length);
    } catch {
      // Retry each operation individually so valid writes succeed and any failing docs report exact paths
      for (const op of chunk) {
        try {
          await op.applySingle();
          committed += 1;
          options?.onProgress?.(committed, ops.length);
        } catch (opErr) {
          let errJson = '';
          try {
            handleFirestoreError(opErr, op.opType, op.path);
          } catch (formatted) {
            errJson = formatted instanceof Error ? formatted.message : String(formatted);
          }
          failedOps.push({ op, err: opErr, errJson });
          if (isQuotaExceededError(opErr)) {
            hitQuota = true;
            break;
          }
        }
      }
    }
  }

  const orderChanged =
    skinOrder.length !== existingSkinOrder.length ||
    skinOrder.some((id, idx) => id !== existingSkinOrder[idx]);

  // Publish root updatedAt & skinOrder whenever any subcollection or skinOrder changed
  let finalUpdatedAtMs = existingUpdatedAtMs;
  if (committed > 0 || (ops.length === 0 && (orderChanged || !existingCreatedAt))) {
    try {
      await updateDoc(wsRef, {
        name: 'Aurelle Atelier Studio',
        openEditForSignedIn: existingCreatedAt ? existingOpenEdit : openEditForSignedIn,
        requireApproval: existingCreatedAt ? existingRequireApproval : requireApproval,
        skinOrder,
        updatedAt: serverTimestamp(),
      });
      const finalSnap = await getDocFresh(wsRef);
      const ts = finalSnap.data()?.updatedAt;
      if (typeof ts?.toMillis === 'function') {
        finalUpdatedAtMs = ts.toMillis();
      }
    } catch (error) {
      if (failedOps.length === 0) {
        handleFirestoreError(error, OperationType.UPDATE, wsPath);
      }
    }
  }

  if (failedOps.length > 0) {
    const first = failedOps[0];
    let parsed: Record<string, unknown> = {
      error: first.err instanceof Error ? first.err.message : String(first.err),
      operationType: first.op.opType,
      path: first.op.path,
    };
    try {
      const candidate = JSON.parse(first.errJson) as Record<string, unknown>;
      if (candidate && typeof candidate === 'object') {
        parsed = candidate;
      }
    } catch {
      // keep fallback object
    }
    let diagnostic = '';
    if (isPermissionDeniedError(first.err)) {
      try {
        const parts: string[] = [];
        if (first.op.path.includes('/characters/')) {
          const allowedCharKeys = new Set([
            'id', 'workspaceId', 'name', 'title', 'rarity', 'element', 'elementKey', 'role', 'combatRoleKey',
            'characterKind', 'elementForms', 'duoPartners', 'faction', 'nation', 'species', 'versionAdded',
            'cv', 'birthday', 'avatarUrl', 'e6ImageUrl', 'bio', 'bonds', 'recommendedTeams',
            'recommendedWeaponIds', 'kit', 'updatedByUid', 'createdAt', 'updatedAt',
          ]);
          const snap = await getDocFresh(doc(db, first.op.path));
          if (!snap.exists()) {
            parts.push('doc không tồn tại trên cloud');
          } else {
            const d = snap.data() as Record<string, unknown>;
            const extraKeys = Object.keys(d).filter((k) => !allowedCharKeys.has(k));
            if (extraKeys.length > 0) parts.push(`field lạ: ${extraKeys.join(',')}`);
            const expectedId = first.op.path.split('/').pop() || '';
            if (d.id !== expectedId) parts.push(`id lệch: ${String(d.id)}`);
            if (d.workspaceId !== workspaceId) parts.push(`ws lệch: ${String(d.workspaceId)}`);
            const created = d.createdAt as { toMillis?: () => number } | undefined;
            if (!created || typeof created.toMillis !== 'function') parts.push('createdAt thiếu/lỗi');
            if ('kit' in d && d.kit && typeof d.kit === 'object') {
              parts.push(`cloud kit keys: ${Object.keys(d.kit as object).join(',')}`);
            }
          }
          const localChar = compressedChars.find((c) => `workspaces/${workspaceId}/characters/${toSafeDocId('char', c.name)}` === first.op.path);
          if (localChar) {
            const sentPayload = buildCharacterCloudPayload(localChar, toSafeDocId('char', localChar.name), workspaceId, user.uid);
            parts.push(`bytes=${approximateJsonBytes(sentPayload)}`);
            if (sentPayload.kit && typeof sentPayload.kit === 'object') {
              parts.push(`sent kit=${Object.keys(sentPayload.kit as object).join(',')}`);
            }
            if (sentPayload.recommendedTeams) {
              parts.push(`teams=${(sentPayload.recommendedTeams as unknown[]).length}`);
            }
            if (sentPayload.recommendedWeaponIds) {
              parts.push(`weapons=${(sentPayload.recommendedWeaponIds as unknown[]).length}`);
            }
          }
        }
        diagnostic = parts.join(' | ');
      } catch {
        // ignore diagnostic read error
      }
    }
    throw new Error(
      JSON.stringify({
        ...parsed,
        ...(diagnostic ? { diagnostic } : {}),
        failedCount: failedOps.length,
        failedPaths: failedOps.map((f) => `${f.op.opType} ${f.op.path}`).slice(0, 8),
      })
    );
  }

  return {
    id: workspaceId,
    name: 'Aurelle Atelier Studio',
    ownerUid: existingOwnerUid,
    openEditForSignedIn: existingCreatedAt ? existingOpenEdit : openEditForSignedIn,
    requireApproval: existingCreatedAt ? existingRequireApproval : requireApproval,
    skinOrder,
    ...(finalUpdatedAtMs ? { updatedAtMs: finalUpdatedAtMs } : {}),
    syncStats: {
      written: writtenCount,
      deleted: deletedCount,
      skipped: skippedCount,
    },
  };
}

export async function upsertCloudSkin(
  workspaceId: string,
  user: User,
  skin: Skin,
  options?: { skipTouch?: boolean }
): Promise<Skin> {
  const path = `workspaces/${workspaceId}/skins/${skin.id}`;
  const prepared = await prepareSkinForCloud(skin);
  const payload = buildSkinCloudPayload(prepared, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'skins', skin.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        SKIN_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return prepared;
}

export async function deleteCloudSkin(
  workspaceId: string,
  skinId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/skins/${skinId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'skins', skinId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCloudSkinOrder(
  workspaceId: string,
  skinIds: string[]
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      skinOrder: skinIds.slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertCloudCharacter(
  workspaceId: string,
  user: User,
  profile: CharacterProfile,
  previousName?: string,
  options?: { skipTouch?: boolean }
): Promise<CharacterProfile> {
  const charId = toSafeDocId('char', profile.name);
  const path = `workspaces/${workspaceId}/characters/${charId}`;
  const compressed = await prepareCharacterForCloud(profile);
  const payload = buildCharacterCloudPayload(compressed, charId, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'characters', charId);

  try {
    if (previousName && previousName.trim().toLowerCase() !== profile.name.trim().toLowerCase()) {
      const oldId = toSafeDocId('char', previousName.trim());
      if (oldId !== charId) {
        await deleteDoc(doc(db, 'workspaces', workspaceId, 'characters', oldId));
      }
    }
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        CHAR_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return compressed;
}

export async function deleteCloudCharacter(
  workspaceId: string,
  name: string
): Promise<void> {
  const charId = toSafeDocId('char', name);
  const path = `workspaces/${workspaceId}/characters/${charId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'characters', charId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudWeapon(
  workspaceId: string,
  user: User,
  weapon: WeaponProfile,
  options?: { skipTouch?: boolean }
): Promise<WeaponProfile> {
  const path = `workspaces/${workspaceId}/weapons/${weapon.id}`;
  const prepared = await prepareWeaponForCloud(weapon);
  const payload = buildWeaponCloudPayload(prepared, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'weapons', weapon.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        WEAPON_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return prepared;
}

export async function deleteCloudWeapon(
  workspaceId: string,
  weaponId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/weapons/${weaponId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'weapons', weaponId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudCombo(
  workspaceId: string,
  user: User,
  combo: SkinCombo,
  options?: { skipTouch?: boolean }
): Promise<void> {
  const path = `workspaces/${workspaceId}/combos/${combo.id}`;
  const payload = buildComboCloudPayload(combo, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'combos', combo.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        COMBO_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudCombo(
  workspaceId: string,
  comboId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/combos/${comboId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'combos', comboId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudBanner(
  workspaceId: string,
  user: User,
  banner: GachaBanner,
  options?: { skipTouch?: boolean }
): Promise<GachaBanner> {
  const path = `workspaces/${workspaceId}/banners/${banner.id}`;
  const compressed: GachaBanner = {
    ...banner,
    heroImageUrl: await compressDataUrlToBudget(banner.heroImageUrl, 450_000, 1600),
  };
  const payload = buildBannerCloudPayload(compressed, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'banners', banner.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      await updateDoc(ref, { ...updateFields, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return compressed;
}

export async function deleteCloudBanner(
  workspaceId: string,
  bannerId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'banners', bannerId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudNewsSlide(
  workspaceId: string,
  user: User,
  slide: NewsSlide,
  options?: { skipTouch?: boolean }
): Promise<NewsSlide> {
  const path = `workspaces/${workspaceId}/news/${slide.id}`;
  const compressed: NewsSlide = {
    ...slide,
    imageUrl: await compressDataUrlToBudget(slide.imageUrl, 320_000, 1280),
  };
  const payload = buildNewsCloudPayload(compressed, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'news', slide.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        NEWS_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return compressed;
}

export async function deleteCloudNewsSlide(
  workspaceId: string,
  slideId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/news/${slideId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'news', slideId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudPlotArc(
  workspaceId: string,
  user: User,
  arc: PlotArc,
  options?: { skipTouch?: boolean }
): Promise<PlotArc> {
  const path = `workspaces/${workspaceId}/plotArcs/${arc.id}`;
  const payload = buildPlotArcCloudPayload(arc, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'plotArcs', arc.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        PLOT_ARC_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return arc;
}

export async function deleteCloudPlotArc(
  workspaceId: string,
  arcId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/plotArcs/${arcId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'plotArcs', arcId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudPlotNode(
  workspaceId: string,
  user: User,
  node: PlotChapterNode,
  options?: { skipTouch?: boolean }
): Promise<PlotChapterNode> {
  const path = `workspaces/${workspaceId}/plotNodes/${node.id}`;
  const compressed: PlotChapterNode = node.imageUrl
    ? {
        ...node,
        imageUrl: await compressDataUrlToBudget(node.imageUrl, 320_000, 1280),
      }
    : node;
  const payload = buildPlotNodeCloudPayload(compressed, workspaceId, user.uid);
  const ref = doc(db, 'workspaces', workspaceId, 'plotNodes', node.id);
  try {
    const snap = await getDocFresh(ref);
    if (snap.exists()) {
      const { id: _id, workspaceId: _ws, ...updateFields } = payload;
      const cleanUpdate = withDeletedOptionalFields(
        updateFields,
        PLOT_NODE_OPTIONAL_KEYS,
        snap.data() as Record<string, unknown>
      );
      await updateDoc(ref, { ...cleanUpdate, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (!options?.skipTouch) {
      await touchWorkspaceUpdatedAt(workspaceId);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return compressed;
}

export async function deleteCloudPlotNode(
  workspaceId: string,
  nodeId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/plotNodes/${nodeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'plotNodes', nodeId));
    await touchWorkspaceUpdatedAt(workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateWorkspaceAccessMode(
  workspaceId: string,
  openEditForSignedIn: boolean
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      openEditForSignedIn,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWorkspaceRequireApproval(
  workspaceId: string,
  requireApproval: boolean
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      requireApproval,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function mapSubmissionDoc(
  workspaceId: string,
  d: { id: string; data: () => Record<string, unknown> }
): WorkspaceSubmission {
  const raw = d.data();
  const createdAtTs = raw.createdAt as { toMillis?: () => number } | undefined;
  const updatedAtTs = raw.updatedAt as { toMillis?: () => number } | undefined;
  const createdAtMs =
    typeof createdAtTs?.toMillis === 'function' ? createdAtTs.toMillis() : 0;
  const updatedAtMs =
    typeof updatedAtTs?.toMillis === 'function' ? updatedAtTs.toMillis() : createdAtMs;
  const sub: WorkspaceSubmission = {
    id: String(raw.id || d.id),
    workspaceId: String(raw.workspaceId || workspaceId),
    entityType: (raw.entityType || 'skin') as SubmissionEntityType,
    action: 'upsert',
    targetId: String(raw.targetId || ''),
    title: String(raw.title || 'Đề xuất'),
    summary: String(raw.summary || ''),
    payload:
      raw.payload && typeof raw.payload === 'object'
        ? (raw.payload as Record<string, unknown>)
        : {},
    status:
      raw.status === 'approved' || raw.status === 'rejected' ? raw.status : 'pending',
    authorUid: String(raw.authorUid || ''),
    authorName: String(raw.authorName || 'Cộng tác viên'),
    createdAtMs,
    updatedAtMs,
  };
  if (typeof raw.previousName === 'string' && raw.previousName) {
    sub.previousName = raw.previousName;
  }
  if (typeof raw.reviewNote === 'string' && raw.reviewNote) {
    sub.reviewNote = raw.reviewNote;
  }
  if (typeof raw.reviewedByUid === 'string' && raw.reviewedByUid) {
    sub.reviewedByUid = raw.reviewedByUid;
  }
  return sub;
}

export async function fetchWorkspaceSubmissionsOnce(
  workspaceId: string,
  isOwnerOrAdmin: boolean,
  authorUid: string
): Promise<WorkspaceSubmission[]> {
  const subPath = `workspaces/${workspaceId}/submissions`;
  const q = isOwnerOrAdmin
    ? query(collection(db, subPath), where('workspaceId', '==', workspaceId), limit(500))
    : query(
        collection(db, subPath),
        where('workspaceId', '==', workspaceId),
        where('authorUid', '==', authorUid),
        limit(250)
      );
  try {
    const snap = await getDocsFresh(q);
    const items = snap.docs.map((d) =>
      mapSubmissionDoc(workspaceId, { id: d.id, data: () => d.data() })
    );
    return mergeSubmissionsLists(items, []);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, subPath);
  }
}

export function subscribeWorkspaceSubmissions(
  workspaceId: string,
  isOwnerOrAdmin: boolean,
  authorUid: string,
  onUpdate: (submissions: WorkspaceSubmission[]) => void,
  onAccessError?: (message: string) => void
): () => void {
  const subPath = `workspaces/${workspaceId}/submissions`;
  const pendingQuery = isOwnerOrAdmin
    ? query(
        collection(db, subPath),
        where('workspaceId', '==', workspaceId),
        where('status', '==', 'pending'),
        limit(300)
      )
    : query(
        collection(db, subPath),
        where('workspaceId', '==', workspaceId),
        where('authorUid', '==', authorUid),
        where('status', '==', 'pending'),
        limit(200)
      );

  const historyQuery = isOwnerOrAdmin
    ? query(collection(db, subPath), where('workspaceId', '==', workspaceId), limit(100))
    : query(
        collection(db, subPath),
        where('workspaceId', '==', workspaceId),
        where('authorUid', '==', authorUid),
        limit(80)
      );

  const fallbackQuery = isOwnerOrAdmin
    ? query(collection(db, subPath), where('workspaceId', '==', workspaceId), limit(500))
    : query(
        collection(db, subPath),
        where('workspaceId', '==', workspaceId),
        where('authorUid', '==', authorUid),
        limit(250)
      );

  let active = true;
  let pendingItems: WorkspaceSubmission[] = [];
  let historyItems: WorkspaceSubmission[] = [];
  let fallbackItems: WorkspaceSubmission[] = [];
  let fallbackAttached = false;
  let unsubFallback: (() => void) | null = null;
  let pendingErrored = false;
  let historyErrored = false;
  let fallbackErrored = false;

  const emitMerged = () => {
    if (!active) return;
    const base = mergeSubmissionsLists(pendingItems, historyItems);
    const combined = mergeSubmissionsLists(fallbackItems, base);
    onUpdate(combined);
  };

  const reportError = (err: unknown) => {
    if (!active) return;
    try {
      handleFirestoreError(err, OperationType.LIST, subPath);
    } catch (wrapped) {
      onAccessError?.(
        wrapped instanceof Error ? wrapped.message : 'Không tải được hàng chờ QTV.'
      );
    }
  };

  // Never swallow pendingQuery failures (e.g. missing composite index failed-precondition):
  // immediately promote a wide single-field fallback listener so 88+ friend submissions never vanish silently.
  const ensureFallbackListener = () => {
    if (!active || fallbackAttached) return;
    fallbackAttached = true;
    unsubFallback = onSnapshot(
      fallbackQuery,
      (snap) => {
        fallbackErrored = false;
        fallbackItems = snap.docs.map((d) =>
          mapSubmissionDoc(workspaceId, { id: d.id, data: () => d.data() })
        );
        emitMerged();
      },
      (err) => {
        fallbackErrored = true;
        reportError(err);
      }
    );
  };

  const unsubPending = onSnapshot(
    pendingQuery,
    (snap) => {
      pendingErrored = false;
      pendingItems = snap.docs.map((d) =>
        mapSubmissionDoc(workspaceId, { id: d.id, data: () => d.data() })
      );
      emitMerged();
    },
    (err) => {
      pendingErrored = true;
      ensureFallbackListener();
      if (historyErrored && fallbackErrored) {
        reportError(err);
      } else if (!fallbackAttached) {
        reportError(err);
      }
    }
  );

  const unsubHistory = onSnapshot(
    historyQuery,
    (snap) => {
      historyErrored = false;
      historyItems = snap.docs.map((d) =>
        mapSubmissionDoc(workspaceId, { id: d.id, data: () => d.data() })
      );
      emitMerged();
    },
    (err) => {
      historyErrored = true;
      if (pendingErrored && (!fallbackAttached || fallbackErrored)) {
        reportError(err);
      }
    }
  );

  return () => {
    active = false;
    unsubPending();
    unsubHistory();
    unsubFallback?.();
  };
}

export async function submitWorkspaceChange(
  workspaceId: string,
  user: User,
  input:
    | { entityType: 'skin'; entity: Skin; summary?: string }
    | { entityType: 'character'; entity: CharacterProfile; previousName?: string; summary?: string }
    | { entityType: 'weapon'; entity: WeaponProfile; summary?: string }
    | { entityType: 'combo'; entity: SkinCombo; summary?: string }
    | { entityType: 'banner'; entity: GachaBanner; summary?: string }
    | { entityType: 'news'; entity: NewsSlide; summary?: string }
): Promise<WorkspaceSubmission> {
  const authorName = clampStr(
    (user.displayName || '').trim() ||
      (user.email ? user.email.split('@')[0] : 'Cộng tác viên'),
    80,
    'Cộng tác viên'
  );

  let targetId = '';
  let title = '';
  let summary = input.summary || '';
  let payload: Record<string, unknown> = {};
  let previousName: string | undefined;

  if (input.entityType === 'skin') {
    const sk = await prepareSkinForCloud(input.entity);
    targetId = clampStr(sk.id, 128);
    title = clampStr(`Skin: ${sk.name} (${sk.character})`, 160);
    summary = clampStr(
      summary || `${sk.tier}★ · ${sk.theme || 'Trang phục'} · ${sk.versionAdded || ''}`.trim(),
      300
    );
    payload = buildSkinCloudPayload(sk, workspaceId, user.uid);
  } else if (input.entityType === 'character') {
    const compressed = await prepareCharacterForCloud(input.entity);
    const charId = toSafeDocId('char', compressed.name);
    targetId = charId;
    const formCount = sanitizeCharacterElementForms(compressed.elementForms).length;
    title = clampStr(
      formCount > 0 ? `Main / Đa hệ: ${compressed.name} (${formCount} Form)` : `Nhân vật: ${compressed.name}`,
      160
    );
    const bondCount = compressed.bonds?.length || 0;
    const teamCount = compressed.recommendedTeams?.length || 0;
    const hasE6 =
      Boolean(compressed.e6ImageUrl) ||
      Boolean(compressed.elementForms?.some((f) => Boolean(f.e6ImageUrl)));
    summary = clampStr(
      summary ||
        `${formCount > 0 ? `${formCount} Form Hệ` : compressed.element}${compressed.versionAdded ? ` · v${compressed.versionAdded}` : ''}${hasE6 ? ' · E6' : ''}${bondCount > 0 ? ` · ${bondCount} Bond` : ''}${teamCount > 0 ? ` · ${teamCount} Đội hình` : ''}`,
      300
    );
    payload = buildCharacterCloudPayload(compressed, charId, workspaceId, user.uid);
    if (input.previousName && input.previousName.trim()) {
      previousName = clampStr(input.previousName.trim(), 80);
    }
  } else if (input.entityType === 'weapon') {
    const wp = await prepareWeaponForCloud(input.entity);
    targetId = clampStr(wp.id, 128);
    title = clampStr(`Odoramenta: ${wp.name} (${wp.weaponType})`, 160);
    summary = clampStr(
      summary ||
        `${wp.rarity}★ · ${wp.weaponType}${wp.signatureCharacter ? ` · Trấn ${wp.signatureCharacter}` : ''}`,
      300
    );
    payload = buildWeaponCloudPayload(wp, workspaceId, user.uid);
  } else if (input.entityType === 'combo') {
    targetId = clampStr(input.entity.id, 128);
    title = clampStr(`Combo: ${input.entity.title}`, 160);
    summary = clampStr(summary || `Giá ưu đãi ${input.entity.comboPrice}`, 300);
    payload = buildComboCloudPayload(input.entity, workspaceId, user.uid);
  } else if (input.entityType === 'banner') {
    const compressed: GachaBanner = {
      ...input.entity,
      heroImageUrl: await compressDataUrlToBudget(input.entity.heroImageUrl, 600_000, 1600),
    };
    targetId = clampStr(compressed.id, 128);
    title = clampStr(`Banner: ${compressed.title}`, 160);
    summary = clampStr(
      summary || `${compressed.featuredSkinIds.length} skin · ${compressed.period}`,
      300
    );
    payload = buildBannerCloudPayload(compressed, workspaceId, user.uid);
  } else {
    const compressed: NewsSlide = {
      ...input.entity,
      imageUrl: await compressDataUrlToBudget(input.entity.imageUrl, 400_000, 1280),
    };
    targetId = clampStr(compressed.id, 128);
    title = clampStr(`Tin tức: ${compressed.title}`, 160);
    summary = clampStr(summary || compressed.kicker, 300);
    payload = buildNewsCloudPayload(compressed, workspaceId, user.uid);
  }

  targetId = /^[a-zA-Z0-9_-]{1,128}$/.test(targetId)
    ? targetId
    : toSafeDocId(input.entityType, targetId);
  if ('id' in payload) {
    payload = { ...payload, id: targetId };
  }

  const estimatedDocBytes = approximateJsonBytes({
    title,
    summary,
    payload,
    previousName: previousName || null,
    authorName,
  });
  if (estimatedDocBytes > 920_000) {
    throw new Error(
      'Dữ liệu và ảnh quá nặng (> 900 KB) để gửi lên Đám Mây. Hãy dùng ảnh nhẹ hơn rồi thử lại.'
    );
  }

  let subId = buildSubmissionId(input.entityType, targetId, user.uid);
  const subPath = `workspaces/${workspaceId}/submissions/${subId}`;
  const existingRef = doc(db, 'workspaces', workspaceId, 'submissions', subId);

  try {
    const existingSnap = await getDocFresh(existingRef);
    if (existingSnap.exists()) {
      const existingStatus = existingSnap.data().status;
      if (existingStatus === 'pending') {
        await updateDoc(existingRef, {
          title,
          summary,
          payload,
          ...(previousName ? { previousName } : { previousName: deleteField() }),
          authorName,
          updatedAt: serverTimestamp(),
        });
        return {
          id: subId,
          workspaceId,
          entityType: input.entityType,
          action: 'upsert',
          targetId,
          title,
          summary,
          payload,
          ...(previousName ? { previousName } : {}),
          status: 'pending',
          authorUid: user.uid,
          authorName,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
      }
      // Existing submission already approved/rejected; create a fresh revision ID
      subId = toSafeDocId('sub', `${input.entityType}-${targetId}-${Date.now()}`);
    }

    const freshRef = doc(db, 'workspaces', workspaceId, 'submissions', subId);
    await setDoc(freshRef, {
      id: subId,
      workspaceId,
      entityType: input.entityType,
      action: 'upsert',
      targetId,
      title,
      summary,
      payload,
      ...(previousName ? { previousName } : {}),
      status: 'pending',
      authorUid: user.uid,
      authorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: subId,
      workspaceId,
      entityType: input.entityType,
      action: 'upsert',
      targetId,
      title,
      summary,
      payload,
      ...(previousName ? { previousName } : {}),
      status: 'pending',
      authorUid: user.uid,
      authorName,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, subPath);
  }
}

export async function approveWorkspaceSubmission(
  workspaceId: string,
  reviewerUser: User,
  submission: WorkspaceSubmission,
  currentSkins: Skin[],
  currentBanners: GachaBanner[],
  options?: { skipTouch?: boolean }
): Promise<{
  appliedSkin?: Skin;
  appliedChar?: CharacterProfile;
  appliedWeapon?: WeaponProfile;
  appliedCombo?: SkinCombo;
  appliedBanner?: GachaBanner;
  appliedNews?: NewsSlide;
}> {
  const raw = submission.payload;
  const result: {
    appliedSkin?: Skin;
    appliedChar?: CharacterProfile;
    appliedWeapon?: WeaponProfile;
    appliedCombo?: SkinCombo;
    appliedBanner?: GachaBanner;
    appliedNews?: NewsSlide;
  } = {};

  const touchOpts = options?.skipTouch ? { skipTouch: true } : undefined;

  if (submission.entityType === 'skin') {
    const sk = parseSkinFromPayload(raw, submission.targetId);
    await upsertCloudSkin(workspaceId, reviewerUser, sk, touchOpts);
    const alreadyExists = currentSkins.some((s) => s.id === sk.id);
    if (!alreadyExists) {
      const nextOrder = [sk.id, ...currentSkins.map((s) => s.id)];
      if (!options?.skipTouch) {
        await updateCloudSkinOrder(workspaceId, nextOrder);
      }
    }
    const nextBanners = syncSkinWithBanners(currentBanners, sk);
    const changedBanners = findChangedBanners(currentBanners, nextBanners);
    for (const b of changedBanners) {
      await upsertCloudBanner(workspaceId, reviewerUser, b, touchOpts);
    }
    result.appliedSkin = sk;
  } else if (submission.entityType === 'character') {
    const profile = parseCharacterFromPayload(raw);
    await upsertCloudCharacter(
      workspaceId,
      reviewerUser,
      profile,
      submission.previousName,
      touchOpts
    );
    result.appliedChar = profile;
  } else if (submission.entityType === 'weapon') {
    const weapon = parseWeaponFromPayload(raw, submission.targetId);
    await upsertCloudWeapon(workspaceId, reviewerUser, weapon, touchOpts);
    result.appliedWeapon = weapon;
  } else if (submission.entityType === 'combo') {
    const combo = parseComboFromPayload(raw, submission.targetId);
    await upsertCloudCombo(workspaceId, reviewerUser, combo, touchOpts);
    result.appliedCombo = combo;
  } else if (submission.entityType === 'banner') {
    const banner = parseBannerFromPayload(raw, submission.targetId);
    await upsertCloudBanner(workspaceId, reviewerUser, banner, touchOpts);
    result.appliedBanner = banner;
  } else {
    const slide = parseNewsFromPayload(raw, submission.targetId);
    await upsertCloudNewsSlide(workspaceId, reviewerUser, slide, touchOpts);
    result.appliedNews = slide;
  }

  const subPath = `workspaces/${workspaceId}/submissions/${submission.id}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'submissions', submission.id), {
      status: 'approved',
      reviewedByUid: reviewerUser.uid,
      reviewNote: 'Đã duyệt & hiển thị công khai',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, subPath);
  }

  return result;
}

export async function rejectWorkspaceSubmission(
  workspaceId: string,
  reviewerUser: User,
  submissionId: string,
  reviewNote = ''
): Promise<void> {
  const subPath = `workspaces/${workspaceId}/submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId, 'submissions', submissionId), {
      status: 'rejected',
      reviewedByUid: reviewerUser.uid,
      reviewNote: clampStr(reviewNote.trim() || 'QTV chưa duyệt đề xuất này.', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, subPath);
  }
}

export async function deleteWorkspaceSubmission(
  workspaceId: string,
  submissionId: string
): Promise<void> {
  const subPath = `workspaces/${workspaceId}/submissions/${submissionId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'submissions', submissionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, subPath);
  }
}

export async function listWorkspaceInvites(
  workspaceId: string
): Promise<CloudInviteEntry[]> {
  const path = `workspaces/${workspaceId}/invites`;
  try {
    const snap = await getDocsFresh(
      query(collection(db, path), where('workspaceId', '==', workspaceId), limit(100))
    );
    return snap.docs.map((d) => {
      const raw = d.data();
      return {
        email: String(raw.email || d.id),
        addedByUid: String(raw.addedByUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addWorkspaceInvite(
  workspaceId: string,
  user: User,
  emailInput: string
): Promise<string> {
  const email = normalizeInviteEmail(emailInput);
  if (!isValidInviteEmail(email)) {
    throw new Error('Địa chỉ Gmail không hợp lệ.');
  }
  const path = `workspaces/${workspaceId}/invites/${email}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'invites', email), {
      email,
      workspaceId,
      addedByUid: user.uid,
      createdAt: serverTimestamp(),
    });
    return email;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeWorkspaceInvite(
  workspaceId: string,
  email: string
): Promise<void> {
  const norm = normalizeInviteEmail(email);
  const path = `workspaces/${workspaceId}/invites/${norm}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'invites', norm));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserGachaStateCloud(
  userId: string
): Promise<GachaState | null> {
  const path = `users/${userId}/private/gachaState`;
  try {
    const snap = await getDocFresh(doc(db, 'users', userId, 'private', 'gachaState'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<GachaState>;
    return {
      ...(raw as GachaState),
      wallet: {
        stoneNormal: Math.max(0, Number(raw.wallet?.stoneNormal) || 0),
        stoneStar: Math.max(0, Number(raw.wallet?.stoneStar) || 0),
        ticketNormal: Math.max(0, Number(raw.wallet?.ticketNormal) || 0),
        ticketLimit: Math.max(0, Number(raw.wallet?.ticketLimit) || 0),
        gachaPoints: Math.max(0, Number(raw.wallet?.gachaPoints) || 0),
        stonePurple: Math.max(0, Number(raw.wallet?.stonePurple ?? 5) || 0),
        crystalGem: Math.max(0, Number(raw.wallet?.crystalGem ?? 0) || 0),
        crystalShards: Math.max(0, Number(raw.wallet?.crystalShards ?? 0) || 0),
      },
      pity4: Math.max(0, Number(raw.pity4) || 0),
      pity5: Math.max(0, Number(raw.pity5) || 0),
      crystalPity: Math.max(0, Math.floor(Number(raw.crystalPity) || 0)),
      crystalTotalRolls: Math.max(0, Math.floor(Number(raw.crystalTotalRolls) || 0)),
      crystalChestCount: Math.max(0, Math.floor(Number(raw.crystalChestCount) || 0)),
      crystalChestPicks:
        raw.crystalChestPicks && typeof raw.crystalChestPicks === 'object'
          ? raw.crystalChestPicks
          : {},
      crystalPoolSkinIds: Array.isArray(raw.crystalPoolSkinIds)
        ? raw.crystalPoolSkinIds
        : undefined,
      crystalMaterials:
        raw.crystalMaterials && typeof raw.crystalMaterials === 'object'
          ? raw.crystalMaterials
          : {},
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserGachaStateCloud(
  userId: string,
  state: GachaState
): Promise<void> {
  const path = `users/${userId}/private/gachaState`;
  const payload = buildUserGachaStateCloudPayload(state);
  try {
    await setDoc(doc(db, 'users', userId, 'private', 'gachaState'), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserBattlePassStateCloud(
  userId: string
): Promise<import('../types').BattlePassUserState | null> {
  const path = `users/${userId}/private/battlePassState`;
  try {
    const snap = await getDocFresh(doc(db, 'users', userId, 'private', 'battlePassState'));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    const { sanitizeBattlePassState } = await import('./battlePass');
    return sanitizeBattlePassState(raw);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserBattlePassStateCloud(
  userId: string,
  state: import('../types').BattlePassUserState
): Promise<void> {
  const path = `users/${userId}/private/battlePassState`;
  try {
    await setDoc(doc(db, 'users', userId, 'private', 'battlePassState'), {
      progressBySeason: state.progressBySeason,
      inventory: state.inventory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCloudBattlePasses(
  workspaceId: string,
  fallbackSkins: Skin[] = []
): Promise<import('../types').BattlePassSeason[]> {
  const path = `workspaces/${workspaceId}/battlePasses`;
  try {
    const q = query(
      collection(db, 'workspaces', workspaceId, 'battlePasses'),
      where('workspaceId', '==', workspaceId),
      limit(20)
    );
    const snap = await getDocsFromServer(q);
    if (snap.empty) return [];
    const { sanitizeBattlePassSeasons } = await import('./battlePass');
    const raw = snap.docs.map((d) => d.data());
    return sanitizeBattlePassSeasons(raw, fallbackSkins).sort(
      (a, b) => a.seasonNumber - b.seasonNumber
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCloudBattlePass(
  workspaceId: string,
  pass: import('../types').BattlePassSeason,
  user: User
): Promise<void> {
  const safeId = toSafeDocId('bp', pass.id);
  const path = `workspaces/${workspaceId}/battlePasses/${safeId}`;
  const docRef = doc(db, 'workspaces', workspaceId, 'battlePasses', safeId);
  try {
    const existingSnap = await getDoc(docRef);
    const effectPackPayload: Record<string, unknown> = {
      id: clampStr(pass.effectPack.id, 128, `bp-fx-${safeId}`),
      name: clampStr(pass.effectPack.name, 140, 'Hào Quang Tiếp Tế'),
      description: clampStr(pass.effectPack.description, 400, ''),
      auraStyle: pass.effectPack.auraStyle,
      accentHex: clampStr(pass.effectPack.accentHex, 32, '#F59E0B'),
    };
    if (pass.effectPack.previewImageUrl) {
      effectPackPayload.previewImageUrl = clampStr(pass.effectPack.previewImageUrl, MAX_IMAGE_CHARS);
    }
    const baseData: Record<string, unknown> = {
      id: safeId,
      workspaceId,
      title: clampStr(pass.title, 140, 'Hộp Tiếp Tế'),
      subtitle: clampStr(pass.subtitle || '', 360),
      versionRange: clampStr(pass.versionRange, 60, '1.0 – 1.1'),
      seasonNumber: Math.max(1, Math.floor(pass.seasonNumber || 1)),
      durationNote: clampStr(pass.durationNote || '', 120),
      unlockPriceNormalStones: Math.max(0, Math.floor(pass.unlockPriceNormalStones || 0)),
      expPerLevel: Math.max(1, Math.floor(pass.expPerLevel || 100)),
      featuredSkinId: clampStr(pass.featuredSkinId || '', 128),
      accentFrom: clampStr(pass.accentFrom || '#0B132B', 32),
      accentTo: clampStr(pass.accentTo || '#1E3A5F', 32),
      effectPack: effectPackPayload,
      odoramentaChestTitle: clampStr(pass.odoramentaChestTitle || 'Rương Odoramenta Tự Chọn', 120),
      levels: pass.levels.slice(0, 80),
      missions: pass.missions.slice(0, 30),
      isActive: Boolean(pass.isActive),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (pass.featuredHeroImageUrl) {
      baseData.featuredHeroImageUrl = clampStr(pass.featuredHeroImageUrl, MAX_IMAGE_CHARS);
    }
    if (Array.isArray(pass.odoramentaPoolWeaponIds)) {
      baseData.odoramentaPoolWeaponIds = pass.odoramentaPoolWeaponIds.slice(0, 200);
    }
    if (typeof pass.plusPriceNormalStones === 'number') {
      baseData.plusPriceNormalStones = Math.max(0, Math.floor(pass.plusPriceNormalStones));
    }
    if (typeof pass.plusBonusLevels === 'number') {
      baseData.plusBonusLevels = Math.max(0, Math.floor(pass.plusBonusLevels));
    }
    if (Array.isArray(pass.weaponChest4PoolIds)) {
      baseData.weaponChest4PoolIds = pass.weaponChest4PoolIds.slice(0, 20);
    }
    if (Array.isArray(pass.weaponChest5PoolIds)) {
      baseData.weaponChest5PoolIds = pass.weaponChest5PoolIds.slice(0, 20);
    }
    if (Array.isArray(pass.characterChestPoolNames)) {
      baseData.characterChestPoolNames = pass.characterChestPoolNames.slice(0, 200);
    }
    if (existingSnap.exists()) {
      await updateDoc(docRef, baseData);
    } else {
      await setDoc(docRef, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudBattlePass(
  workspaceId: string,
  passId: string
): Promise<void> {
  const safeId = toSafeDocId('bp', passId);
  const path = `workspaces/${workspaceId}/battlePasses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'battlePasses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

