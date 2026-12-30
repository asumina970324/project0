import {
  CharacterProfile,
  GachaBanner,
  NewsSlide,
  PlotArc,
  PlotChapterNode,
  Skin,
  SkinCombo,
  WeaponProfile,
} from '../types';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  isValidCharacterSpecialKind,
  isValidCombatRoleKey,
  sanitizeCharacterBonds,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from './elementMeta';
import { GachaState } from './gachaEngine';
import {
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from './characterKit';
import {
  normalizeWeaponRarity,
  sanitizeRecommendedTeams,
  sanitizeWeaponStats,
} from './weaponMeta';

export const DEFAULT_WORKSPACE_ID = 'main-studio';
export const MAX_IMAGE_CHARS = 850_000;

export function resolveWorkspaceIdFromSearch(search: string): string {
  try {
    const params = new URLSearchParams(search);
    const raw = (params.get('studio') || '').trim();
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(raw)) {
      return raw;
    }
  } catch {
    // ignore malformed query
  }
  return DEFAULT_WORKSPACE_ID;
}

export function isDevPreviewUrl(href: string): boolean {
  try {
    const parsed = new URL(href);
    return /^ais-dev-/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function buildShareableStudioUrl(
  currentHref: string,
  workspaceId: string
): string {
  const safeWorkspace = /^[a-zA-Z0-9_-]{1,128}$/.test(workspaceId.trim())
    ? workspaceId.trim()
    : DEFAULT_WORKSPACE_ID;
  try {
    const parsed = new URL(currentHref);
    if (/^ais-dev-/i.test(parsed.hostname)) {
      parsed.hostname = parsed.hostname.replace(/^ais-dev-/i, 'ais-pre-');
    }
    parsed.pathname = '/';
    parsed.search = `?studio=${encodeURIComponent(safeWorkspace)}`;
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return `/?studio=${encodeURIComponent(safeWorkspace)}`;
  }
}

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function toSafeDocId(prefix: string, raw: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'doc';
  const ascii = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  // Short deterministic hash so distinct accented names don't collide
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36);
  const slug = ascii ? `${cleanPrefix}-${ascii}-${suffix}` : `${cleanPrefix}-${suffix}`;
  return slug.slice(0, 128);
}

export function normalizeInviteEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidInviteEmail(email: string): boolean {
  const norm = normalizeInviteEmail(email);
  return norm.length >= 3 && norm.length <= 160 && /^[^/\s]+@[^/\s]+\.[^/\s]+$/.test(norm);
}

export function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

export function safeImageUrl(val: unknown, maxLen = MAX_IMAGE_CHARS): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.length <= maxLen) return trimmed;
  if (trimmed.startsWith('data:')) {
    // Never slice base64 data URLs mid-stream (produces broken images and still wastes bytes)
    return '';
  }
  return trimmed.slice(0, maxLen);
}

export function isPermissionDeniedError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions')
  );
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  return (
    msg.includes('quota') ||
    msg.includes('resource-exhausted') ||
    msg.includes('free daily') ||
    msg.includes(' 429')
  );
}

export function getFirestoreQuotaUpgradeUrl(): string {
  return `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
}

export interface ParsedFirestoreErrorInfo {
  error?: string;
  operationType?: string;
  path?: string | null;
  failedCount?: number;
  failedPaths?: string[];
  diagnostic?: string;
}

export function parseFirestoreErrorInfo(error: unknown): ParsedFirestoreErrorInfo | null {
  const raw = error instanceof Error ? error.message : String(error || '');
  const trimmed = raw.trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      typeof parsed.error !== 'string' &&
      typeof parsed.operationType !== 'string' &&
      typeof parsed.path !== 'string'
    ) {
      return null;
    }
    const failedPaths = Array.isArray(parsed.failedPaths)
      ? parsed.failedPaths.filter((p): p is string => typeof p === 'string' && p.length > 0)
      : undefined;
    const failedCount =
      typeof parsed.failedCount === 'number' && Number.isFinite(parsed.failedCount)
        ? parsed.failedCount
        : failedPaths?.length;
    return {
      ...(typeof parsed.error === 'string' ? { error: parsed.error } : {}),
      ...(typeof parsed.operationType === 'string' ? { operationType: parsed.operationType } : {}),
      ...(typeof parsed.path === 'string' || parsed.path === null ? { path: parsed.path } : {}),
      ...(typeof failedCount === 'number' ? { failedCount } : {}),
      ...(failedPaths && failedPaths.length > 0 ? { failedPaths } : {}),
      ...(typeof parsed.diagnostic === 'string' && parsed.diagnostic
        ? { diagnostic: parsed.diagnostic }
        : {}),
    };
  } catch {
    return null;
  }
}

export function formatCloudSyncErrorVi(
  error: unknown,
  options?: { isOwnerOrAdmin?: boolean }
): string {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  if (isPermissionDeniedError(error)) {
    const info = parseFirestoreErrorInfo(error);
    if (options?.isOwnerOrAdmin && info && (info.path || info.operationType)) {
      const target = info.path || 'unknown';
      const op = info.operationType || 'write';
      const extraCount =
        info.failedCount && info.failedCount > 1
          ? ` (và ${info.failedCount - 1} mục khác)`
          : '';
      const diagNote = info.diagnostic ? ` — [${info.diagnostic}]` : '';
      return `Từ chối ghi Firestore (${op} · ${target})${extraCount}${diagNote}. Kiểm tra dữ liệu mục này hoặc quy tắc bảo mật rồi thử lại.`;
    }
    return 'Tài khoản chưa đủ quyền ghi lên Studio Đám Mây này (hãy nhờ QTV kiểm tra danh sách mời hoặc quyền chỉnh sửa).';
  }
  if (isQuotaExceededError(error)) {
    return 'Đám Mây Firestore tạm hết hạn mức đọc/ghi miễn phí hôm nay (tự reset lúc 00:00 giờ Pacific / ~15:00 giờ VN). Bạn vẫn sửa bình thường trên máy và có thể Xuất/Nhập tệp (.json) gửi bạn bè ngay.';
  }
  if (
    msg.includes('exceeds the maximum allowed size') ||
    msg.includes('quá lớn') ||
    msg.includes('quá nặng')
  ) {
    return 'Ảnh hoặc dữ liệu quá nặng vượt giới hạn Đám Mây (~900 KB/mục). Hãy chọn ảnh nhẹ hơn rồi thử lại.';
  }
  if (msg.includes('unauthenticated')) {
    return 'Phiên đăng nhập Google đã hết hạn. Hãy đăng nhập lại ở nút Chia sẻ.';
  }
  if (
    msg.includes('failed-precondition') ||
    msg.includes('requires an index') ||
    msg.includes('missing index')
  ) {
    return 'Truy vấn Đám Mây cần chỉ mục phụ hoặc đang chuyển sang chế độ tải trực tiếp. Bấm "Làm mới hàng chờ" hoặc "Tải từ Đám Mây" để lấy đầy đủ đề xuất.';
  }
  if (
    msg.includes('unavailable') ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('deadline-exceeded')
  ) {
    return 'Mạng hoặc kết nối Đám Mây tạm thời bị gián đoạn. Bấm "Thử kết nối lại" để đồng bộ tiếp.';
  }
  return 'Không thể đồng bộ với Đám Mây lúc này. Bấm "Thử kết nối lại" trong mục Chia sẻ.';
}

export function buildSkinCloudPayload(
  skin: Skin,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const isGacha = skin.acquisitionType === 'gacha';
  const payload: Record<string, unknown> = {
    id: clampStr(skin.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    name: clampStr(skin.name.trim() || 'Trang phục', 120),
    character: clampStr(skin.character.trim() || 'Nhân vật', 80),
    theme: clampStr(skin.theme.trim() || 'Bộ sưu tập', 80),
    tier: skin.tier === 'crystal' ? 'crystal' : skin.tier === 4 ? 4 : 5,
    acquisitionType: skin.acquisitionType,
    priceAmount: Math.max(0, Number(skin.priceAmount) || 0),
    priceCurrency: skin.priceCurrency,
    imageUrl: safeImageUrl(skin.imageUrl, MAX_IMAGE_CHARS),
    tagline: clampStr(skin.tagline || '', 300),
    description: clampStr(skin.description || '', 2000),
    releaseDate: clampStr(skin.releaseDate || '2026-12-01', 40),
    updatedByUid: clampStr(uid, 128),
  };

  if (typeof skin.originalPrice === 'number' && skin.originalPrice >= 0) {
    payload.originalPrice = skin.originalPrice;
  }
  if (skin.discountEndLabel && skin.discountEndLabel.trim()) {
    payload.discountEndLabel = clampStr(skin.discountEndLabel.trim(), 80);
  }
  if (isGacha) {
    if (typeof skin.gachaPointCost === 'number' && skin.gachaPointCost >= 0) {
      payload.gachaPointCost = skin.gachaPointCost;
    } else if (skin.tier !== 'crystal' && skin.specialTag !== 'crystal') {
      payload.gachaPointCost = 999;
    }
    if (skin.bannerId && skin.bannerId.trim()) {
      payload.bannerId = clampStr(skin.bannerId.trim(), 128);
    }
  }
  const safeSplash = skin.splashUrl ? safeImageUrl(skin.splashUrl, MAX_IMAGE_CHARS) : '';
  if (safeSplash) {
    payload.splashUrl = safeSplash;
  }
  if (skin.effectSummary && skin.effectSummary.trim()) {
    payload.effectSummary = clampStr(skin.effectSummary.trim(), 240);
  }
  if (skin.versionAdded && skin.versionAdded.trim()) {
    payload.versionAdded = clampStr(skin.versionAdded.trim(), 40);
  }
  if (skin.specialTag === 'crystal' || skin.tier === 'crystal') {
    payload.specialTag = 'crystal';
    payload.crystalGemCost =
      typeof skin.crystalGemCost === 'number' && skin.crystalGemCost > 0
        ? Math.round(skin.crystalGemCost)
        : 1;
  } else if (skin.specialTag === 'battle_pass') {
    payload.specialTag = 'battle_pass';
    payload.tier = 5;
  }

  return payload;
}

export function buildCharacterCloudPayload(
  profile: CharacterProfile,
  docId: string,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: clampStr(docId, 128),
    workspaceId: clampStr(workspaceId, 128),
    name: clampStr(profile.name.trim() || 'Nhân vật', 80),
    title: clampStr(profile.title || '', 120),
    rarity: profile.rarity === 4 ? 4 : 5,
    element: clampStr(profile.element || 'Tinh Tú', 60),
    role: clampStr(profile.role || 'Thành Viên', 80),
    faction: clampStr(profile.faction || 'Aurelle Studio', 80),
    cv: clampStr(profile.cv || 'Đang cập nhật', 80),
    birthday: clampStr(profile.birthday || '—', 40),
    avatarUrl: safeImageUrl(profile.avatarUrl, MAX_IMAGE_CHARS),
    bio: clampStr(profile.bio || '', 1500),
    updatedByUid: clampStr(uid, 128),
  };
  if (
    profile.elementKey &&
    ['fire', 'lightning', 'earth', 'nature', 'ice', 'water', 'quantum'].includes(
      profile.elementKey
    )
  ) {
    payload.elementKey = profile.elementKey;
  }
  if (isValidCombatRoleKey(profile.combatRoleKey)) {
    payload.combatRoleKey = profile.combatRoleKey;
  }
  if (isValidCharacterSpecialKind(profile.characterKind) && profile.characterKind !== 'standard') {
    payload.characterKind = profile.characterKind;
  }
  const cleanForms = sanitizeCharacterElementForms(profile.elementForms, MAX_IMAGE_CHARS);
  if (cleanForms.length > 0) {
    payload.elementForms = cleanForms;
  }
  const cleanPartners = sanitizeCharacterDuoPartners(profile.duoPartners, MAX_IMAGE_CHARS);
  if (cleanPartners.length > 0) {
    payload.duoPartners = cleanPartners;
  }
  if (profile.nation && profile.nation.trim()) {
    payload.nation = clampStr(profile.nation.trim(), 80);
  }
  if (profile.species && profile.species.trim()) {
    payload.species = clampStr(profile.species.trim(), 80);
  }
  if (profile.versionAdded && profile.versionAdded.trim()) {
    payload.versionAdded = clampStr(profile.versionAdded.trim(), 40);
  }
  const safeE6 = profile.e6ImageUrl ? safeImageUrl(profile.e6ImageUrl, MAX_IMAGE_CHARS) : '';
  if (safeE6) {
    payload.e6ImageUrl = safeE6;
  }
  const cleanBonds = sanitizeCharacterBonds(profile.bonds);
  if (cleanBonds.length > 0) {
    payload.bonds = cleanBonds;
  }
  const cleanTeams = sanitizeRecommendedTeams(profile.recommendedTeams);
  if (cleanTeams.length > 0) {
    payload.recommendedTeams = cleanTeams;
  }
  const cleanRecWeapons = sanitizeRecommendedWeaponIds(profile.recommendedWeaponIds);
  if (cleanRecWeapons.length > 0) {
    payload.recommendedWeaponIds = cleanRecWeapons;
  }
  const cleanKit = sanitizeCharacterKit(profile.kit);
  if (cleanKit) {
    payload.kit = cleanKit;
  }
  return payload;
}

export type ImageBudgetCompressor = (
  url: string,
  maxChars: number,
  maxStartDim: number
) => Promise<string>;

export function estimateJsonByteLength(value: unknown): number {
  const json = JSON.stringify(value);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(json).length;
  }
  return json.length * 2;
}

async function runWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runWorker = async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(Math.max(1, concurrency), items.length) }, () => runWorker())
  );
  return results;
}

export async function compressCharacterToCloudBudget(
  profile: CharacterProfile,
  compressFn: ImageBudgetCompressor
): Promise<CharacterProfile> {
  const forms = sanitizeCharacterElementForms(profile.elementForms);
  const partners = sanitizeCharacterDuoPartners(profile.duoPartners);
  const isDataImg = (v?: string) => Boolean(v && v.startsWith('data:image/'));

  const passes = [
    { totalDataBudget: 560_000, e6Weight: 1.35, formDim: forms.length >= 3 ? 540 : 680, baseAvatarDim: 680, baseE6Dim: 1080 },
    { totalDataBudget: 380_000, e6Weight: 1.2, formDim: 440, baseAvatarDim: 520, baseE6Dim: 720 },
    { totalDataBudget: 240_000, e6Weight: 1.1, formDim: 320, baseAvatarDim: 380, baseE6Dim: 520 },
    { totalDataBudget: 135_000, e6Weight: 1.0, formDim: 220, baseAvatarDim: 260, baseE6Dim: 340 },
  ];

  let candidate: CharacterProfile = {
    ...profile,
    ...(forms.length > 0 ? { elementForms: forms } : {}),
    ...(partners.length > 0 ? { duoPartners: partners } : {}),
  };

  for (const pass of passes) {
    const totalWeight =
      (isDataImg(candidate.avatarUrl) ? 1 : 0) +
      (isDataImg(candidate.e6ImageUrl) ? pass.e6Weight : 0) +
      (candidate.elementForms || []).reduce(
        (acc, f) =>
          acc + (isDataImg(f.avatarUrl) ? 1 : 0) + (isDataImg(f.e6ImageUrl) ? pass.e6Weight : 0),
        0
      ) +
      (candidate.duoPartners || []).reduce((acc, p) => acc + (isDataImg(p.avatarUrl) ? 1 : 0), 0);

    const effectiveWeight = Math.max(1, totalWeight);
    const avatarSlotBudget = Math.max(12_000, Math.floor(pass.totalDataBudget / effectiveWeight));
    const e6SlotBudget = Math.max(
      14_000,
      Math.floor((pass.totalDataBudget * pass.e6Weight) / effectiveWeight)
    );

    const nextAvatarUrl = candidate.avatarUrl
      ? await compressFn(candidate.avatarUrl, avatarSlotBudget, pass.baseAvatarDim)
      : '';
    const nextE6Url = candidate.e6ImageUrl
      ? await compressFn(candidate.e6ImageUrl, e6SlotBudget, pass.baseE6Dim)
      : undefined;

    const nextForms = await runWithConcurrency(candidate.elementForms || [], 3, async (form) => {
      const fAvatar = form.avatarUrl
        ? await compressFn(form.avatarUrl, avatarSlotBudget, pass.formDim)
        : undefined;
      const fE6 = form.e6ImageUrl
        ? await compressFn(form.e6ImageUrl, e6SlotBudget, pass.formDim)
        : undefined;
      return {
        ...form,
        ...(fAvatar ? { avatarUrl: fAvatar } : { avatarUrl: undefined }),
        ...(fE6 ? { e6ImageUrl: fE6 } : { e6ImageUrl: undefined }),
      };
    });

    const nextPartners = await runWithConcurrency(
      candidate.duoPartners || [],
      2,
      async (partner) => {
        const pAvatar = partner.avatarUrl
          ? await compressFn(partner.avatarUrl, avatarSlotBudget, pass.formDim)
          : undefined;
        return {
          ...partner,
          ...(pAvatar ? { avatarUrl: pAvatar } : { avatarUrl: undefined }),
        };
      }
    );

    candidate = {
      ...candidate,
      avatarUrl: nextAvatarUrl,
      ...(nextE6Url ? { e6ImageUrl: nextE6Url } : { e6ImageUrl: undefined }),
      ...(nextForms.length > 0 ? { elementForms: nextForms } : {}),
      ...(nextPartners.length > 0 ? { duoPartners: nextPartners } : {}),
    };

    const payloadBytes = estimateJsonByteLength(
      buildCharacterCloudPayload(candidate, toSafeDocId('char', candidate.name || 'char'), 'ws', 'uid')
    );
    if (payloadBytes <= 760_000) {
      return candidate;
    }
  }

  const finalBytes = estimateJsonByteLength(
    buildCharacterCloudPayload(candidate, toSafeDocId('char', candidate.name || 'char'), 'ws', 'uid')
  );
  if (finalBytes > 880_000) {
    throw new Error(
      `Ảnh hoặc dữ liệu của "${profile.name}" quá lớn (> 860 KB). Hãy dùng ảnh nhẹ hơn rồi thử lại.`
    );
  }
  return candidate;
}

export function buildWeaponCloudPayload(
  weapon: WeaponProfile,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: clampStr(weapon.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    name: clampStr(weapon.name.trim() || 'Odoramenta', 120),
    rarity: normalizeWeaponRarity(weapon.rarity),
    weaponType: clampStr(weapon.weaponType.trim() || 'Odoramenta', 60),
    imageUrl: safeImageUrl(weapon.imageUrl, MAX_IMAGE_CHARS),
    stats: sanitizeWeaponStats(weapon.stats),
    passiveDescription: clampStr(weapon.passiveDescription || '', 2000),
    updatedByUid: clampStr(uid, 128),
  };

  if (isValidCombatRoleKey(weapon.combatRoleKey)) {
    payload.combatRoleKey = weapon.combatRoleKey;
  }
  if (
    weapon.elementKey &&
    ['fire', 'lightning', 'earth', 'nature', 'ice', 'water', 'quantum'].includes(
      weapon.elementKey
    )
  ) {
    payload.elementKey = weapon.elementKey;
  }
  if (weapon.signatureCharacter && weapon.signatureCharacter.trim()) {
    payload.signatureCharacter = clampStr(weapon.signatureCharacter.trim(), 80);
  }
  if (weapon.versionAdded && weapon.versionAdded.trim()) {
    payload.versionAdded = clampStr(weapon.versionAdded.trim(), 40);
  }
  if (weapon.passiveName && weapon.passiveName.trim()) {
    payload.passiveName = clampStr(weapon.passiveName.trim(), 120);
  }
  if (weapon.description && weapon.description.trim()) {
    payload.description = clampStr(weapon.description.trim(), 1200);
  }
  if (weapon.releaseDate && weapon.releaseDate.trim()) {
    payload.releaseDate = clampStr(weapon.releaseDate.trim(), 40);
  }

  return payload;
}

export function buildComboCloudPayload(
  combo: SkinCombo,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const s1 = clampStr(combo.skinIds[0] || '', 128);
  const s2 = clampStr(combo.skinIds[1] || s1, 128);
  const payload: Record<string, unknown> = {
    id: clampStr(combo.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    title: clampStr(combo.title.trim() || 'Combo 2 Skin', 140),
    description: clampStr(combo.description || '', 1000),
    skinIds: [s1, s2],
    priceCurrency: combo.priceCurrency === 'stone_star' ? 'stone_star' : 'stone_normal',
    comboPrice: Math.max(0, Number(combo.comboPrice) || 0),
    originalTotalPrice: Math.max(0, Number(combo.originalTotalPrice) || 0),
    updatedByUid: clampStr(uid, 128),
  };
  if (combo.badgeLabel && combo.badgeLabel.trim()) {
    payload.badgeLabel = clampStr(combo.badgeLabel.trim(), 60);
  }
  if (combo.discountEndLabel && combo.discountEndLabel.trim()) {
    payload.discountEndLabel = clampStr(combo.discountEndLabel.trim(), 80);
  }
  return payload;
}

export function buildBannerCloudPayload(
  banner: GachaBanner,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  return {
    id: clampStr(banner.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    title: clampStr(banner.title.trim() || 'Banner Skin Gacha', 140),
    subtitle: clampStr(banner.subtitle || '', 300),
    period: clampStr(banner.period || 'Giới hạn', 80),
    kind: banner.kind === 'normal' ? 'normal' : 'limit',
    featuredSkinIds: Array.isArray(banner.featuredSkinIds)
      ? banner.featuredSkinIds.slice(0, 100).map((id) => clampStr(id, 128))
      : [],
    heroImageUrl: safeImageUrl(banner.heroImageUrl, MAX_IMAGE_CHARS),
    accentFrom: clampStr(banner.accentFrom || '#111827', 32),
    accentTo: clampStr(banner.accentTo || '#B45309', 32),
    updatedByUid: clampStr(uid, 128),
  };
}

export function buildNewsCloudPayload(
  slide: NewsSlide,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: clampStr(slide.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    kicker: clampStr(slide.kicker || 'Tin Mới', 120),
    title: clampStr(slide.title.trim() || 'Thông báo mới', 160),
    subtitle: clampStr(slide.subtitle || '', 500),
    dateLabel: clampStr(slide.dateLabel || 'Mới Cập Nhật', 80),
    imageUrl: safeImageUrl(slide.imageUrl, MAX_IMAGE_CHARS),
    actionLabel: clampStr(slide.actionLabel || 'Xem Ngay', 60),
    targetTab:
      slide.targetTab === 'shop' ||
      slide.targetTab === 'skins' ||
      slide.targetTab === 'gacha' ||
      slide.targetTab === 'crystal' ||
      slide.targetTab === 'characters' ||
      slide.targetTab === 'weapons' ||
      slide.targetTab === 'atlas'
        ? slide.targetTab
        : 'recommended',
    updatedByUid: clampStr(uid, 128),
  };
  if (slide.targetBannerId && slide.targetBannerId.trim()) {
    payload.targetBannerId = clampStr(slide.targetBannerId.trim(), 128);
  }
  if (slide.targetSkinId && slide.targetSkinId.trim()) {
    payload.targetSkinId = clampStr(slide.targetSkinId.trim(), 128);
  }
  return payload;
}

export function buildPlotArcCloudPayload(
  arc: PlotArc,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: clampStr(arc.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    title: clampStr(arc.title.trim() || 'Hồi truyện mới', 120),
    order: Number.isFinite(Number(arc.order)) ? Number(arc.order) : 1,
    updatedAtMs: Math.max(0, Number(arc.updatedAt) || Date.now()),
    updatedByUid: clampStr(uid, 128),
  };
  if (arc.subtitle && arc.subtitle.trim()) {
    payload.subtitle = clampStr(arc.subtitle.trim(), 160);
  }
  if (arc.versionRange && arc.versionRange.trim()) {
    payload.versionRange = clampStr(arc.versionRange.trim(), 60);
  }
  if (arc.description && arc.description.trim()) {
    payload.description = clampStr(arc.description.trim(), 1000);
  }
  return payload;
}

export function buildPlotNodeCloudPayload(
  node: PlotChapterNode,
  workspaceId: string,
  uid: string
): Record<string, unknown> {
  const validKind =
    node.kind === 'side' ||
    node.kind === 'character' ||
    node.kind === 'event' ||
    node.kind === 'landmark'
      ? node.kind
      : 'main';
  const payload: Record<string, unknown> = {
    id: clampStr(node.id, 128),
    workspaceId: clampStr(workspaceId, 128),
    arcId: clampStr(node.arcId, 128),
    kind: validKind,
    title: clampStr(node.title.trim() || 'Chương mới', 140),
    summary: clampStr(node.summary || '', 6000),
    order: Number.isFinite(Number(node.order)) ? Number(node.order) : 1,
    updatedAtMs: Math.max(0, Number(node.updatedAt) || Date.now()),
    updatedByUid: clampStr(uid, 128),
  };
  if (node.parentId && node.parentId.trim()) {
    payload.parentId = clampStr(node.parentId.trim(), 128);
  }
  if (validKind !== 'main' && validKind !== 'landmark') {
    payload.branchSide = node.branchSide === 'above' ? 'above' : 'below';
  }
  if (node.versionLabel && node.versionLabel.trim()) {
    payload.versionLabel = clampStr(node.versionLabel.trim(), 40);
  }
  if (node.subtitle && node.subtitle.trim()) {
    payload.subtitle = clampStr(node.subtitle.trim(), 160);
  }
  if (Array.isArray(node.keyBeats) && node.keyBeats.length > 0) {
    payload.keyBeats = node.keyBeats
      .filter((b) => typeof b === 'string' && b.trim())
      .map((b) => clampStr(b.trim(), 300))
      .slice(0, 60);
  }
  if (Array.isArray(node.featuredCharacters) && node.featuredCharacters.length > 0) {
    payload.featuredCharacters = Array.from(
      new Set(
        node.featuredCharacters
          .filter((c) => typeof c === 'string' && c.trim())
          .map((c) => clampStr(c.trim(), 80))
      )
    ).slice(0, 16);
  }
  const safeImg = node.imageUrl ? safeImageUrl(node.imageUrl, MAX_IMAGE_CHARS) : '';
  if (safeImg) {
    payload.imageUrl = safeImg;
  }
  if (node.isHighlight) {
    payload.isHighlight = true;
  }
  return payload;
}

export function buildUserGachaStateCloudPayload(
  state: GachaState
): Record<string, unknown> {
  const boxCounts: Record<string, number> = {};
  if (state.boxPurchaseCounts && typeof state.boxPurchaseCounts === 'object') {
    for (const [k, v] of Object.entries(state.boxPurchaseCounts).slice(0, 50)) {
      if (typeof v === 'number' && v >= 0) {
        boxCounts[clampStr(k, 80)] = v;
      }
    }
  }
  const chestPicks: Record<string, number> = {};
  if (state.crystalChestPicks && typeof state.crystalChestPicks === 'object') {
    for (const [k, v] of Object.entries(state.crystalChestPicks).slice(0, 20)) {
      if (typeof v === 'number' && v >= 0) {
        chestPicks[clampStr(k, 80)] = Math.floor(v);
      }
    }
  }
  const crystalPoolSkinIds = Array.isArray(state.crystalPoolSkinIds)
    ? state.crystalPoolSkinIds.slice(0, 12).map((id) => clampStr(id, 128))
    : [];
  const crystalChestCharacters = Array.isArray(state.crystalChestCharacters)
    ? state.crystalChestCharacters
        .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
        .slice(0, 8)
        .map((n) => clampStr(n.trim(), 80))
    : [];
  const crystalMaterials: Record<string, number> = {};
  if (state.crystalMaterials && typeof state.crystalMaterials === 'object') {
    for (const [k, v] of Object.entries(state.crystalMaterials).slice(0, 20)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        crystalMaterials[clampStr(k, 60)] = Math.floor(v);
      }
    }
  }

  return {
    wallet: {
      stoneNormal: Math.max(0, Number(state.wallet.stoneNormal) || 0),
      stoneStar: Math.max(0, Number(state.wallet.stoneStar) || 0),
      ticketNormal: Math.max(0, Number(state.wallet.ticketNormal) || 0),
      ticketLimit: Math.max(0, Number(state.wallet.ticketLimit) || 0),
      gachaPoints: Math.max(0, Number(state.wallet.gachaPoints) || 0),
      stonePurple: Math.max(0, Number(state.wallet.stonePurple) || 0),
      crystalGem: Math.max(0, Number(state.wallet.crystalGem) || 0),
      crystalShards: Math.max(0, Number(state.wallet.crystalShards) || 0),
    },
    ownedSkinIds: Array.isArray(state.ownedSkinIds)
      ? state.ownedSkinIds.slice(0, 500).map((id) => clampStr(id, 128))
      : [],
    totalRolls: Math.max(0, Number(state.totalRolls) || 0),
    pity4: Math.max(0, Number(state.pity4) || 0),
    pity5: Math.max(0, Number(state.pity5) || 0),
    claimedMilestones: Array.isArray(state.claimedMilestones)
      ? state.claimedMilestones.slice(0, 50).map((n) => Math.max(0, Number(n) || 0))
      : [],
    boxPurchaseCounts: boxCounts,
    crystalPity: Math.max(0, Math.floor(Number(state.crystalPity) || 0)),
    crystalTotalRolls: Math.max(0, Math.floor(Number(state.crystalTotalRolls) || 0)),
    crystalChestCount: Math.max(0, Math.floor(Number(state.crystalChestCount) || 0)),
    crystalChestPicks: chestPicks,
    crystalPoolSkinIds,
    crystalChestCharacters,
    crystalMaterials,
  };
}

export function orderSkinsByWorkspaceOrder(
  skins: Skin[],
  skinOrder: string[]
): Skin[] {
  if (!Array.isArray(skinOrder) || skinOrder.length === 0) return skins;
  const rank = new Map<string, number>();
  skinOrder.forEach((id, idx) => rank.set(id, idx));
  return [...skins].sort((a, b) => {
    const ra = rank.get(a.id);
    const rb = rank.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });
}
