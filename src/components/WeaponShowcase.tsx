import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Edit3,
  Search,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  CharacterProfile,
  CombatRoleKey,
  ElementKey,
  WeaponProfile,
  WeaponRarity,
} from '../types';
import {
  COMBAT_ROLE_LIST,
  ELEMENT_LIST,
  ELEMENT_META,
  isValidElementKey,
} from '../utils/elementMeta';
import { paginateItems } from '../utils/pagination';
import {
  collectMajorVersionGroups,
  DEFAULT_WEAPON_TYPES,
  filterWeapons,
  getWeaponCombatRoleMeta,
  groupWeaponsByCombatRole,
  normalizeVersionTag,
} from '../utils/weaponMeta';
import { PaginationBar } from './PaginationBar';
import { WeaponEmblemArtwork } from './WeaponEmblemArtwork';

interface WeaponShowcaseProps {
  weapons: WeaponProfile[];
  characters: CharacterProfile[];
  selectedWeaponId?: string | null;
  onSelectWeaponId?: (id: string | null) => void;
  onViewCharacter: (charName: string) => void;
  onEditInAdmin: (weaponId: string) => void;
}

export const WeaponShowcase: React.FC<WeaponShowcaseProps> = ({
  weapons,
  characters,
  selectedWeaponId,
  onSelectWeaponId,
  onViewCharacter,
  onEditInAdmin,
}) => {
  const [query, setQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState<'all' | WeaponRarity>('all');
  const [combatRoleFilter, setCombatRoleFilter] = useState<'all' | CombatRoleKey>('all');
  const [weaponTypeFilter, setWeaponTypeFilter] = useState<string>('all');
  const [elementFilter, setElementFilter] = useState<'all' | ElementKey>('all');
  const [versionMajorFilter, setVersionMajorFilter] = useState<string>('all');
  const [versionExactFilter, setVersionExactFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'by_role' | 'grid'>('by_role');
  const [page, setPage] = useState(1);

  const weaponTypes = useMemo(() => {
    const set = new Set<string>([...DEFAULT_WEAPON_TYPES]);
    for (const wp of weapons) {
      if (wp.weaponType?.trim()) set.add(wp.weaponType.trim());
    }
    return Array.from(set);
  }, [weapons]);

  const versionGroups = useMemo(() => collectMajorVersionGroups(weapons), [weapons]);

  const activeMajorVersions = useMemo(() => {
    if (versionMajorFilter === 'all') return [];
    return (
      versionGroups.find((g) => g.major === versionMajorFilter)?.versions || []
    );
  }, [versionGroups, versionMajorFilter]);

  useEffect(() => {
    if (
      versionMajorFilter !== 'all' &&
      !versionGroups.some((g) => g.major === versionMajorFilter)
    ) {
      setVersionMajorFilter('all');
      setVersionExactFilter('all');
    }
  }, [versionGroups, versionMajorFilter]);

  const filteredWeapons = useMemo(
    () =>
      filterWeapons(weapons, {
        query,
        rarityFilter,
        combatRoleFilter,
        weaponTypeFilter,
        elementFilter,
        versionMajorFilter,
        versionExactFilter,
        characters,
      }),
    [
      weapons,
      query,
      rarityFilter,
      combatRoleFilter,
      weaponTypeFilter,
      elementFilter,
      versionMajorFilter,
      versionExactFilter,
      characters,
    ]
  );

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of COMBAT_ROLE_LIST) counts[r.key] = 0;
    for (const wp of weapons) {
      const roleMeta = getWeaponCombatRoleMeta(wp, characters);
      counts[roleMeta.key] = (counts[roleMeta.key] || 0) + 1;
    }
    return counts;
  }, [weapons, characters]);

  const groupedByRole = useMemo(
    () => groupWeaponsByCombatRole(filteredWeapons, characters),
    [filteredWeapons, characters]
  );

  useEffect(() => {
    setPage(1);
  }, [
    query,
    rarityFilter,
    combatRoleFilter,
    weaponTypeFilter,
    elementFilter,
    versionMajorFilter,
    versionExactFilter,
    viewMode,
  ]);

  const paged = useMemo(
    () => paginateItems(filteredWeapons, page, 12),
    [filteredWeapons, page]
  );

  const activeWeapon = useMemo(() => {
    if (!selectedWeaponId) return null;
    return weapons.find((w) => w.id === selectedWeaponId) || null;
  }, [weapons, selectedWeaponId]);

  const activeWeaponRoleMeta = useMemo(
    () => (activeWeapon ? getWeaponCombatRoleMeta(activeWeapon, characters) : null),
    [activeWeapon, characters]
  );

  const characterByName = useMemo(() => {
    const map = new Map<string, CharacterProfile>();
    for (const ch of characters) {
      map.set(ch.name.trim().toLowerCase(), ch);
    }
    return map;
  }, [characters]);

  const fiveStarCount = useMemo(
    () => weapons.filter((w) => w.rarity === 5).length,
    [weapons]
  );
  const fourStarCount = useMemo(
    () => weapons.filter((w) => w.rarity === 4).length,
    [weapons]
  );

  const handleOpenWeapon = (id: string) => {
    onSelectWeaponId?.(id);
  };

  const handleCloseModal = () => {
    onSelectWeaponId?.(null);
  };

  const renderWeaponCard = (wp: WeaponProfile) => {
    const elMeta =
      wp.elementKey && isValidElementKey(wp.elementKey)
        ? ELEMENT_META[wp.elementKey]
        : null;
    const roleMeta = getWeaponCombatRoleMeta(wp, characters);
    const cleanVer = normalizeVersionTag(wp.versionAdded);
    const primaryStats = wp.stats.slice(0, 2);

    return (
      <button
        key={wp.id}
        type="button"
        data-testid={`weapon-card-${wp.id}`}
        onClick={() => handleOpenWeapon(wp.id)}
        className="group text-left rounded-2xl border border-slate-200 bg-white overflow-hidden hover:-translate-y-0.5 hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between"
      >
        <div>
          <div className="relative aspect-square w-full border-b border-slate-100 overflow-hidden">
            <WeaponEmblemArtwork weapon={wp} size="md" />
            <span
              className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums shadow-xs ${
                wp.rarity === 5
                  ? 'bg-amber-400 text-slate-950'
                  : wp.rarity === 4
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-700 text-slate-100'
              }`}
            >
              {wp.rarity}★
            </span>
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
              <span
                className="w-6 h-6 rounded-md bg-white/95 border border-slate-200 flex items-center justify-center p-1 shadow-xs"
                title={`Combat Role: ${roleMeta.label} (${roleMeta.sublabel})`}
              >
                <img
                  src={roleMeta.iconUrl}
                  alt={roleMeta.label}
                  className="w-full h-full object-contain"
                />
              </span>
              {elMeta && (
                <span
                  className="w-6 h-6 rounded-md bg-white/95 border border-slate-200 flex items-center justify-center p-1 shadow-xs"
                  title={`Hệ ${elMeta.label}`}
                >
                  <img
                    src={elMeta.iconUrl}
                    alt={elMeta.label}
                    className="w-full h-full object-contain"
                  />
                </span>
              )}
            </div>
          </div>

          <div className="p-4 space-y-2.5">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 font-mono tabular-nums truncate">
                <span className="font-semibold text-slate-800">{roleMeta.label}</span>
                <span>·</span>
                <span className="truncate">{wp.weaponType}</span>
                {cleanVer ? <span>· v{cleanVer}</span> : null}
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 leading-snug mt-0.5 truncate group-hover:text-amber-800 transition-colors">
                {wp.name}
              </h3>
            </div>

            {primaryStats.length > 0 && (
              <div className="border-t border-slate-100 pt-2 space-y-1">
                {primaryStats.map((st, idx) => (
                  <div
                    key={`${wp.id}-st-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-500 truncate">{st.label}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                      {st.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-500 truncate">
            {wp.signatureCharacter ? (
              <>
                Trấn: <strong className="text-slate-900">{wp.signatureCharacter}</strong>
              </>
            ) : (
              'Odoramenta dùng chung'
            )}
          </span>
          <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 group-hover:text-slate-950 whitespace-nowrap shrink-0">
            Chi tiết
            <ArrowUpRight className="w-3 h-3" />
          </span>
        </div>
      </button>
    );
  };

  return (
    <section aria-label="Kho Odoramenta và Chỉ Số" className="space-y-5">
      {/* Header & Armory Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
              <Swords className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
                Kho Odoramenta &amp; Chỉ Số
              </h2>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                {weapons.length} Odoramenta · {fiveStarCount} món 5★ · {fourStarCount} món 4★
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Kiểu hiển thị kho Odoramenta"
              data-testid="weapon-view-mode-toggle"
            >
              <button
                type="button"
                data-testid="weapon-mode-by-role"
                onClick={() => setViewMode('by_role')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'by_role'
                    ? 'bg-slate-900 text-amber-300 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Theo Combat Role
              </button>
              <button
                type="button"
                data-testid="weapon-mode-grid"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lưới tất cả
              </button>
            </div>

            <div className="relative w-full sm:w-64 sm:flex-none">
              <label htmlFor="weapon-search-input" className="sr-only">
                Tìm kiếm Odoramenta theo tên, Combat Role, dòng chỉ số, nội tại hoặc nhân vật trấn
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="weapon-search-input"
                data-testid="weapon-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm Odoramenta, vai trò, chỉ số..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Combat Role Classification Strip (Primary Odoramenta Taxonomy) */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
              Combat Role
            </span>
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
              role="group"
              aria-label="Phân loại Odoramenta theo Combat Role"
              data-testid="weapon-role-filter-bar"
            >
              <button
                type="button"
                data-testid="weapon-role-filter-all"
                onClick={() => setCombatRoleFilter('all')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  combatRoleFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mọi vai trò
              </button>
              {COMBAT_ROLE_LIST.map((role) => {
                const active = combatRoleFilter === role.key;
                const count = roleCounts[role.key] || 0;
                return (
                  <button
                    key={role.key}
                    type="button"
                    data-testid={`weapon-role-filter-${role.key}`}
                    onClick={() => setCombatRoleFilter(role.key)}
                    title={`${role.label} · ${role.sublabel}`}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? `bg-white text-slate-950 shadow-sm ring-2 ${role.ringClass}`
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                    }`}
                  >
                    <img
                      src={role.iconUrl}
                      alt={role.label}
                      className="w-4 h-4 object-contain shrink-0"
                    />
                    <span>{role.label}</span>
                    {count > 0 && (
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Secondary Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100">
          {/* Rarity Filter */}
          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Lọc theo độ hiếm Odoramenta"
          >
            <button
              type="button"
              onClick={() => setRarityFilter('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                rarityFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              data-testid="weapon-rarity-5"
              onClick={() => setRarityFilter(5)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                rarityFilter === 5
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              5★
            </button>
            <button
              type="button"
              data-testid="weapon-rarity-4"
              onClick={() => setRarityFilter(4)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                rarityFilter === 4
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4★
            </button>
            <button
              type="button"
              onClick={() => setRarityFilter(3)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                rarityFilter === 3
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3★
            </button>
          </div>

          {/* Odoramenta Type Selector */}
          <select
            aria-label="Lọc theo loại Odoramenta"
            data-testid="weapon-type-select"
            value={weaponTypeFilter}
            onChange={(e) => setWeaponTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
          >
            <option value="all">Tất cả loại Odoramenta</option>
            {weaponTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Element Filter Strip */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Lọc theo hệ Odoramenta"
          >
            <button
              type="button"
              onClick={() => setElementFilter('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                elementFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mọi hệ
            </button>
            {ELEMENT_LIST.map((el) => {
              const active = elementFilter === el.key;
              return (
                <button
                  key={el.key}
                  type="button"
                  onClick={() => setElementFilter(el.key)}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm ring-2 ' + el.ringClass
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <img
                    src={el.iconUrl}
                    alt={el.label}
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                  <span>{el.label}</span>
                </button>
              );
            })}
          </div>

          {/* Two-tier Version Filter (1.x -> 1.0, 1.1...) */}
          {versionGroups.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              data-testid="weapon-version-filter-group"
            >
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setVersionMajorFilter('all');
                    setVersionExactFilter('all');
                  }}
                  className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    versionMajorFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mọi phiên bản
                </button>
                {versionGroups.map((group) => (
                  <button
                    key={group.major}
                    type="button"
                    data-testid={`weapon-major-ver-${group.major}`}
                    onClick={() => {
                      setVersionMajorFilter(group.major);
                      setVersionExactFilter('all');
                    }}
                    className={`px-2 py-1 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      versionMajorFilter === group.major
                        ? 'bg-slate-900 text-amber-300 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {group.major}
                  </button>
                ))}
              </div>

              {versionMajorFilter !== 'all' && activeMajorVersions.length > 0 && (
                <div className="flex items-center gap-1 p-1 bg-amber-50 border border-amber-200 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setVersionExactFilter('all')}
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded transition-colors whitespace-nowrap ${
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
                      data-testid={`weapon-exact-ver-${ver}`}
                      onClick={() => setVersionExactFilter(ver)}
                      className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded transition-colors whitespace-nowrap tabular-nums ${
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
          )}
        </div>
      </div>

      {/* Weapon Catalog: Grouped by Combat Role or Flat Grid */}
      {filteredWeapons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-800">
            Không tìm thấy Odoramenta phù hợp
          </p>
          <p className="text-sm text-slate-500">
            Thử đổi Combat Role, độ hiếm, phân loại, phiên bản hoặc thêm Odoramenta mới trong Quản Trị Studio.
          </p>
        </div>
      ) : viewMode === 'by_role' ? (
        <div data-testid="weapon-role-sections" className="space-y-6">
          {groupedByRole.map((group) => (
            <div
              key={group.role.key}
              data-testid={`weapon-role-section-${group.role.key}`}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center p-1.5 shrink-0">
                    <img
                      src={group.role.iconUrl}
                      alt={group.role.label}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight">
                      {group.role.label}
                      <span className="ml-2 text-xs font-sans font-semibold text-slate-500">
                        · {group.role.sublabel}
                      </span>
                    </h3>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                  {group.weapons.length} Odoramenta
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {group.weapons.map((wp) => renderWeaponCard(wp))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div
            data-testid="weapon-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            {paged.items.map((wp) => renderWeaponCard(wp))}
          </div>

          {paged.totalPages > 1 && (
            <PaginationBar
              currentPage={paged.page}
              totalPages={paged.totalPages}
              totalItems={paged.totalItems}
              startIndex={paged.startIndex}
              endIndex={paged.endIndex}
              itemLabel="Odoramenta"
              onPageChange={setPage}
              testIdPrefix="weapon-catalog"
            />
          )}
        </>
      )}

      {/* Odoramenta Detail Modal */}
      {activeWeapon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Chi tiết Odoramenta ${activeWeapon.name}`}
          data-testid="weapon-detail-modal"
          onClick={handleCloseModal}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left 1:1 Square Stage */}
            <div className="md:col-span-5 bg-slate-950 text-white flex flex-col justify-between">
              <div className="relative aspect-square w-full overflow-hidden border-b border-slate-800">
                <WeaponEmblemArtwork weapon={activeWeapon} size="lg" />
              </div>

              <div className="flex-1 flex flex-col justify-end p-4 sm:p-5 bg-slate-950 space-y-1">
                <p className="text-xs font-mono tabular-nums text-amber-300 font-bold">
                  {activeWeapon.rarity}★
                  {activeWeaponRoleMeta ? ` · ${activeWeaponRoleMeta.label}` : ''}
                  {' · '}
                  {activeWeapon.weaponType}
                  {normalizeVersionTag(activeWeapon.versionAdded)
                    ? ` · Phiên bản ${normalizeVersionTag(activeWeapon.versionAdded)}`
                    : ''}
                </p>
                <h3 className="font-display text-2xl font-bold text-white leading-tight">
                  {activeWeapon.name}
                </h3>
              </div>
            </div>

            {/* Right Specs Dossier */}
            <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Hồ Sơ Chỉ Số Odoramenta
                    </p>
                    <h4 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {activeWeapon.name}
                    </h4>
                    {activeWeaponRoleMeta && (
                      <div
                        data-testid="weapon-modal-role-badge"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                      >
                        <img
                          src={activeWeaponRoleMeta.iconUrl}
                          alt={activeWeaponRoleMeta.label}
                          className="w-4 h-4 object-contain"
                        />
                        <span>
                          Combat Role: {activeWeaponRoleMeta.label} ({activeWeaponRoleMeta.sublabel})
                        </span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="weapon-modal-close-btn"
                    onClick={handleCloseModal}
                    aria-label="Đóng chi tiết Odoramenta"
                    className="w-8 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Tabular Stats Table */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                    Bảng Chỉ Số Chính &amp; Phụ
                  </div>
                  {activeWeapon.stats.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-slate-500">
                      Chưa cập nhật chỉ số chi tiết.
                    </p>
                  ) : (
                    <dl className="divide-y divide-slate-100">
                      {activeWeapon.stats.map((st, idx) => (
                        <div
                          key={`${activeWeapon.id}-detail-stat-${idx}`}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <dt className="text-slate-600 font-medium">{st.label}</dt>
                          <dd className="font-mono font-bold text-slate-900 tabular-nums">
                            {st.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                {/* Passive Skill */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>
                      Nội Tại: {activeWeapon.passiveName || 'Kỹ Năng Odoramenta'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeWeapon.passiveDescription || 'Chưa có mô tả nội tại.'}
                  </p>
                </div>

                {activeWeapon.description && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {activeWeapon.description}
                  </p>
                )}

                {/* Signature Character Link */}
                {activeWeapon.signatureCharacter && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">Odoramenta trấn phái</span>
                    {(() => {
                      const matchedChar = characterByName.get(
                        activeWeapon.signatureCharacter.trim().toLowerCase()
                      );
                      return matchedChar ? (
                        <button
                          type="button"
                          data-testid={`weapon-modal-char-link-${matchedChar.name}`}
                          onClick={() => {
                            handleCloseModal();
                            onViewCharacter(matchedChar.name);
                          }}
                          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 px-3 py-1.5 text-xs font-bold text-slate-900 transition-colors whitespace-nowrap shrink-0"
                        >
                          {matchedChar.avatarUrl ? (
                            <img
                              src={matchedChar.avatarUrl}
                              alt={matchedChar.name}
                              referrerPolicy="no-referrer"
                              className="w-5 h-5 rounded-md object-cover object-top"
                            />
                          ) : (
                            <span className="w-5 h-5 rounded-md bg-slate-800 text-amber-300 text-[9px] font-bold flex items-center justify-center">
                              {matchedChar.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <span>{matchedChar.name}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-slate-900">
                          {activeWeapon.signatureCharacter}
                        </span>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleCloseModal();
                    onEditInAdmin(activeWeapon.id);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Chỉnh sửa ở Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
