import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Gift,
  Layers,
  Mic,
  Search,
  Shield,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { CRYSTAL_GEM_ICON, CURRENCY_META } from '../data/seedData';
import { BattlePassBadge } from './BattlePassBadge';
import {
  CharacterProfile,
  Skin,
  SkinAcquisitionType,
  SkinTier,
} from '../types';
import { resolveCharacterDisplay } from '../utils/elementMeta';
import { isFreeSkin } from '../utils/gachaEngine';
import { paginateItems } from '../utils/pagination';
import {
  collectMajorVersionGroups,
  groupSkinsByMode,
  matchesVersionFilter,
  normalizeVersionTag,
  SkinGroupMode,
  UNSPECIFIED_VERSION_LABEL,
} from '../utils/skinGrouping';
import { CrystalBadge } from './CrystalBadge';
import { CRYSTAL_PERMANENT_BANNER_ID } from './CrystalGachaPanel';
import { CutoutImage } from './CutoutImage';
import { PaginationBar } from './PaginationBar';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';

interface SkinCatalogProps {
  skins: Skin[];
  characterProfiles: CharacterProfile[];
  ownedSkinIds: string[];
  initialCharacterFilter?: string | null;
  onConsumeInitialCharacterFilter?: () => void;
  onSelectSkin: (skin: Skin) => void;
  onOpenGachaBanner: (bannerId: string) => void;
  onViewCharacter?: (charName: string) => void;
}

export const SkinCatalog: React.FC<SkinCatalogProps> = ({
  skins,
  characterProfiles,
  ownedSkinIds,
  initialCharacterFilter,
  onConsumeInitialCharacterFilter,
  onSelectSkin,
  onOpenGachaBanner,
  onViewCharacter,
}) => {
  const [groupMode, setGroupMode] = useState<SkinGroupMode>('character');
  const [characterFilter, setCharacterFilter] = useState<string>('all');
  const [themeFilter, setThemeFilter] = useState<string>('all');
  const [versionMajorFilter, setVersionMajorFilter] = useState<string>('all');
  const [versionExactFilter, setVersionExactFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<'all' | SkinTier>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | SkinAcquisitionType>('all');
  const [query, setQuery] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const catalogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCatalogPage(1);
  }, [
    groupMode,
    characterFilter,
    themeFilter,
    versionMajorFilter,
    versionExactFilter,
    tierFilter,
    typeFilter,
    query,
  ]);

  useEffect(() => {
    if (!initialCharacterFilter) return;
    setGroupMode('character');
    setCharacterFilter(initialCharacterFilter);
    setThemeFilter('all');
    setVersionMajorFilter('all');
    setVersionExactFilter('all');
    onConsumeInitialCharacterFilter?.();
  }, [initialCharacterFilter, onConsumeInitialCharacterFilter]);

  const profileMap = useMemo(() => {
    const map = new Map<string, CharacterProfile>();
    for (const p of characterProfiles) {
      map.set(p.name.toLowerCase(), p);
    }
    return map;
  }, [characterProfiles]);

  const getProfileForChar = (charName: string, fallbackItems: Skin[]): CharacterProfile => {
    const found = profileMap.get(charName.toLowerCase());
    if (found) return found;
    const firstSkin = fallbackItems[0] || skins.find((s) => s.character === charName);
    return {
      name: charName,
      title: 'Nhân Vật Bộ Sưu Tập',
      rarity: firstSkin?.tier === 4 ? 4 : 5,
      element: 'Tinh Tú',
      role: 'Thành Viên Atelier',
      faction: 'Aurelle Studio',
      cv: 'Đang cập nhật',
      birthday: '—',
      avatarUrl:
        firstSkin?.imageUrl ||
        '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
      bio: `Trang phục sưu tầm của ${charName} trong kho dữ liệu Aurelle Atelier.`,
    };
  };

  const characters = useMemo(
    () => Array.from(new Set(skins.map((s) => s.character))),
    [skins]
  );

  const themes = useMemo(
    () => Array.from(new Set(skins.map((s) => s.theme))),
    [skins]
  );

  const versionGroups = useMemo(() => collectMajorVersionGroups(skins), [skins]);
  const hasUnspecifiedVersionSkins = useMemo(
    () => skins.some((s) => !normalizeVersionTag(s.versionAdded)),
    [skins]
  );

  const activeMajorVersions = useMemo(() => {
    if (versionMajorFilter === 'all' || versionMajorFilter === '__unassigned__') {
      return [];
    }
    return versionGroups.find((g) => g.major === versionMajorFilter)?.versions || [];
  }, [versionGroups, versionMajorFilter]);

  useEffect(() => {
    if (versionMajorFilter === 'all') return;
    if (versionMajorFilter === '__unassigned__' && !hasUnspecifiedVersionSkins) {
      setVersionMajorFilter('all');
      setVersionExactFilter('all');
      return;
    }
    if (
      versionMajorFilter !== '__unassigned__' &&
      !versionGroups.some((g) => g.major === versionMajorFilter)
    ) {
      setVersionMajorFilter('all');
      setVersionExactFilter('all');
    }
  }, [versionGroups, versionMajorFilter, hasUnspecifiedVersionSkins]);

  const filteredSkins = useMemo(() => {
    return skins.filter((skin) => {
      if (characterFilter !== 'all' && skin.character !== characterFilter) return false;
      if (themeFilter !== 'all' && skin.theme !== themeFilter) return false;
      if (versionMajorFilter === '__unassigned__') {
        if (normalizeVersionTag(skin.versionAdded)) return false;
      } else if (
        !matchesVersionFilter(skin.versionAdded, versionMajorFilter, versionExactFilter)
      ) {
        return false;
      }
      if (tierFilter !== 'all' && skin.tier !== tierFilter) return false;
      if (typeFilter !== 'all') {
        if (typeFilter === 'free') {
          if (!isFreeSkin(skin)) return false;
        } else if (skin.acquisitionType !== typeFilter) {
          return false;
        }
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (
          !skin.name.toLowerCase().includes(q) &&
          !skin.character.toLowerCase().includes(q) &&
          !skin.theme.toLowerCase().includes(q) &&
          !(skin.versionAdded || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    skins,
    characterFilter,
    themeFilter,
    versionMajorFilter,
    versionExactFilter,
    tierFilter,
    typeFilter,
    query,
  ]);

  const groupedSections = useMemo(
    () => groupSkinsByMode(filteredSkins, groupMode),
    [filteredSkins, groupMode]
  );

  const isFlatMode = groupMode === 'flat';
  const pagedFlatSkins = useMemo(
    () => paginateItems(filteredSkins, catalogPage, 9),
    [filteredSkins, catalogPage]
  );
  const pagedGroups = useMemo(
    () => paginateItems(groupedSections, catalogPage, 4),
    [groupedSections, catalogPage]
  );
  const visibleSections = isFlatMode
    ? pagedFlatSkins.items.length > 0
      ? [{ groupTitle: '', items: pagedFlatSkins.items }]
      : []
    : pagedGroups.items;

  const handleCatalogPageChange = (nextPage: number) => {
    setCatalogPage(nextPage);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={catalogRef}
      aria-label="Kho trang phục"
      className="scroll-mt-24 space-y-6"
    >
      {/* Filter & Grouping Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Kho Trang Phục & Hồ Sơ Nhân Vật
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Phân chia danh sách theo Nhân vật, Chủ đề Skin hoặc Phiên bản ra mắt · Bậc 4★ & 5★
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Group Mode Toggle (Char / Theme / Version / Flat) */}
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
              role="group"
              aria-label="Chế độ phân chia danh sách"
            >
              <button
                type="button"
                onClick={() => {
                  setGroupMode('character');
                  setThemeFilter('all');
                  setVersionMajorFilter('all');
                  setVersionExactFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  groupMode === 'character'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Theo Nhân Vật
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupMode('theme');
                  setCharacterFilter('all');
                  setVersionMajorFilter('all');
                  setVersionExactFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  groupMode === 'theme'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Theo Chủ Đề
              </button>
              <button
                type="button"
                data-testid="group-mode-version"
                onClick={() => {
                  setGroupMode('version');
                  setCharacterFilter('all');
                  setThemeFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  groupMode === 'version'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Theo Phiên Bản
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupMode('flat');
                  setThemeFilter('all');
                  setVersionMajorFilter('all');
                  setVersionExactFilter('all');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  groupMode === 'flat'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lưới Chung
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <label htmlFor="skin-search" className="sr-only">
                Tìm kiếm trang phục, nhân vật, chủ đề hoặc phiên bản
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="skin-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm skin, char, Ver 2.4..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Sub-filters */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
          {groupMode === 'theme' ? (
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Lọc theo chủ đề"
            >
              <button
                type="button"
                onClick={() => setThemeFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  themeFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả chủ đề
              </button>
              {themes.map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => setThemeFilter(th)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    themeFilter === th
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>
          ) : groupMode === 'version' ? (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Lọc theo phiên bản ra mắt"
              data-testid="version-filter-bar"
            >
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setVersionMajorFilter('all');
                    setVersionExactFilter('all');
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    versionMajorFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả phiên bản
                </button>
                {versionGroups.map((group) => (
                  <button
                    key={group.major}
                    type="button"
                    data-testid={`skin-major-ver-${group.major}`}
                    onClick={() => {
                      setVersionMajorFilter(group.major);
                      setVersionExactFilter('all');
                    }}
                    className={`px-2.5 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      versionMajorFilter === group.major
                        ? 'bg-slate-900 text-amber-300 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {group.major}
                  </button>
                ))}
                {hasUnspecifiedVersionSkins && (
                  <button
                    type="button"
                    data-testid="skin-major-ver-unassigned"
                    onClick={() => {
                      setVersionMajorFilter('__unassigned__');
                      setVersionExactFilter('all');
                    }}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      versionMajorFilter === '__unassigned__'
                        ? 'bg-slate-900 text-amber-300 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {UNSPECIFIED_VERSION_LABEL}
                  </button>
                )}
              </div>

              {versionMajorFilter !== 'all' &&
                versionMajorFilter !== '__unassigned__' &&
                activeMajorVersions.length > 0 && (
                  <div
                    data-testid="skin-exact-version-bar"
                    className="flex flex-wrap items-center gap-1 p-1 bg-amber-50 border border-amber-200 rounded-lg"
                  >
                    <button
                      type="button"
                      onClick={() => setVersionExactFilter('all')}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
                        versionExactFilter === 'all'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      Tất cả {versionMajorFilter}
                    </button>
                    {activeMajorVersions.map((ver) => (
                      <button
                        key={ver}
                        type="button"
                        data-testid={`skin-exact-ver-${ver}`}
                        onClick={() => setVersionExactFilter(ver)}
                        className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded transition-colors whitespace-nowrap tabular-nums ${
                          versionExactFilter === ver
                            ? 'bg-slate-900 text-amber-300'
                            : 'text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        {ver}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          ) : (
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
              role="group"
              aria-label="Lọc theo nhân vật"
            >
              <button
                type="button"
                onClick={() => setCharacterFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  characterFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả nhân vật
              </button>
              {characters.map((char) => {
                const profile = getProfileForChar(char, []);
                return (
                  <button
                    key={char}
                    type="button"
                    onClick={() => setCharacterFilter(char)}
                    className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      characterFilter === char
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {profile.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt=""
                        className="w-5 h-5 rounded-full object-cover object-top bg-white border border-slate-200 shrink-0"
                      />
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-slate-900 text-amber-300 text-[9px] font-bold flex items-center justify-center shrink-0">
                        {char.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span>{char}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tier Filter */}
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Lọc theo bậc skin"
          >
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mọi bậc
            </button>
            <button
              type="button"
              onClick={() => setTierFilter('crystal')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === 'crystal'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bậc Crystal
            </button>
            <button
              type="button"
              onClick={() => setTierFilter(5)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === 5
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bậc 5★
            </button>
            <button
              type="button"
              onClick={() => setTierFilter(4)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tierFilter === 4
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bậc 4★
            </button>
          </div>

          {/* Type Filter */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Lọc theo loại skin"
          >
            {[
              { id: 'all', label: 'Tất cả loại' },
              { id: 'normal', label: 'Shop Thường' },
              { id: 'special', label: 'Shop Đặc Biệt' },
              { id: 'free', label: 'Miễn Phí' },
              { id: 'gacha', label: 'Gacha' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id as 'all' | SkinAcquisitionType)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grouped or Flat Skin Grid */}
      {filteredSkins.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            Không tìm thấy trang phục phù hợp
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Thử đổi bộ lọc nhân vật, chủ đề, bậc sao hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleSections.map((sec) => {
            const isCharGroup = groupMode === 'character' && sec.groupTitle;
            const charProfile = isCharGroup
              ? getProfileForChar(sec.groupTitle, sec.items)
              : null;
            const totalForChar = isCharGroup
              ? skins.filter((s) => s.character === sec.groupTitle)
              : [];
            const ownedForCharCount = totalForChar.filter((s) =>
              ownedSkinIds.includes(s.id)
            ).length;

            return (
              <div key={sec.groupTitle || 'all'} className="space-y-4">
                {isCharGroup && charProfile ? (
                  <div
                    data-testid={`char-profile-${charProfile.name}`}
                    className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-5 sm:p-6 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border-2 border-amber-300/80 overflow-hidden shrink-0 shadow-lg flex items-center justify-center">
                        {charProfile.avatarUrl ? (
                          <img
                            src={charProfile.avatarUrl}
                            alt={`Ảnh đại diện ${charProfile.name}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <span className="font-display text-2xl font-bold text-slate-900">
                            {charProfile.name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-2xl font-bold text-white">
                            {charProfile.name}
                          </h3>
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-400/20 border border-amber-300/40 px-2 py-0.5 text-xs font-bold text-amber-300">
                            {charProfile.rarity}★
                          </span>
                          <span className="text-xs font-medium text-amber-200">
                            · {charProfile.title}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                          {charProfile.bio}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11px] text-slate-300">
                          {(() => {
                            const disp = resolveCharacterDisplay(charProfile);
                            return (
                              <span className="inline-flex items-center gap-1.5">
                                <img
                                  src={disp.elementMeta.iconUrl}
                                  alt={disp.elementMeta.label}
                                  className="w-4 h-4 object-contain"
                                />
                                Hệ: <strong className="text-white">{charProfile.element}</strong>
                              </span>
                            );
                          })()}
                          <span className="inline-flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-sky-300" />
                            Vai trò: <strong className="text-white">{charProfile.role}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-purple-300" />
                            Phe: <strong className="text-white">{charProfile.faction}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Mic className="w-3.5 h-3.5 text-emerald-300" />
                            CV: <strong className="text-white">{charProfile.cv}</strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-rose-300" />
                            Sinh nhật: <strong className="text-white">{charProfile.birthday}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-start md:items-end gap-2">
                      <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-left md:text-right">
                        <p className="text-[11px] text-slate-300">Bộ sưu tập Skin</p>
                        <p className="font-mono text-lg font-bold tabular-nums text-amber-300">
                          {ownedForCharCount} / {totalForChar.length} đã sở hữu
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Hiển thị {sec.items.length} trang phục
                        </p>
                      </div>
                      {onViewCharacter && (
                        <button
                          type="button"
                          onClick={() => onViewCharacter(charProfile.name)}
                          className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors"
                        >
                          Xem Hồ Sơ & Ảnh E6 →
                        </button>
                      )}
                    </div>
                  </div>
                ) : groupMode === 'version' && sec.groupTitle ? (
                  <div
                    data-testid={`version-group-header-${sec.groupTitle}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-amber-300 shrink-0">
                        <Calendar className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-slate-900 leading-tight">
                          Phiên Bản {sec.groupTitle}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {sec.items.filter((s) => ownedSkinIds.includes(s.id)).length} /{' '}
                          {sec.items.length} trang phục đã sở hữu
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                      {sec.items.length} trang phục
                    </span>
                  </div>
                ) : sec.groupTitle ? (
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      {sec.groupTitle}
                    </h3>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {sec.items.length} trang phục
                    </span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {sec.items.map((skin) => {
                    const owned = ownedSkinIds.includes(skin.id);
                    const currencyInfo = CURRENCY_META[skin.priceCurrency];
                    const isCrystal = skin.specialTag === 'crystal';
                    const crystalCost =
                      typeof skin.crystalGemCost === 'number' && skin.crystalGemCost > 0
                        ? Math.round(skin.crystalGemCost)
                        : 1;
                    const isGacha = skin.acquisitionType === 'gacha';
                    const isFree = isFreeSkin(skin);
                    const isFive = skin.tier === 5;

                    return (
                      <article
                        key={skin.id}
                        className={`group rounded-2xl border bg-white overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                          isCrystal ? 'border-indigo-300 ring-1 ring-purple-200/70' : 'border-slate-200'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectSkin(skin)}
                          aria-label={`Xem chi tiết skin ${skin.name} của ${skin.character}`}
                          className="relative w-full aspect-[4/3] bg-white border-b border-slate-100 overflow-hidden flex items-center justify-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                        >
                          <img
                            src={skin.imageUrl}
                            alt={`${skin.name} — ${skin.character}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {isCrystal && (
                            <div className="absolute top-2.5 left-2.5">
                              <CrystalBadge size="sm" surface="light" />
                            </div>
                          )}
                          {skin.specialTag === 'battle_pass' && (
                            <div className="absolute top-2.5 left-2.5">
                              <BattlePassBadge size="xs" />
                            </div>
                          )}
                        </button>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-medium text-slate-700 truncate">
                                {skin.character} · {skin.theme}
                              </span>
                              <div className="inline-flex items-center gap-2 shrink-0">
                                {skin.versionAdded && (
                                  <span className="font-mono text-[11px] text-slate-500">
                                    {skin.versionAdded}
                                  </span>
                                )}
                                {isCrystal ? (
                                  <span className="font-semibold text-indigo-700">
                                    {formatSkinTierLabel(skin.tier)}
                                  </span>
                                ) : (
                                  <span
                                    className={`inline-flex items-center gap-0.5 font-semibold ${
                                      isFive ? 'text-amber-600' : 'text-purple-700'
                                    }`}
                                  >
                                    {skin.tier}★
                                    <Star className="w-3.5 h-3.5 fill-current" />
                                  </span>
                                )}
                              </div>
                            </div>

                            <h4 className="text-lg font-bold text-slate-900 mt-1 leading-snug">
                              {skin.name}
                            </h4>

                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                              {skin.effectSummary || skin.tagline}
                            </p>
                          </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            {isCrystal ? (
                              <CutoutImage
                                src={CRYSTAL_GEM_ICON}
                                alt="Đá Quý Crystal"
                                autoCrop
                                className="w-7 h-7 object-contain shrink-0"
                              />
                            ) : isFree ? (
                              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                                <Gift className="w-4 h-4" />
                              </div>
                            ) : (
                              <img
                                src={currencyInfo.icon}
                                alt={currencyInfo.name}
                                className="w-7 h-7 object-contain shrink-0"
                              />
                            )}
                            <div className="leading-tight">
                              <p
                                className={`font-mono text-sm font-bold tabular-nums ${
                                  isCrystal
                                    ? 'text-indigo-900'
                                    : isFree
                                      ? 'text-emerald-700'
                                      : 'text-slate-900'
                                }`}
                              >
                                {isCrystal
                                  ? `${crystalCost} Đá Quý`
                                  : isGacha
                                    ? `${skin.gachaPointCost ?? 999} Huy Hiệu`
                                    : isFree
                                      ? 'Miễn Phí'
                                      : `${skin.priceAmount.toLocaleString('vi-VN')}`}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {isCrystal
                                  ? 'Đổi Gacha Crystal'
                                  : isGacha
                                    ? 'Đổi Gacha / Quay'
                                    : isFree
                                      ? 'Free · 0 Đá'
                                      : currencyInfo.shortName}
                              </p>
                            </div>
                          </div>

                          {owned ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg whitespace-nowrap shrink-0">
                              <Check className="w-3.5 h-3.5" />
                              Đã sở hữu
                            </span>
                          ) : isCrystal ? (
                            <button
                              type="button"
                              onClick={() => onOpenGachaBanner(CRYSTAL_PERMANENT_BANNER_ID)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Quay Crystal
                            </button>
                          ) : isGacha ? (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenGachaBanner(
                                  skin.bannerId || 'banner-heartful-limit'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Quay Gacha
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectSkin(skin)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
                                isFree
                                  ? 'bg-emerald-600 hover:bg-emerald-500'
                                  : 'bg-slate-900 hover:bg-slate-800'
                              }`}
                            >
                              {isFree ? 'Nhận Free' : 'Mua / Xem'}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
                </div>
              </div>
            );
          })}

          {(isFlatMode ? pagedFlatSkins.totalPages > 1 : pagedGroups.totalPages > 1) && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {isFlatMode ? (
                <PaginationBar
                  currentPage={pagedFlatSkins.page}
                  totalPages={pagedFlatSkins.totalPages}
                  totalItems={pagedFlatSkins.totalItems}
                  startIndex={pagedFlatSkins.startIndex}
                  endIndex={pagedFlatSkins.endIndex}
                  itemLabel="trang phục"
                  onPageChange={handleCatalogPageChange}
                  testIdPrefix="catalog-skins"
                />
              ) : (
                <PaginationBar
                  currentPage={pagedGroups.page}
                  totalPages={pagedGroups.totalPages}
                  totalItems={pagedGroups.totalItems}
                  startIndex={pagedGroups.startIndex}
                  endIndex={pagedGroups.endIndex}
                  itemLabel={
                    groupMode === 'character'
                      ? 'nhân vật'
                      : groupMode === 'version'
                        ? 'phiên bản'
                        : 'chủ đề'
                  }
                  onPageChange={handleCatalogPageChange}
                  testIdPrefix="catalog-groups"
                />
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
