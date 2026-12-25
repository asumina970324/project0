import { Skin } from '../types';

export type SkinGroupMode = 'character' | 'theme' | 'version' | 'flat';

export const UNSPECIFIED_VERSION_LABEL = 'Chưa gán phiên bản';

export function normalizeVersionLabel(versionAdded?: string): string {
  const trimmed = typeof versionAdded === 'string' ? versionAdded.trim() : '';
  return trimmed || UNSPECIFIED_VERSION_LABEL;
}

export function parseVersionTuple(label: string): number[] {
  const matches = label.match(/\d+/g);
  if (!matches) return [];
  return matches.map((m) => Number(m));
}

export function compareVersionLabelsDesc(a: string, b: string): number {
  if (a === b) return 0;
  if (a === UNSPECIFIED_VERSION_LABEL) return 1;
  if (b === UNSPECIFIED_VERSION_LABEL) return -1;

  const ta = parseVersionTuple(a);
  const tb = parseVersionTuple(b);
  const len = Math.max(ta.length, tb.length);

  if (ta.length > 0 && tb.length > 0) {
    for (let i = 0; i < len; i += 1) {
      const na = ta[i] ?? 0;
      const nb = tb[i] ?? 0;
      if (nb !== na) return nb - na;
    }
  } else if (ta.length !== tb.length) {
    return tb.length - ta.length;
  }

  return b.localeCompare(a, 'vi');
}

export function collectSortedVersions(skins: Skin[]): string[] {
  const set = new Set<string>();
  for (const skin of skins) {
    set.add(normalizeVersionLabel(skin.versionAdded));
  }
  return Array.from(set).sort(compareVersionLabelsDesc);
}

export function normalizeVersionTag(raw?: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.replace(/^ver(?:sion)?\.?\s+/i, '').trim().slice(0, 40);
}

export function extractMajorVersionBucket(raw?: string): string {
  const clean = normalizeVersionTag(raw);
  if (!clean) return 'Chưa gán';
  const match = clean.match(/^(\d+)/);
  if (match && match[1]) {
    return `${match[1]}.x`;
  }
  return 'Khác';
}

export function compareVersionsAsc(a: string, b: string): number {
  if (a === b) return 0;
  const ta = parseVersionTuple(a);
  const tb = parseVersionTuple(b);
  if (ta.length > 0 && tb.length > 0) {
    const len = Math.max(ta.length, tb.length);
    for (let i = 0; i < len; i += 1) {
      const na = ta[i] ?? 0;
      const nb = tb[i] ?? 0;
      if (na !== nb) return na - nb;
    }
    return a.localeCompare(b, 'vi');
  }
  if (ta.length > 0) return -1;
  if (tb.length > 0) return 1;
  return a.localeCompare(b, 'vi');
}

export interface MajorVersionGroup {
  major: string;
  versions: string[];
  count: number;
}

export function collectMajorVersionGroups(
  items: { versionAdded?: string }[]
): MajorVersionGroup[] {
  const bucketMap = new Map<string, { versions: Set<string>; count: number }>();

  for (const item of items) {
    const clean = normalizeVersionTag(item.versionAdded);
    if (!clean) continue;
    const major = extractMajorVersionBucket(clean);
    const entry = bucketMap.get(major) || { versions: new Set<string>(), count: 0 };
    entry.versions.add(clean);
    entry.count += 1;
    bucketMap.set(major, entry);
  }

  return Array.from(bucketMap.entries())
    .sort(([a], [b]) => {
      if (a === 'Khác') return 1;
      if (b === 'Khác') return -1;
      return compareVersionsAsc(a, b);
    })
    .map(([major, data]) => ({
      major,
      versions: Array.from(data.versions).sort(compareVersionsAsc),
      count: data.count,
    }));
}

export function matchesVersionFilter(
  versionAdded: string | undefined,
  majorFilter = 'all',
  exactFilter = 'all'
): boolean {
  const clean = normalizeVersionTag(versionAdded);
  if (majorFilter !== 'all') {
    if (!clean) return false;
    if (extractMajorVersionBucket(clean) !== majorFilter) return false;
  }
  if (exactFilter !== 'all') {
    if (!clean) return false;
    if (clean.toLowerCase() !== normalizeVersionTag(exactFilter).toLowerCase()) {
      return false;
    }
  }
  return true;
}

export interface GroupedSkinSection {
  groupTitle: string;
  items: Skin[];
}

export function groupSkinsByMode(
  skins: Skin[],
  mode: SkinGroupMode
): GroupedSkinSection[] {
  if (mode === 'flat') {
    return [{ groupTitle: '', items: skins }];
  }

  const map = new Map<string, Skin[]>();
  for (const skin of skins) {
    const key =
      mode === 'character'
        ? skin.character
        : mode === 'version'
          ? normalizeVersionLabel(skin.versionAdded)
          : skin.theme;
    const list = map.get(key) || [];
    list.push(skin);
    map.set(key, list);
  }

  const entries = Array.from(map.entries()).map(([groupTitle, items]) => ({
    groupTitle,
    items,
  }));

  if (mode === 'version') {
    entries.sort((a, b) => compareVersionLabelsDesc(a.groupTitle, b.groupTitle));
  }

  return entries;
}
