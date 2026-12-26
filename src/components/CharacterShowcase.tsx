import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Edit3,
  Flag,
  Globe2,
  Grid,
  HeartHandshake,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Maximize2,
  Mic,
  Plus,
  Search,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { CURRENCY_META } from '../data/seedData';
import {
  CharacterDuoMember,
  CharacterProfile,
  CombatRoleKey,
  ElementKey,
  Skin,
  WeaponProfile,
} from '../types';
import {
  COMBAT_ROLE_LIST,
  COMBAT_ROLE_META,
  ELEMENT_LIST,
  ELEMENT_META,
  createDefaultLonnyMandayProfile,
  filterCharacters,
  getBondBadgeStyle,
  getMatchingMainFormIndices,
  resolveCharacterBonds,
  resolveCharacterDisplay,
  resolveCharacterPrimaryPortrait,
  resolveMainFormCombatRoleKey,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from '../utils/elementMeta';
import { isFreeSkin } from '../utils/gachaEngine';
import {
  extractImageFromClipboard,
  extractImageFromDrop,
  readFileAsOptimizedDataUrl,
} from '../utils/imageInput';
import { paginateItems } from '../utils/pagination';
import {
  collectMajorVersionGroups,
  normalizeVersionTag,
  sanitizeRecommendedTeams,
} from '../utils/weaponMeta';
import { CharacterKitSection } from './CharacterKitSection';
import { PaginationBar } from './PaginationBar';
import { getElementKitTheme } from '../utils/elementKitTheme';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';

interface CharacterShowcaseProps {
  characters: CharacterProfile[];
  skins: Skin[];
  weapons?: WeaponProfile[];
  ownedSkinIds: string[];
  selectedCharName?: string | null;
  onSelectCharName?: (name: string) => void;
  onSelectSkin: (skin: Skin) => void;
  onEditInAdmin: (charName: string) => void;
  onSaveCharacter?: (profile: CharacterProfile, previousName?: string) => void;
  onViewSkinsForCharacter: (charName: string) => void;
  onOpenWeaponInArmory?: (weaponId: string) => void;
  onOpenArmoryTab?: () => void;
}

export const CharacterShowcase: React.FC<CharacterShowcaseProps> = ({
  characters,
  skins,
  weapons = [],
  ownedSkinIds,
  selectedCharName,
  onSelectCharName,
  onSelectSkin,
  onEditInAdmin,
  onSaveCharacter,
  onViewSkinsForCharacter,
  onOpenWeaponInArmory,
  onOpenArmoryTab,
}) => {
  const [elementFilter, setElementFilter] = useState<'all' | ElementKey>('all');
  const [combatRoleFilter, setCombatRoleFilter] = useState<'all' | CombatRoleKey>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | 4 | 5>('all');
  const [factionFilter, setFactionFilter] = useState<string>('all');
  const [nationFilter, setNationFilter] = useState<string>('all');
  const [versionMajorFilter, setVersionMajorFilter] = useState<string>('all');
  const [versionExactFilter, setVersionExactFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [directoryExpanded, setDirectoryExpanded] = useState(false);
  const [rosterPage, setRosterPage] = useState(1);
  const [artMode, setArtMode] = useState<'portrait' | 'e6'>('portrait');
  const [activeFormIndex, setActiveFormIndex] = useState<number>(0);
  const [duoStageView, setDuoStageView] = useState<'duo' | 'partner0' | 'partner1' | 'e6'>('duo');
  const [duoUrlDraft, setDuoUrlDraft] = useState('');
  const [duoUploadFeedback, setDuoUploadFeedback] = useState('');
  const [isDraggingDuoStage, setIsDraggingDuoStage] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ src: string; caption: string } | null>(
    null
  );
  const railRef = useRef<HTMLDivElement | null>(null);
  const duoFileInputRef = useRef<HTMLInputElement | null>(null);

  const nations = useMemo(
    () =>
      Array.from(
        new Set(
          characters
            .map((c) => c.nation?.trim())
            .filter((v): v is string => Boolean(v))
        )
      ),
    [characters]
  );

  const factions = useMemo(
    () =>
      Array.from(
        new Set(
          characters
            .map((c) => c.faction?.trim())
            .filter((v): v is string => Boolean(v))
        )
      ),
    [characters]
  );

  const versionGroups = useMemo(
    () => collectMajorVersionGroups(characters),
    [characters]
  );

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

  const charFilterOpts = useMemo(
    () => ({
      elementFilter,
      combatRoleFilter,
      rarityFilter,
      factionFilter,
      nationFilter,
      versionMajorFilter,
      versionExactFilter,
      query,
    }),
    [
      elementFilter,
      combatRoleFilter,
      rarityFilter,
      factionFilter,
      nationFilter,
      versionMajorFilter,
      versionExactFilter,
      query,
    ]
  );

  const hasScopedFormFilter =
    elementFilter !== 'all' ||
    combatRoleFilter !== 'all' ||
    versionMajorFilter !== 'all' ||
    versionExactFilter !== 'all' ||
    query.trim().length > 0;

  const filteredCharacters = useMemo(
    () => filterCharacters(characters, charFilterOpts),
    [characters, charFilterOpts]
  );

  useEffect(() => {
    setRosterPage(1);
  }, [
    elementFilter,
    combatRoleFilter,
    rarityFilter,
    factionFilter,
    nationFilter,
    versionMajorFilter,
    versionExactFilter,
    query,
  ]);

  const activeCharacter = useMemo(() => {
    if (filteredCharacters.length === 0) return null;
    if (selectedCharName) {
      const match = filteredCharacters.find(
        (c) => c.name.toLowerCase() === selectedCharName.toLowerCase()
      );
      if (match) return match;
    }
    return filteredCharacters[0];
  }, [filteredCharacters, selectedCharName]);

  const activeIndex = useMemo(() => {
    if (!activeCharacter) return -1;
    return filteredCharacters.findIndex(
      (c) => c.name.toLowerCase() === activeCharacter.name.toLowerCase()
    );
  }, [activeCharacter, filteredCharacters]);

  const pagedDirectory = useMemo(
    () => paginateItems(filteredCharacters, rosterPage, 12),
    [filteredCharacters, rosterPage]
  );

  useEffect(() => {
    if (activeIndex >= 0) {
      const targetPage = Math.floor(activeIndex / 12) + 1;
      if (targetPage !== rosterPage) {
        setRosterPage(targetPage);
      }
    }
  }, [activeIndex]);

  const activeDisplay = activeCharacter
    ? resolveCharacterDisplay(activeCharacter)
    : null;

  const activeForms = useMemo(() => {
    if (!activeCharacter || activeDisplay?.characterKind !== 'protagonist') return [];
    return sanitizeCharacterElementForms(activeCharacter.elementForms);
  }, [activeCharacter, activeDisplay?.characterKind]);

  const matchingFormIndices = useMemo(() => {
    if (!activeCharacter || activeDisplay?.characterKind !== 'protagonist') return [];
    return getMatchingMainFormIndices(activeCharacter, charFilterOpts);
  }, [activeCharacter, activeDisplay?.characterKind, charFilterOpts]);

  useEffect(() => {
    setActiveFormIndex(
      hasScopedFormFilter && matchingFormIndices.length > 0 ? matchingFormIndices[0] : 0
    );
    setDuoStageView('duo');
    setDuoUrlDraft('');
    setDuoUploadFeedback('');
    setArtMode('portrait');
  }, [activeCharacter?.name]);

  useEffect(() => {
    if (
      hasScopedFormFilter &&
      matchingFormIndices.length > 0 &&
      !matchingFormIndices.includes(activeFormIndex)
    ) {
      setActiveFormIndex(matchingFormIndices[0]);
    }
  }, [hasScopedFormFilter, matchingFormIndices, activeFormIndex]);

  useEffect(() => {
    if (!zoomImage) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setZoomImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomImage]);

  const activeForm =
    activeForms.length > 0
      ? activeForms[Math.min(activeFormIndex, activeForms.length - 1)] || activeForms[0]
      : null;

  const activeDuoPartners = useMemo<CharacterDuoMember[]>(() => {
    if (!activeCharacter || activeDisplay?.characterKind !== 'duo') return [];
    const cleaned = sanitizeCharacterDuoPartners(activeCharacter.duoPartners);
    if (cleaned.length >= 2) return cleaned;
    const fallback = createDefaultLonnyMandayProfile().duoPartners || [];
    return [cleaned[0] || fallback[0], cleaned[1] || fallback[1]].filter(
      (x): x is CharacterDuoMember => Boolean(x)
    );
  }, [activeCharacter, activeDisplay?.characterKind]);

  const effectiveElementMeta =
    activeForm
      ? ELEMENT_META[activeForm.elementKey]
      : activeDisplay?.elementMeta;

  const effectiveCombatRoleMeta =
    activeForm && activeCharacter
      ? COMBAT_ROLE_META[resolveMainFormCombatRoleKey(activeForm, activeCharacter)]
      : activeDisplay?.combatRoleMeta;

  const effectivePortraitUrl = useMemo(() => {
    if (!activeCharacter) return '';
    if (activeDisplay?.characterKind === 'protagonist' && activeForms.length > 0) {
      return (activeForm?.avatarUrl || '').trim();
    }
    return resolveCharacterPrimaryPortrait(activeCharacter);
  }, [activeCharacter, activeDisplay?.characterKind, activeForms.length, activeForm]);

  const effectiveE6Url = useMemo(() => {
    if (!activeCharacter) return '';
    if (activeDisplay?.characterKind === 'protagonist' && activeForms.length > 0) {
      return (activeForm?.e6ImageUrl || '').trim();
    }
    return (activeCharacter.e6ImageUrl || '').trim();
  }, [activeCharacter, activeDisplay?.characterKind, activeForms.length, activeForm]);

  const effectiveHasE6 =
    activeDisplay?.characterKind === 'protagonist' && activeForms.length > 0
      ? Boolean(effectiveE6Url)
      : Boolean(activeDisplay?.hasE6);

  const hasProtagonistInRoster = useMemo(
    () =>
      characters.some(
        (c) =>
          resolveCharacterDisplay(c).characterKind === 'protagonist' ||
          c.name.trim().toLowerCase() === 'main'
      ),
    [characters]
  );

  const activeBonds = useMemo(() => {
    if (!activeCharacter) return { direct: [], incoming: [] };
    return resolveCharacterBonds(activeCharacter, characters);
  }, [activeCharacter, characters]);

  const linkedSkins = useMemo(() => {
    if (!activeCharacter) return [];
    const target = activeCharacter.name.trim().toLowerCase();
    return skins.filter((s) => s.character.trim().toLowerCase() === target);
  }, [skins, activeCharacter]);

  const activeTeams = useMemo(() => {
    if (!activeCharacter) return [];
    return sanitizeRecommendedTeams(activeCharacter.recommendedTeams);
  }, [activeCharacter]);

  const activeVersionTag = activeCharacter
    ? normalizeVersionTag(
        activeForm ? activeForm.versionAdded || '' : activeCharacter.versionAdded
      )
    : '';

  const saveDuoImageSlot = (
    slot: 'duo' | 'partner0' | 'partner1' | 'e6',
    url: string
  ) => {
    if (!activeCharacter || !onSaveCharacter) return;
    const clean = url.trim();
    const partners = activeDuoPartners.map((p) => ({ ...p }));
    let updated: CharacterProfile = {
      ...activeCharacter,
      characterKind: 'duo',
      combatRoleKey: 'summoner',
      duoPartners: partners,
    };
    if (slot === 'duo') {
      updated = { ...updated, avatarUrl: clean };
    } else if (slot === 'e6') {
      updated = { ...updated, e6ImageUrl: clean || undefined };
    } else {
      const idx = slot === 'partner0' ? 0 : 1;
      if (partners[idx]) {
        partners[idx] = {
          ...partners[idx],
          avatarUrl: clean || undefined,
        };
      }
      updated = { ...updated, duoPartners: partners };
    }
    onSaveCharacter(updated, activeCharacter.name);
    setDuoUploadFeedback(clean ? 'Đã lưu ảnh mới cho Lonny & Manday!' : 'Đã xóa ảnh mục đang chọn.');
  };

  const handleSaveDuoPartnerElement = (partnerIdx: 0 | 1, elementKey: ElementKey) => {
    if (!activeCharacter || !onSaveCharacter) return;
    const partners = activeDuoPartners.map((p, idx) =>
      idx === partnerIdx
        ? {
            ...p,
            elementKey,
            elementLabel: ELEMENT_META[elementKey].label,
          }
        : { ...p }
    );
    const labelSummary = partners
      .map((p) => ELEMENT_META[p.elementKey].label)
      .join(' & ');
    const updated: CharacterProfile = {
      ...activeCharacter,
      characterKind: 'duo',
      combatRoleKey: 'summoner',
      elementKey: partners[0]?.elementKey || activeCharacter.elementKey,
      element: labelSummary,
      duoPartners: partners,
    };
    onSaveCharacter(updated, activeCharacter.name);
    setDuoUploadFeedback(
      `Đã cập nhật hệ ${ELEMENT_META[elementKey].label} cho ${partners[partnerIdx]?.name || 'cộng sự'}.`
    );
  };

  const handleDuoFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isE6 = duoStageView === 'e6';
    const dataUrl = await readFileAsOptimizedDataUrl(
      file,
      isE6 ? 1300 : 960,
      isE6 ? 0.88 : 0.85,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    saveDuoImageSlot(duoStageView, dataUrl);
    e.target.value = '';
  };

  const handleDuoDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingDuoStage(false);
    const isE6 = duoStageView === 'e6';
    const extracted = await extractImageFromDrop(
      e.dataTransfer,
      isE6 ? 1300 : 960,
      isE6 ? 0.88 : 0.85,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    if (extracted) {
      saveDuoImageSlot(duoStageView, extracted);
    }
  };

  const handleDuoPaste = async (e: React.ClipboardEvent) => {
    const isE6 = duoStageView === 'e6';
    const extracted = await extractImageFromClipboard(
      e,
      true,
      isE6 ? 1300 : 960,
      isE6 ? 0.88 : 0.85,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    if (extracted) {
      saveDuoImageSlot(duoStageView, extracted);
    }
  };

  const handleSelectCharacter = (name: string) => {
    if (onSelectCharName) {
      onSelectCharName(name);
    }
  };

  const handleStepCharacter = (delta: -1 | 1) => {
    if (filteredCharacters.length <= 1 || activeIndex < 0) return;
    const nextIdx =
      (activeIndex + delta + filteredCharacters.length) % filteredCharacters.length;
    handleSelectCharacter(filteredCharacters[nextIdx].name);
  };

  const scrollRail = (deltaX: number) => {
    railRef.current?.scrollBy({ left: deltaX, behavior: 'smooth' });
  };

  const totalBondCount = activeBonds.direct.length + activeBonds.incoming.length;

  return (
    <section aria-label="Wiki Hồ sơ nhân vật" className="space-y-5">
      {/* Compact Wiki Top Index & Character Selector Rail */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-300 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
                Thư Viện Nhân Vật &amp; Bond
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Chọn nhanh nhân vật bên dưới để xem hồ sơ Wiki, Ảnh E6, Mối quan hệ và Skin liên kết
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-64 sm:flex-1">
              <label htmlFor="char-roster-search" className="sr-only">
                Tìm kiếm nhân vật theo tên, hệ, quốc gia, phe phái hoặc chủng loại
              </label>
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="char-roster-search"
                data-testid="char-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên, hệ, quốc gia, phe..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="button"
              data-testid="char-add-main-btn"
              onClick={() => onEditInAdmin('__new_main__')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950 transition-colors whitespace-nowrap shrink-0"
            >
              {hasProtagonistInRoster ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Sửa Form Main</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 text-amber-700" />
                  <span>+ Thêm Main (Đa Hệ)</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="char-directory-toggle"
              aria-expanded={directoryExpanded}
              onClick={() => setDirectoryExpanded((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                directoryExpanded
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>{directoryExpanded ? 'Thu gọn mục lục' : `Mục lục (${filteredCharacters.length})`}</span>
            </button>
          </div>
        </div>

        {/* 7-Element Filter Strip + Rarity + Nation/Faction */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2.5 border-t border-slate-100">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Lọc theo hệ nhân vật"
            data-testid="char-element-filter-bar"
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
              Tất cả ({characters.length})
            </button>
            {ELEMENT_LIST.map((el) => {
              const active = elementFilter === el.key;
              return (
                <button
                  key={el.key}
                  type="button"
                  data-testid={`char-element-filter-${el.key}`}
                  onClick={() => setElementFilter(el.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm ring-2 ' + el.ringClass
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <img
                    src={el.iconUrl}
                    alt={el.label}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span>{el.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
            role="group"
            aria-label="Lọc theo combat role"
            data-testid="char-role-filter-bar"
          >
            <button
              type="button"
              onClick={() => setCombatRoleFilter('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                combatRoleFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mọi vai trò
            </button>
            {COMBAT_ROLE_LIST.map((roleMeta) => {
              const active = combatRoleFilter === roleMeta.key;
              return (
                <button
                  key={roleMeta.key}
                  type="button"
                  data-testid={`char-role-filter-${roleMeta.key}`}
                  onClick={() =>
                    setCombatRoleFilter((prev) =>
                      prev === roleMeta.key ? 'all' : roleMeta.key
                    )
                  }
                  title={`${roleMeta.label} (${roleMeta.sublabel})`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm ring-2 ' + roleMeta.ringClass
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <img
                    src={roleMeta.iconUrl}
                    alt={roleMeta.label}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span>{roleMeta.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Lọc theo độ hiếm nhân vật"
          >
            <button
              type="button"
              onClick={() => setRarityFilter('all')}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                rarityFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mọi sao
            </button>
            <button
              type="button"
              onClick={() => setRarityFilter(5)}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                rarityFilter === 5
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              5★
            </button>
            <button
              type="button"
              onClick={() => setRarityFilter(4)}
              className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                rarityFilter === 4
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4★
            </button>
          </div>

          {nations.length > 0 && (
            <select
              aria-label="Lọc theo quốc gia"
              value={nationFilter}
              onChange={(e) => setNationFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">Tất cả Quốc gia</option>
              {nations.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}

          {factions.length > 0 && (
            <select
              aria-label="Lọc theo phe phái"
              value={factionFilter}
              onChange={(e) => setFactionFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">Tất cả Phe phái</option>
              {factions.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          )}

          {versionGroups.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              data-testid="char-version-filter-group"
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
                    data-testid={`char-major-ver-${group.major}`}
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
                      data-testid={`char-exact-ver-${ver}`}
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

        {/* Compact Horizontal Avatar Rail (Default Wiki Switcher) */}
        {filteredCharacters.length > 0 && !directoryExpanded && (
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => scrollRail(-280)}
              aria-label="Cuộn danh sách nhân vật sang trái"
              className="hidden sm:flex w-8 h-14 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 items-center justify-center shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div
              ref={railRef}
              data-testid="char-wiki-rail"
              className="flex-1 flex items-center gap-2 overflow-x-auto py-1 no-scrollbar scroll-smooth"
            >
              {filteredCharacters.map((char) => {
                const disp = resolveCharacterDisplay(char);
                const charForms =
                  disp.characterKind === 'protagonist'
                    ? sanitizeCharacterElementForms(char.elementForms)
                    : [];
                const matchedFormIdxs =
                  disp.characterKind === 'protagonist' && hasScopedFormFilter
                    ? getMatchingMainFormIndices(char, charFilterOpts)
                    : [];
                const scopedForms =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  matchedFormIdxs.length > 0
                    ? matchedFormIdxs.map((idx) => charForms[idx]).filter(Boolean)
                    : charForms;
                const scopedSingleForm =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length === 1
                    ? scopedForms[0]
                    : null;
                const cardElementMetas =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length > 0
                    ? Array.from(new Set(scopedForms.map((f) => f.elementKey))).map(
                        (k) => ELEMENT_META[k]
                      )
                    : disp.allElementMetas;
                const thumbUrl =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length > 0
                    ? scopedForms.find((f) => Boolean(f.avatarUrl?.trim()))?.avatarUrl?.trim() || ''
                    : resolveCharacterPrimaryPortrait(char);
                const cardHasE6 =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length > 0
                    ? scopedForms.some((f) => Boolean(f.e6ImageUrl?.trim()))
                    : disp.hasE6;
                const cardVersionTag = scopedSingleForm
                  ? normalizeVersionTag(scopedSingleForm.versionAdded || '')
                  : normalizeVersionTag(char.versionAdded);
                const isSelected =
                  activeCharacter &&
                  char.name.toLowerCase() === activeCharacter.name.toLowerCase();
                return (
                  <button
                    key={char.name}
                    type="button"
                    data-testid={`char-roster-card-${char.name}`}
                    onClick={() => handleSelectCharacter(char.name)}
                    className={`group shrink-0 flex items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition-all text-left min-w-[152px] max-w-[196px] ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-900 border border-slate-200/70 shrink-0 flex items-center justify-center">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top bg-white"
                        />
                      ) : (
                        <span className="font-display text-xs font-bold text-amber-300">
                          {disp.characterKind === 'duo'
                            ? 'L&M'
                            : char.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <span
                        className="absolute -bottom-0.5 -right-0.5 rounded-tl-md bg-white/95 border-t border-l border-slate-200 flex items-center -space-x-1 p-0.5"
                        title={cardElementMetas.map((m) => m.label).join(' · ')}
                      >
                        {cardElementMetas.slice(0, 3).map((em) => (
                          <img
                            key={em.key}
                            src={em.iconUrl}
                            alt={em.label}
                            className="w-3 h-3 object-contain"
                          />
                        ))}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <p className="text-xs font-bold truncate">{char.name}</p>
                        {cardHasE6 && (
                          <span
                            className={`text-[9px] font-mono font-bold px-1 rounded ${
                              isSelected
                                ? 'bg-amber-400/20 text-amber-300'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            E6
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[10px] truncate font-mono tabular-nums ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {disp.characterKind === 'duo'
                          ? `${cardElementMetas.map((m) => m.label).join(' & ')} · 2in1`
                          : scopedSingleForm
                            ? `${ELEMENT_META[scopedSingleForm.elementKey].label} · ${
                                COMBAT_ROLE_META[
                                  resolveMainFormCombatRoleKey(scopedSingleForm, char)
                                ].label
                              }`
                            : disp.characterKind === 'protagonist'
                              ? `${cardElementMetas.length} Hệ · Main`
                              : `${disp.elementMeta.label} · ${char.rarity}★`}
                        {cardVersionTag ? ` · v${cardVersionTag}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollRail(280)}
              aria-label="Cuộn danh sách nhân vật sang phải"
              className="hidden sm:flex w-8 h-14 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 items-center justify-center shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Expanded Directory Grid (Optional when user opens full index) */}
        {filteredCharacters.length > 0 && directoryExpanded && (
          <div className="pt-3 border-t border-slate-100 space-y-3" data-testid="char-directory-grid">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {pagedDirectory.items.map((char) => {
                const disp = resolveCharacterDisplay(char);
                const charForms =
                  disp.characterKind === 'protagonist'
                    ? sanitizeCharacterElementForms(char.elementForms)
                    : [];
                const matchedFormIdxs =
                  disp.characterKind === 'protagonist' && hasScopedFormFilter
                    ? getMatchingMainFormIndices(char, charFilterOpts)
                    : [];
                const scopedForms =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  matchedFormIdxs.length > 0
                    ? matchedFormIdxs.map((idx) => charForms[idx]).filter(Boolean)
                    : charForms;
                const scopedSingleForm =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length === 1
                    ? scopedForms[0]
                    : null;
                const cardElementMetas =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length > 0
                    ? Array.from(new Set(scopedForms.map((f) => f.elementKey))).map(
                        (k) => ELEMENT_META[k]
                      )
                    : disp.allElementMetas;
                const thumbUrl =
                  disp.characterKind === 'protagonist' &&
                  hasScopedFormFilter &&
                  scopedForms.length > 0
                    ? scopedForms.find((f) => Boolean(f.avatarUrl?.trim()))?.avatarUrl?.trim() || ''
                    : resolveCharacterPrimaryPortrait(char);
                const cardVersionTag = scopedSingleForm
                  ? normalizeVersionTag(scopedSingleForm.versionAdded || '')
                  : normalizeVersionTag(char.versionAdded);
                const isSelected =
                  activeCharacter &&
                  char.name.toLowerCase() === activeCharacter.name.toLowerCase();
                return (
                  <button
                    key={char.name}
                    type="button"
                    data-testid={`char-roster-card-${char.name}`}
                    onClick={() => {
                      handleSelectCharacter(char.name);
                      setDirectoryExpanded(false);
                    }}
                    className={`rounded-xl border p-2.5 text-left flex items-center gap-2.5 transition-all ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                        : 'bg-slate-50/70 text-slate-900 border-slate-200 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={char.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top bg-white"
                        />
                      ) : (
                        <span className="font-display text-xs font-bold text-amber-300">
                          {disp.characterKind === 'duo'
                            ? 'L&M'
                            : char.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 rounded-tl bg-white flex items-center -space-x-1 p-0.5">
                        {cardElementMetas.slice(0, 3).map((em) => (
                          <img
                            key={em.key}
                            src={em.iconUrl}
                            alt={em.label}
                            className="w-3 h-3 object-contain"
                          />
                        ))}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{char.name}</p>
                      <p
                        className={`text-[10px] truncate font-mono tabular-nums ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {scopedSingleForm
                          ? `${ELEMENT_META[scopedSingleForm.elementKey].label} · ${
                              COMBAT_ROLE_META[
                                resolveMainFormCombatRoleKey(scopedSingleForm, char)
                              ].label
                            }`
                          : `${cardElementMetas.map((m) => m.label).join(' · ')} · ${char.rarity}★`}
                        {cardVersionTag ? ` · v${cardVersionTag}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {pagedDirectory.totalPages > 1 && (
              <PaginationBar
                currentPage={pagedDirectory.page}
                totalPages={pagedDirectory.totalPages}
                totalItems={pagedDirectory.totalItems}
                startIndex={pagedDirectory.startIndex}
                endIndex={pagedDirectory.endIndex}
                itemLabel="nhân vật"
                onPageChange={setRosterPage}
                testIdPrefix="char-roster"
              />
            )}
          </div>
        )}
      </div>

      {/* Empty State or Full-Width Wiki Character Article */}
      {filteredCharacters.length === 0 || !activeCharacter || !activeDisplay ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
          <p className="text-base font-bold text-slate-800">
            Không tìm thấy nhân vật phù hợp
          </p>
          <p className="text-sm text-slate-500">
            Thử đổi bộ lọc Hệ, Quốc gia, Phe phái hoặc từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <article
          data-testid={`char-dossier-${activeCharacter.name}`}
          className="space-y-6"
        >
          {/* Wiki Hero Sheet: Full-Width Showcase (Left) + Structured Wiki Infobox (Right) */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12">
            {/* Left 7 cols: Main Visual Stage (Portrait / Form / Duo / Ảnh E6) */}
            <div
              className="lg:col-span-7 bg-white lg:border-r border-b lg:border-b-0 border-slate-200 flex flex-col justify-between"
              onDragOver={
                activeDisplay.characterKind === 'duo'
                  ? (e) => {
                      e.preventDefault();
                      setIsDraggingDuoStage(true);
                    }
                  : undefined
              }
              onDragLeave={
                activeDisplay.characterKind === 'duo'
                  ? () => setIsDraggingDuoStage(false)
                  : undefined
              }
              onDrop={activeDisplay.characterKind === 'duo' ? handleDuoDrop : undefined}
              onPaste={activeDisplay.characterKind === 'duo' ? handleDuoPaste : undefined}
              tabIndex={activeDisplay.characterKind === 'duo' ? 0 : undefined}
            >
              {/* Top Stage Controls Bar */}
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/75">
                {activeDisplay.characterKind === 'duo' ? (
                  <div
                    className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70"
                    role="tablist"
                    aria-label="Chế độ xem nhân vật 2 trong 1"
                  >
                    {(
                      [
                        { id: 'duo', label: 'Song Hành (2in1)' },
                        {
                          id: 'partner0',
                          label: `${activeDuoPartners[0]?.name || 'Lonny'} · ${
                            ELEMENT_META[activeDuoPartners[0]?.elementKey || 'ice'].label
                          }`,
                        },
                        {
                          id: 'partner1',
                          label: `${activeDuoPartners[1]?.name || 'Manday'} · ${
                            ELEMENT_META[activeDuoPartners[1]?.elementKey || 'lightning'].label
                          }`,
                        },
                        { id: 'e6', label: 'Ảnh E6' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={duoStageView === tab.id}
                        data-testid={`duo-tab-${tab.id}`}
                        onClick={() => setDuoStageView(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                          duoStageView === tab.id
                            ? tab.id === 'e6'
                              ? 'bg-amber-400 text-slate-950 shadow-xs'
                              : 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.id === 'e6' && <Sparkles className="w-3.5 h-3.5" />}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70"
                    role="tablist"
                    aria-label="Chế độ xem minh họa nhân vật"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={artMode === 'portrait'}
                      data-testid="char-art-tab-portrait"
                      onClick={() => setArtMode('portrait')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        artMode === 'portrait'
                          ? 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Ảnh Nhân Vật
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={artMode === 'e6'}
                      data-testid="char-art-tab-e6"
                      onClick={() => setArtMode('e6')}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        artMode === 'e6'
                          ? 'bg-amber-400 text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Ảnh E6 · Tinh Hồn 6
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  {filteredCharacters.length > 1 && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStepCharacter(-1)}
                        aria-label="Nhân vật trước"
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepCharacter(1)}
                        aria-label="Nhân vật tiếp theo"
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {(() => {
                    const zoomTarget =
                      activeDisplay.characterKind === 'duo'
                        ? duoStageView === 'duo'
                          ? activeCharacter.avatarUrl.trim()
                          : duoStageView === 'partner0'
                            ? activeDuoPartners[0]?.avatarUrl?.trim() || ''
                            : duoStageView === 'partner1'
                              ? activeDuoPartners[1]?.avatarUrl?.trim() || ''
                              : (activeCharacter.e6ImageUrl || '').trim()
                        : artMode === 'e6'
                          ? effectiveE6Url
                          : effectivePortraitUrl;
                    return zoomTarget ? (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomImage({
                            src: zoomTarget,
                            caption: `${activeCharacter.name}${
                              activeForm ? ` — ${activeForm.formName}` : ''
                            }`,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Phóng to
                      </button>
                    ) : null;
                  })()}
                </div>
              </div>

              {/* Main Protagonist Form Switcher Strip */}
              {activeDisplay.characterKind === 'protagonist' && activeForms.length > 0 && (() => {
                const visibleFormEntries =
                  hasScopedFormFilter && matchingFormIndices.length > 0
                    ? matchingFormIndices.map((idx) => ({ form: activeForms[idx], idx }))
                    : activeForms.map((form, idx) => ({ form, idx }));
                return (
                  <div
                    data-testid="main-form-switcher"
                    className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center gap-1.5"
                  >
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      {hasScopedFormFilter && visibleFormEntries.length < activeForms.length
                        ? 'Form khớp bộ lọc:'
                        : 'Chuyển Form Hệ:'}
                    </span>
                    {visibleFormEntries.map(({ form, idx }) => {
                      if (!form) return null;
                      const fEl = ELEMENT_META[form.elementKey];
                      const fRole =
                        COMBAT_ROLE_META[
                          resolveMainFormCombatRoleKey(form, activeCharacter)
                        ];
                      const selected = activeForm?.id === form.id;
                      return (
                        <button
                          key={form.id}
                          type="button"
                          data-testid={`main-form-tab-${idx}`}
                          onClick={() => setActiveFormIndex(idx)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors duration-75 ${
                            selected
                              ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <img
                            src={fEl.iconUrl}
                            alt={fEl.label}
                            className="w-3.5 h-3.5 object-contain shrink-0"
                          />
                          <span>{form.formName || `Hệ ${fEl.label}`}</span>
                          <img
                            src={fRole.iconUrl}
                            alt={fRole.label}
                            className="w-3.5 h-3.5 object-contain rounded p-0.5 shrink-0 bg-slate-100"
                          />
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Generous Artwork Stage */}
              <div
                className={`relative flex-1 min-h-[320px] sm:min-h-[420px] bg-white flex items-center justify-center p-4 sm:p-6 transition-colors ${
                  isDraggingDuoStage ? 'bg-violet-50 ring-2 ring-inset ring-amber-400' : ''
                }`}
              >
                {activeDisplay.characterKind === 'duo' ? (
                  duoStageView === 'duo' ? (
                    activeCharacter.avatarUrl.trim() ? (
                      <div className="relative w-full flex flex-col items-center gap-3">
                        <img
                          data-testid="duo-cover-img"
                          src={activeCharacter.avatarUrl}
                          alt={activeCharacter.name}
                          referrerPolicy="no-referrer"
                          className="max-h-[420px] w-full object-contain rounded-xl"
                        />
                        {(activeDuoPartners[0]?.avatarUrl || activeDuoPartners[1]?.avatarUrl) && (
                          <div className="flex items-center gap-3 pt-1">
                            {activeDuoPartners.map((partner, pIdx) =>
                              partner.avatarUrl ? (
                                <button
                                  key={partner.name}
                                  type="button"
                                  onClick={() =>
                                    setDuoStageView(pIdx === 0 ? 'partner0' : 'partner1')
                                  }
                                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs text-slate-800"
                                >
                                  <img
                                    src={partner.avatarUrl}
                                    alt={partner.name}
                                    className="w-6 h-6 rounded-md object-cover object-top"
                                  />
                                  <img
                                    src={ELEMENT_META[partner.elementKey].iconUrl}
                                    alt={ELEMENT_META[partner.elementKey].label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                  <span className="font-semibold">{partner.name}</span>
                                </button>
                              ) : null
                            )}
                          </div>
                        )}
                      </div>
                    ) : activeDuoPartners.some((p) => Boolean(p.avatarUrl?.trim())) ? (
                      <div
                        data-testid="duo-split-stage"
                        className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch"
                      >
                        {activeDuoPartners.map((partner, pIdx) => {
                          const pEl = ELEMENT_META[partner.elementKey];
                          return (
                            <div
                              key={partner.name}
                              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col items-center justify-between gap-2.5"
                            >
                              <div className="w-full flex items-center justify-between text-xs text-slate-900">
                                <span className="font-bold">{partner.name}</span>
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <img
                                    src={pEl.iconUrl}
                                    alt={pEl.label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                  {pEl.label}
                                </span>
                              </div>
                              {partner.avatarUrl ? (
                                <img
                                  src={partner.avatarUrl}
                                  alt={partner.name}
                                  className="max-h-[300px] w-full object-contain rounded-lg bg-white"
                                />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDuoStageView(pIdx === 0 ? 'partner0' : 'partner1');
                                    duoFileInputRef.current?.click();
                                  }}
                                  className="h-52 w-full rounded-lg border border-dashed border-slate-300 bg-white hover:border-amber-400 flex flex-col items-center justify-center gap-2 text-xs text-slate-600"
                                >
                                  <ImagePlus className="w-6 h-6 text-amber-500" />
                                  <span>Tải ảnh riêng {partner.name}</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        data-testid="duo-empty-stage"
                        className="text-center py-8 px-6 max-w-md space-y-3"
                      >
                        <div className="flex items-center justify-center gap-3">
                          {activeDuoPartners.map((partner) => {
                            const pEl = ELEMENT_META[partner.elementKey];
                            return (
                              <div
                                key={partner.name}
                                className="w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-1"
                              >
                                <img
                                  src={pEl.iconUrl}
                                  alt={pEl.label}
                                  className="w-6 h-6 object-contain"
                                />
                                <span className="text-[11px] font-bold text-slate-800">
                                  {partner.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <h4 className="font-display text-lg font-bold text-slate-900">
                          Lonny &amp; Manday · 2 Trong 1 (Summoner)
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Kéo thả ảnh vào khung này, bấm Ctrl+V dán trực tiếp hoặc chọn ảnh Song Hành, ảnh riêng Lonny / Manday ở thanh bên dưới — không cần mở Admin.
                        </p>
                        <button
                          type="button"
                          onClick={() => duoFileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Chọn ảnh Song Hành (2in1)
                        </button>
                      </div>
                    )
                  ) : duoStageView === 'partner0' || duoStageView === 'partner1' ? (
                    (() => {
                      const pIdx = duoStageView === 'partner0' ? 0 : 1;
                      const partner = activeDuoPartners[pIdx];
                      const pEl = ELEMENT_META[partner?.elementKey || 'ice'];
                      return partner?.avatarUrl ? (
                        <img
                          data-testid={`duo-${duoStageView}-img`}
                          src={partner.avatarUrl}
                          alt={partner.name}
                          referrerPolicy="no-referrer"
                          className="max-h-[440px] w-full object-contain rounded-xl"
                        />
                      ) : (
                        <div className="text-center py-8 px-6 max-w-md space-y-3">
                          <img
                            src={pEl.iconUrl}
                            alt={pEl.label}
                            className="w-12 h-12 object-contain mx-auto"
                          />
                          <h4 className="text-base font-bold text-slate-900">
                            Chưa có ảnh riêng của {partner?.name} (Hệ {pEl.label})
                          </h4>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            Kéo thả ảnh, dán Ctrl+V hoặc chọn tệp ảnh riêng cho {partner?.name}.
                          </p>
                          <button
                            type="button"
                            onClick={() => duoFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 px-4 py-2 text-xs font-bold"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            Tải ảnh {partner?.name}
                          </button>
                        </div>
                      );
                    })()
                  ) : activeCharacter.e6ImageUrl?.trim() ? (
                    <img
                      data-testid="char-e6-preview-img"
                      src={activeCharacter.e6ImageUrl}
                      alt={`Ảnh E6 của ${activeCharacter.name}`}
                      referrerPolicy="no-referrer"
                      className="max-h-[460px] w-full object-contain rounded-xl"
                    />
                  ) : (
                    <div
                      data-testid="char-e6-empty-state"
                      className="text-center py-10 px-6 max-w-md space-y-3"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        Chưa có Ảnh E6 cho {activeCharacter.name}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Kéo thả ảnh, nhấn Ctrl+V hoặc chọn ảnh E6 trực tiếp ngay tại thanh bên dưới.
                      </p>
                      <button
                        type="button"
                        onClick={() => duoFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        Tải Ảnh E6 ngay
                      </button>
                    </div>
                  )
                ) : artMode === 'e6' ? (
                  effectiveE6Url ? (
                    <img
                      data-testid="char-e6-preview-img"
                      src={effectiveE6Url}
                      alt={`Ảnh E6 của ${activeCharacter.name}`}
                      referrerPolicy="no-referrer"
                      className="max-h-[460px] w-full object-contain rounded-xl"
                    />
                  ) : (
                    <div
                      data-testid="char-e6-empty-state"
                      className="text-center py-10 px-6 max-w-md space-y-3"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
                        <Sparkles className="w-6 h-6" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900">
                        Chưa có Ảnh E6 cho {activeForm ? activeForm.formName : activeCharacter.name}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Bạn có thể kéo thả, dán Ctrl+V hoặc tải lên Ảnh E6 trực tiếp trong mục Quản Trị Studio.
                      </p>
                      <button
                        type="button"
                        onClick={() => onEditInAdmin(activeCharacter.name)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Thêm Ảnh E6 ngay
                      </button>
                    </div>
                  )
                ) : effectivePortraitUrl ? (
                  <img
                    data-testid="char-portrait-preview-img"
                    src={effectivePortraitUrl}
                    alt={`Ảnh nhân vật ${activeForm ? activeForm.formName : activeCharacter.name}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[440px] w-full object-contain rounded-xl"
                  />
                ) : (
                  <div className="text-center py-10 px-6 max-w-md space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 mx-auto flex items-center justify-center font-display text-xl font-bold">
                      {activeCharacter.name.slice(0, 2).toUpperCase()}
                    </div>
                    <h4 className="text-base font-bold text-slate-900">
                      Chưa có ảnh minh họa cho {activeForm ? activeForm.formName : activeCharacter.name}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Hãy vào Quản Trị Studio để kéo thả, dán hoặc chọn ảnh cho Form này.
                    </p>
                    <button
                      type="button"
                      onClick={() => onEditInAdmin(activeCharacter.name)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Tải ảnh ngay
                    </button>
                  </div>
                )}
              </div>

              {/* Direct Inline Photo Bar for Lonny & Manday (No Admin Needed) */}
              {activeDisplay.characterKind === 'duo' && onSaveCharacter && (
                <div
                  data-testid="duo-direct-upload-panel"
                  className="px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50/80 space-y-2"
                >
                  <input
                    ref={duoFileInputRef}
                    data-testid="duo-file-input"
                    type="file"
                    accept="image/*"
                    onChange={handleDuoFilePick}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-slate-600">
                      <ClipboardPaste className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        Đang chọn:{' '}
                        <strong className="text-slate-900">
                          {duoStageView === 'duo'
                            ? 'Ảnh Song Hành (2in1)'
                            : duoStageView === 'partner0'
                              ? `Ảnh ${activeDuoPartners[0]?.name || 'Lonny'}`
                              : duoStageView === 'partner1'
                                ? `Ảnh ${activeDuoPartners[1]?.name || 'Manday'}`
                                : 'Ảnh E6'}
                        </strong>{' '}
                        · Kéo thả / Ctrl+V vào khung trên hoặc chọn ảnh
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid="duo-file-upload-btn"
                        onClick={() => duoFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-400 hover:bg-amber-300 px-2.5 py-1.5 text-xs font-bold text-slate-950"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        Chọn tệp ảnh
                      </button>
                      {(duoStageView === 'duo'
                        ? Boolean(activeCharacter.avatarUrl.trim())
                        : duoStageView === 'partner0'
                          ? Boolean(activeDuoPartners[0]?.avatarUrl?.trim())
                          : duoStageView === 'partner1'
                            ? Boolean(activeDuoPartners[1]?.avatarUrl?.trim())
                            : Boolean(activeCharacter.e6ImageUrl?.trim())) && (
                        <button
                          type="button"
                          onClick={() => saveDuoImageSlot(duoStageView, '')}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 text-xs font-semibold text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      data-testid="duo-url-input"
                      aria-label="Dán đường dẫn ảnh cho Lonny & Manday"
                      value={duoUrlDraft}
                      onChange={(e) => setDuoUrlDraft(e.target.value)}
                      placeholder="Hoặc dán URL ảnh (https://... hoặc /assets/...) vào đây..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      data-testid="duo-url-save-btn"
                      onClick={() => {
                        if (!duoUrlDraft.trim()) return;
                        saveDuoImageSlot(duoStageView, duoUrlDraft);
                        setDuoUrlDraft('');
                      }}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white whitespace-nowrap shrink-0"
                    >
                      Lưu URL ảnh
                    </button>
                  </div>
                  {duoUploadFeedback && (
                    <p
                      data-testid="duo-upload-feedback"
                      className="text-[11px] font-semibold text-emerald-700"
                    >
                      {duoUploadFeedback}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Right 5 cols: Wiki Infobox Sidebar */}
            <div className="lg:col-span-5 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between">
              <div>
                {/* Infobox Title Header */}
                {(() => {
                  const headerElKey = effectiveElementMeta?.key || activeDisplay.elementKey;
                  const headerTheme = getElementKitTheme(headerElKey);
                  const isIceHeader = headerElKey === 'ice';
                  const isDuoHeader = activeDisplay.characterKind === 'duo';
                  const iconUrl =
                    effectiveElementMeta?.iconUrl || activeDisplay.elementMeta.iconUrl;
                  const iconLabel =
                    effectiveElementMeta?.label || activeDisplay.elementMeta.label;
                  return (
                    <div
                      data-testid="char-dossier-header"
                      data-header-element={headerElKey}
                      className={`relative overflow-hidden ${
                        isDuoHeader
                          ? 'bg-gradient-to-br from-white via-indigo-50/65 to-violet-200/85 border-indigo-200/80'
                          : `${headerTheme.dossierHeaderGradient} ${headerTheme.dossierBorderClass}`
                      } text-slate-900 p-5 sm:p-6 space-y-3 border-b`}
                    >
                      {/* Subtle nested element emblem watermark in bottom-right corner */}
                      {!isDuoHeader && (
                        <img
                          src={iconUrl}
                          alt=""
                          aria-hidden="true"
                          className={`pointer-events-none select-none absolute -right-4 -bottom-4 w-28 h-28 object-contain ${
                            isIceHeader ? 'opacity-[0.18] drop-shadow-sm' : 'opacity-[0.14]'
                          }`}
                        />
                      )}

                      <div className="relative z-10 flex items-start justify-between gap-3">
                        {/* Name & Subtitle First (Left) */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              data-testid="char-dossier-name"
                              className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight"
                            >
                              {activeCharacter.name}
                            </h3>
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100/95 border border-amber-300/90 px-2 py-0.5 text-xs font-bold text-amber-800 shadow-xs">
                              {activeCharacter.rarity}★
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            </span>
                          </div>
                          <p
                            className={`text-xs sm:text-sm font-medium mt-0.5 ${
                              isDuoHeader ? 'text-indigo-700' : headerTheme.accentTextClass
                            }`}
                          >
                            {activeForm
                              ? `${activeForm.formName} · ${activeCharacter.title}`
                              : activeCharacter.title}
                          </p>
                        </div>

                        {/* Element Icon Nested Inside Right Side */}
                        <div
                          className={`min-w-12 h-12 rounded-xl border shadow-xs flex items-center justify-center gap-1 p-2 shrink-0 ${
                            isDuoHeader
                              ? 'bg-white/85 border-indigo-200/80'
                              : isIceHeader
                                ? 'bg-sky-500/90 border-sky-300/90'
                                : 'bg-white/80 border-white/90'
                          }`}
                        >
                          {isDuoHeader ? (
                            activeDuoPartners.map((p) => (
                              <img
                                key={p.name}
                                src={ELEMENT_META[p.elementKey].iconUrl}
                                alt={ELEMENT_META[p.elementKey].label}
                                className="w-6 h-6 object-contain"
                              />
                            ))
                          ) : (
                            <img
                              src={iconUrl}
                              alt={iconLabel}
                              className={`w-8 h-8 object-contain ${
                                isIceHeader
                                  ? 'drop-shadow-[0_1px_2px_rgba(12,74,110,0.4)]'
                                  : ''
                              }`}
                            />
                          )}
                        </div>
                      </div>

                      <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {isDuoHeader ? (
                          activeDuoPartners.map((p) => {
                            const pIce = p.elementKey === 'ice';
                            return (
                              <span
                                key={p.name}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold shadow-2xs backdrop-blur-xs ${headerTheme.dossierBadgeClass}`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-full inline-flex items-center justify-center p-0.5 shrink-0 ${
                                    pIce ? 'bg-sky-500' : ''
                                  }`}
                                >
                                  <img
                                    src={ELEMENT_META[p.elementKey].iconUrl}
                                    alt={ELEMENT_META[p.elementKey].label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                </span>
                                <span>
                                  {p.name} ({ELEMENT_META[p.elementKey].label})
                                </span>
                              </span>
                            );
                          })
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold shadow-2xs backdrop-blur-xs ${headerTheme.dossierBadgeClass}`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0 ${
                                isIceHeader ? 'bg-sky-500 p-0.5' : ''
                              }`}
                            >
                              <img
                                src={iconUrl}
                                alt={iconLabel}
                                className="w-3.5 h-3.5 object-contain"
                              />
                            </span>
                            <span>Hệ {iconLabel}</span>
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold shadow-2xs backdrop-blur-xs ${headerTheme.dossierBadgeClass}`}
                        >
                          <span className="w-4 h-4 rounded bg-slate-100 border border-slate-200 inline-flex items-center justify-center p-0.5 shrink-0">
                            <img
                              src={
                                effectiveCombatRoleMeta?.iconUrl ||
                                activeDisplay.combatRoleMeta.iconUrl
                              }
                              alt={
                                effectiveCombatRoleMeta?.label ||
                                activeDisplay.combatRoleMeta.label
                              }
                              className="w-3 h-3 object-contain"
                            />
                          </span>
                          <span>
                            {effectiveCombatRoleMeta?.label ||
                              activeDisplay.combatRoleMeta.label}
                          </span>
                        </span>
                        {activeVersionTag && (
                          <span
                            data-testid="char-hero-version-label"
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono tabular-nums font-semibold shadow-2xs backdrop-blur-xs ${headerTheme.dossierAccentBadgeClass}`}
                          >
                            Phiên bản {activeVersionTag}
                          </span>
                        )}
                        {effectiveHasE6 && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold shadow-2xs backdrop-blur-xs ${headerTheme.dossierAccentBadgeClass}`}
                          >
                            <Sparkles className="w-3 h-3 text-amber-600" /> Có Ảnh E6
                          </span>
                        )}
                        {totalBondCount > 0 && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium font-mono tabular-nums shadow-2xs backdrop-blur-xs ${headerTheme.dossierBadgeClass}`}
                          >
                            {totalBondCount} Bond
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Inline 2-Element Configurator for Lonny & Manday (No Admin Required) */}
                {activeDisplay.characterKind === 'duo' && onSaveCharacter && (
                  <div
                    data-testid="duo-elements-config"
                    className="p-4 sm:px-5 bg-slate-50 border-b border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Thiết Lập 2 Hệ Riêng · Lonny &amp; Manday
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Đổi trực tiếp, tự động lưu
                      </span>
                    </div>
                    {activeDuoPartners.map((partner, pIdx) => {
                      const idx = pIdx === 0 ? 0 : 1;
                      const pEl = ELEMENT_META[partner.elementKey];
                      return (
                        <div key={partner.name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800">
                              {partner.name}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                              <img
                                src={pEl.iconUrl}
                                alt={pEl.label}
                                className="w-3.5 h-3.5 object-contain"
                              />
                              Hệ {pEl.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {ELEMENT_LIST.map((el) => {
                              const active = partner.elementKey === el.key;
                              return (
                                <button
                                  key={el.key}
                                  type="button"
                                  data-testid={`duo-p${idx}-el-${el.key}`}
                                  onClick={() => handleSaveDuoPartnerElement(idx, el.key)}
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                                    active
                                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                                  }`}
                                >
                                  <img
                                    src={el.iconUrl}
                                    alt={el.label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                  <span>{el.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Structured Wiki Infobox Rows */}
                <div className="divide-y divide-slate-100">
                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <img
                        src={
                          effectiveElementMeta?.iconUrl ||
                          activeDisplay.elementMeta.iconUrl
                        }
                        alt={
                          effectiveElementMeta?.label ||
                          activeDisplay.elementMeta.label
                        }
                        className="w-4 h-4 object-contain"
                      />
                      Hệ
                    </span>
                    <span
                      data-testid="char-attr-element"
                      className="text-sm font-bold text-slate-900 text-right truncate"
                    >
                      {activeDisplay.characterKind === 'duo'
                        ? activeDuoPartners
                            .map((p) => `${p.name}: ${ELEMENT_META[p.elementKey].label}`)
                            .join(' · ')
                        : activeForm
                          ? activeForm.elementLabel || ELEMENT_META[activeForm.elementKey].label
                          : activeCharacter.element || activeDisplay.elementMeta.label}
                    </span>
                  </div>

                  {!hasScopedFormFilter &&
                    activeDisplay.characterKind === 'protagonist' &&
                    activeDisplay.allElementMetas.length > 1 && (
                      <div className="px-5 py-2.5 flex items-center justify-between gap-3 bg-slate-50/70">
                        <span className="text-xs font-semibold text-slate-500 shrink-0">
                          Các hệ đã mở ({activeForms.length})
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {activeDisplay.allElementMetas.map((em) => (
                            <span
                              key={em.key}
                              className="inline-flex items-center gap-1 text-xs font-bold text-slate-800"
                            >
                              <img
                                src={em.iconUrl}
                                alt={em.label}
                                className="w-3.5 h-3.5 object-contain"
                              />
                              {em.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <img
                        data-testid="char-attr-role-icon"
                        src={
                          effectiveCombatRoleMeta?.iconUrl ||
                          activeDisplay.combatRoleMeta.iconUrl
                        }
                        alt={
                          effectiveCombatRoleMeta?.label ||
                          activeDisplay.combatRoleMeta.label
                        }
                        className="w-4 h-4 object-contain"
                      />
                      Vai trò
                    </span>
                    <span
                      data-testid="char-attr-role"
                      className="text-sm font-bold text-slate-900 text-right truncate"
                    >
                      {(() => {
                        const baseRole =
                          effectiveCombatRoleMeta?.label ||
                          activeDisplay.combatRoleMeta.label;
                        const subRole = (
                          activeForm
                            ? activeForm.roleLabel || effectiveCombatRoleMeta?.sublabel || ''
                            : activeCharacter.role || ''
                        ).trim();
                        if (!subRole) return baseRole;
                        if (subRole.toLowerCase().startsWith(baseRole.toLowerCase())) {
                          return subRole;
                        }
                        return `${baseRole} · ${subRole}`;
                      })()}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <Flag className="w-4 h-4 text-indigo-600" />
                      Phe phái
                    </span>
                    <span
                      data-testid="char-attr-faction"
                      className="text-sm font-bold text-slate-900 text-right truncate"
                    >
                      {activeCharacter.faction || 'Chưa cập nhật'}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <Globe2 className="w-4 h-4 text-emerald-600" />
                      Quốc gia
                    </span>
                    <span
                      data-testid="char-attr-nation"
                      className="text-sm font-bold text-slate-900 text-right truncate"
                    >
                      {activeDisplay.nation}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <UserCheck className="w-4 h-4 text-purple-600" />
                      Chủng loại
                    </span>
                    <span
                      data-testid="char-attr-species"
                      className="text-sm font-bold text-slate-900 text-right truncate"
                    >
                      {activeDisplay.species}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <Layers className="w-4 h-4 text-amber-600" />
                      Phiên bản ra mắt
                    </span>
                    <span
                      data-testid="char-attr-version"
                      className="text-sm font-mono font-bold text-slate-900 tabular-nums text-right truncate"
                    >
                      {activeVersionTag ? `v${activeVersionTag}` : 'Chưa cập nhật'}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <Mic className="w-4 h-4 text-rose-600" />
                      Lồng tiếng (CV)
                    </span>
                    <span className="text-sm font-bold text-slate-900 text-right truncate">
                      {activeCharacter.cv || 'Đang cập nhật'}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 shrink-0">
                      <Calendar className="w-4 h-4 text-amber-600" />
                      Sinh nhật
                    </span>
                    <span className="text-sm font-bold text-slate-900 text-right truncate">
                      {activeCharacter.birthday || '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Infobox Action Footer */}
              <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  data-testid="char-edit-in-admin-btn"
                  onClick={() => onEditInAdmin(activeCharacter.name)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Chỉnh sửa nhân vật &amp; Bond ở Admin
                </button>
              </div>
            </div>
          </div>

          {/* Nanoka-inspired Compact Kit, Recommended Odoramenta & Recommended Teams */}
          <CharacterKitSection
            character={activeCharacter}
            characters={characters}
            weapons={weapons}
            teams={activeTeams}
            onSelectCharacter={handleSelectCharacter}
            onOpenWeaponInArmory={onOpenWeaponInArmory}
            onOpenArmoryTab={onOpenArmoryTab}
            onEditInAdmin={onEditInAdmin}
          />

          {/* Wiki Body: Tiểu sử + Mối Quan Hệ (Bond) + Trang Phục Liên Kết */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Tiểu sử */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-xs">
              <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                Tiểu Sử &amp; Bối Cảnh
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {activeCharacter.bio || 'Chưa có mô tả chi tiết cho nhân vật này.'}
              </p>
              {activeForm?.note && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1">
                  <p className="text-xs font-bold text-amber-950">
                    Ghi chú Form: {activeForm.formName}
                  </p>
                  <p className="text-xs text-slate-700 leading-relaxed">{activeForm.note}</p>
                </div>
              )}
              {activeDisplay.characterKind === 'duo' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {activeDuoPartners.map((p) => {
                    const pEl = ELEMENT_META[p.elementKey];
                    return (
                      <div
                        key={p.name}
                        className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{p.name}</span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                            <img
                              src={pEl.iconUrl}
                              alt={pEl.label}
                              className="w-3.5 h-3.5 object-contain"
                            />
                            {pEl.label}
                          </span>
                        </div>
                        {p.note && (
                          <p className="text-[11px] text-slate-600 leading-relaxed">{p.note}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Mối Quan Hệ / Bond Nhân Vật */}
            <div
              data-testid="char-bonds-section"
              className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-rose-500" />
                    Mối Quan Hệ &amp; Bond Nhân Vật ({totalBondCount})
                  </h4>
                  <p className="text-xs text-slate-500">
                    Bấm vào nhân vật liên kết để mở trang Wiki của họ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditInAdmin(activeCharacter.name)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <Edit3 className="w-3 h-3" />
                  Chỉnh sửa Bond
                </button>
              </div>

              {totalBondCount === 0 ? (
                <div
                  data-testid="char-bonds-empty"
                  className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-2"
                >
                  <p className="text-xs font-semibold text-slate-600">
                    Chưa có mối quan hệ (Bond) nào được ghi nhận cho {activeCharacter.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onEditInAdmin(activeCharacter.name)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Thêm Bond ở Admin
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeBonds.direct.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeBonds.direct.map((bond, idx) => {
                        const target = bond.targetCharacter;
                        const targetDisp = target ? resolveCharacterDisplay(target) : null;
                        const badgeClass = getBondBadgeStyle(bond.relation);
                        return target ? (
                          <button
                            key={`${bond.targetName}-${idx}`}
                            type="button"
                            data-testid={`char-bond-card-${bond.targetName}`}
                            onClick={() => handleSelectCharacter(target.name)}
                            className="group text-left rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 hover:shadow-xs p-3.5 flex items-start gap-3 transition-all"
                          >
                            <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 shrink-0 flex items-center justify-center">
                              {resolveCharacterPrimaryPortrait(target) ? (
                                <img
                                  src={resolveCharacterPrimaryPortrait(target)}
                                  alt={target.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-top bg-white"
                                />
                              ) : (
                                <span className="font-display text-sm font-bold text-amber-300">
                                  {target.name.slice(0, 2).toUpperCase()}
                                </span>
                              )}
                              {targetDisp && (
                                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-tl-md bg-white border-t border-l border-slate-200 flex items-center justify-center p-0.5">
                                  <img
                                    src={targetDisp.elementMeta.iconUrl}
                                    alt={targetDisp.elementMeta.label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                </span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-slate-900 truncate group-hover:underline">
                                  {target.name}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-900 shrink-0" />
                              </div>
                              <span
                                className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${badgeClass}`}
                              >
                                {bond.relation}
                              </span>
                              {bond.note && (
                                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                                  {bond.note}
                                </p>
                              )}
                            </div>
                          </button>
                        ) : (
                          <div
                            key={`${bond.targetName}-${idx}`}
                            data-testid={`char-bond-card-${bond.targetName}`}
                            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex items-start gap-3"
                          >
                            <div className="w-12 h-12 rounded-xl bg-slate-900 text-amber-300 font-display font-bold text-lg flex items-center justify-center shrink-0">
                              {bond.targetName.slice(0, 1).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {bond.targetName}
                              </p>
                              <span
                                className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${badgeClass}`}
                              >
                                {bond.relation}
                              </span>
                              {bond.note && (
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {bond.note}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeBonds.incoming.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Liên kết từ hồ sơ khác
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeBonds.incoming.map((inc, idx) => (
                          <button
                            key={`${inc.targetName}-inc-${idx}`}
                            type="button"
                            onClick={() =>
                              inc.targetCharacter &&
                              handleSelectCharacter(inc.targetCharacter.name)
                            }
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white px-3 py-1.5 text-xs transition-colors"
                          >
                            {inc.targetCharacter && resolveCharacterPrimaryPortrait(inc.targetCharacter) && (
                              <img
                                src={resolveCharacterPrimaryPortrait(inc.targetCharacter)}
                                alt={inc.targetName}
                                referrerPolicy="no-referrer"
                                className="w-5 h-5 rounded-md object-cover object-top"
                              />
                            )}
                            <span className="font-bold text-slate-900">{inc.targetName}</span>
                            <span className="text-slate-500">({inc.relation})</span>
                            <ArrowUpRight className="w-3 h-3 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Linked Skins Section (Full Width Wiki Grid) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" />
                  Trang Phục Của {activeCharacter.name} ({linkedSkins.length})
                </h4>
                <p className="text-xs text-slate-500">
                  Bấm vào trang phục để xem chi tiết, mua hoặc quay Gacha
                </p>
              </div>
              {linkedSkins.length > 0 && (
                <button
                  type="button"
                  onClick={() => onViewSkinsForCharacter(activeCharacter.name)}
                  className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Mở trong Kho Trang Phục
                </button>
              )}
            </div>

            {linkedSkins.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                Nhân vật này chưa có trang phục nào trong Kho Trang Phục.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {linkedSkins.map((skin) => {
                  const owned = ownedSkinIds.includes(skin.id);
                  const currency = CURRENCY_META[skin.priceCurrency];
                  const isGacha = skin.acquisitionType === 'gacha';
                  const isFree = isFreeSkin(skin);
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => onSelectSkin(skin)}
                      className="group text-left rounded-xl border border-slate-200 bg-white overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="aspect-[4/3] w-full bg-slate-50 border-b border-slate-100 flex items-center justify-center p-2.5 overflow-hidden">
                        <img
                          src={skin.imageUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform"
                        />
                      </div>
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-500 truncate">{skin.theme}</span>
                          <span
                            className={`font-bold shrink-0 ${
                              isCrystalSkin(skin)
                                ? 'text-indigo-600'
                                : skin.tier === 5
                                  ? 'text-amber-600'
                                  : 'text-purple-700'
                            }`}
                          >
                            {formatSkinTierLabel(skin.tier)}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {skin.name}
                        </p>
                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                          <span className="font-mono font-semibold text-slate-700">
                            {isGacha
                              ? `${skin.gachaPointCost ?? 999} Huy Hiệu`
                              : isFree
                                ? 'Miễn Phí'
                                : `${skin.priceAmount.toLocaleString('vi-VN')} ${currency.shortName}`}
                          </span>
                          {owned && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <Check className="w-3 h-3" />
                              Đã có
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </article>
      )}

      {/* Fullscreen Zoom Modal for Character Portrait / E6 Illustration */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomImage.caption}
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-w-5xl w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomImage(null)}
              aria-label="Đóng ảnh phóng to"
              className="self-end w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomImage.src}
              alt={zoomImage.caption}
              className="max-h-[82vh] w-full object-contain rounded-2xl"
            />
            <p className="text-xs font-semibold text-slate-200">{zoomImage.caption}</p>
          </div>
        </div>
      )}
    </section>
  );
};
