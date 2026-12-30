import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  HelpCircle,
  Lock,
  Package,
  Plus,
  Search,
  Sparkles,
  Swords,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BattlePassRewardItem,
  BattlePassSeason,
  BattlePassUserState,
  CharacterProfile,
  Skin,
  Wallet,
  WeaponProfile,
} from '../types';
import {
  BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS,
  BATTLE_PASS_DEFAULT_PLUS_PRICE,
  BATTLE_PASS_LEVEL_BUY_COST,
  BATTLE_PASS_MAX_LEVEL,
  BP_AURA_PRESETS,
  BP_ICON_URLS,
  BP_REWARD_META,
  computeBattlePassTotals,
  countClaimableBattlePassRewards,
  getOrCreateSeasonProgress,
  RESOURCE_CHEST_CHOICES,
  resolveFeaturedBattlePassSkin,
  resolveRewardIconUrl,
  ResourceChestChoiceId,
} from '../utils/battlePass';
import {
  CHEST_CHARACTER_ICON,
  CHEST_RESOURCE_ICON,
  CHEST_WEAPON_ICON,
} from '../data/seedData';
import { BattlePassBadge } from './BattlePassBadge';

interface BattlePassViewProps {
  seasons: BattlePassSeason[];
  activeSeasonId: string;
  onSelectSeason: (seasonId: string) => void;
  state: BattlePassUserState;
  wallet: Wallet;
  skins: Skin[];
  ownedSkinIds: string[];
  weapons: WeaponProfile[];
  characters: CharacterProfile[];
  isAdmin: boolean;
  onUnlockSeason: (season: BattlePassSeason, tier?: 'standard' | 'plus') => void;
  onClaimSlot: (season: BattlePassSeason, level: number, track: 'free' | 'paid') => void;
  onClaimAll: (season: BattlePassSeason) => void;
  onCompleteMission: (season: BattlePassSeason, missionId: string) => void;
  onBuyLevels: (season: BattlePassSeason, levelsCount: number) => void;
  onOpenOdoramentaChest: (weaponId: string) => void;
  onOpenWeaponChest: (rarity: 4 | 5, weaponId: string) => void;
  onOpenCharacterChest: (charName: string) => void;
  onOpenResourceChest: (choice: ResourceChestChoiceId) => void;
  onApplyEffectPack: (effectPackId: string, skinId: string) => void;
  onRemoveEffectPack: (skinId: string) => void;
  onOpenSkinDetail: (skin: Skin) => void;
  onOpenAdminBattlePass?: () => void;
}

type BpTab = 'rewards' | 'missions' | 'inventory';
type MissionFilter = 'weekly' | 'daily' | 'season' | 'all';

const RARITY_BOTTOM_BAR: Record<'gold' | 'purple' | 'blue' | 'slate', string> = {
  gold: 'bg-amber-400',
  purple: 'bg-violet-500',
  blue: 'bg-sky-500',
  slate: 'bg-slate-400',
};

const TIER_RANGES = Array.from({ length: 8 }, (_, idx) => ({
  index: idx,
  start: idx * 10 + 1,
  end: idx * 10 + 10,
  label: `Lv ${idx * 10 + 1}–${idx * 10 + 10}`,
}));

const TRACK_COL_WIDTH = 88;
const TRACK_COL_GAP = 8;
const TRACK_COL_STEP = TRACK_COL_WIDTH + TRACK_COL_GAP;
const MILESTONE_LEVELS = [30, 40, 50, 60, 70, 80];

const BasicSupplyEmblem: React.FC = () => (
  <svg
    viewBox="0 0 56 64"
    className="w-11 h-12 shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.22)]"
    aria-hidden="true"
  >
    <path
      d="M28 2 52 11v21c0 15.5-10.2 24.9-24 30C14.2 56.9 4 47.5 4 32V11L28 2Z"
      fill="#FFFFFF"
      stroke="#CBD5E1"
      strokeWidth="2"
    />
    <path
      d="M28 6.5 47.5 13.8v18c0 12.6-8.2 20.4-19.5 24.8C16.7 52.2 8.5 44.4 8.5 31.8v-18L28 6.5Z"
      fill="#18191D"
    />
    <path
      d="M28 15c-8.3 0-14 6.2-14 14.3 0 8.3 5.8 14.3 14.3 14.3 7.8 0 13.1-5.1 13.7-12.3v-3.7H27.4v5.6h7.4c-.9 2.9-3.3 4.8-6.5 4.8-4.7 0-7.7-3.4-7.7-8.7 0-5.2 3-8.7 7.6-8.7 2.8 0 4.9 1.2 6.1 3.2l5.2-3.4C37.2 17.4 33.2 15 28 15Z"
      fill="#F8FAFC"
    />
  </svg>
);

const PremiumSupplyEmblem: React.FC = () => (
  <svg
    viewBox="0 0 60 64"
    className="w-11 h-12 shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.3)]"
    aria-hidden="true"
  >
    <polygon
      points="30,2 56,17 56,47 30,62 4,47 4,17"
      fill="#FFFFFF"
      stroke="#CA8A04"
      strokeWidth="1.5"
    />
    <polygon
      points="30,7 51.5,19.5 51.5,44.5 30,57 8.5,44.5 8.5,19.5"
      fill="#18191D"
    />
    <polygon
      points="30,13.5 45.5,22.5 45.5,41.5 30,50.5 14.5,41.5 14.5,22.5"
      fill="#F5EC2B"
    />
    <path
      d="M21 25.5 30 20.3l9 5.2v13L30 43.7l-9-5.2v-13Z"
      fill="#18191D"
    />
    <path
      d="M26 28.5 30 26.2l4 2.3v5l-4 2.3-4-2.3v-5Z"
      fill="#F5EC2B"
    />
  </svg>
);

function formatCompact(num: number): string {
  if (num >= 10000) return `${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  return num.toLocaleString('vi-VN');
}

function getWeaponChestCandidates(
  weapons: WeaponProfile[],
  rarity: 4 | 5,
  poolIds?: string[]
): WeaponProfile[] {
  const byRarity = weapons.filter((w) => w.rarity === rarity);
  if (poolIds && poolIds.length > 0) {
    const picked = poolIds
      .map((id) => weapons.find((w) => w.id === id))
      .filter((w): w is WeaponProfile => Boolean(w));
    if (picked.length > 0) return picked.slice(0, 4);
  }
  return (byRarity.length > 0 ? byRarity : weapons).slice(0, 4);
}

export const BattlePassView: React.FC<BattlePassViewProps> = ({
  seasons,
  activeSeasonId,
  onSelectSeason,
  state,
  wallet,
  skins,
  ownedSkinIds,
  weapons,
  characters,
  isAdmin,
  onUnlockSeason,
  onClaimSlot,
  onClaimAll,
  onCompleteMission,
  onBuyLevels,
  onOpenOdoramentaChest,
  onOpenWeaponChest,
  onOpenCharacterChest,
  onOpenResourceChest,
  onApplyEffectPack,
  onRemoveEffectPack,
  onOpenSkinDetail,
  onOpenAdminBattlePass,
}) => {
  const [tab, setTab] = useState<BpTab>('rewards');
  const [missionFilter, setMissionFilter] = useState<MissionFilter>('weekly');
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showAllRewardsModal, setShowAllRewardsModal] = useState(false);
  const [showInfoTip, setShowInfoTip] = useState(false);
  const [buyLevelModal, setBuyLevelModal] = useState(false);
  const [buyCount, setBuyCount] = useState(1);
  const [showAuraPreview, setShowAuraPreview] = useState(true);

  const [weaponChestModal, setWeaponChestModal] = useState<null | 'legacy' | 4 | 5>(null);
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('');
  const [charChestModal, setCharChestModal] = useState(false);
  const [selectedCharName, setSelectedCharName] = useState('');
  const [resourceChestModal, setResourceChestModal] = useState(false);
  const [effectApplyModalId, setEffectApplyModalId] = useState<string | null>(null);
  const [selectedSkinForFx, setSelectedSkinForFx] = useState<string>('');

  const season = useMemo(
    () => seasons.find((s) => s.id === activeSeasonId) || seasons[0],
    [seasons, activeSeasonId]
  );

  const progress = useMemo(
    () => getOrCreateSeasonProgress(state, season.id),
    [state, season.id]
  );

  const [tierIndex, setTierIndex] = useState(() =>
    Math.min(7, Math.max(0, Math.floor((progress.level - 1) / 10)))
  );
  const [visibleStartLevel, setVisibleStartLevel] = useState(() => Math.max(1, progress.level));
  const trackScrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startScrollLeft: number;
  }>({ active: false, moved: false, startX: 0, startScrollLeft: 0 });
  const [isDraggingTrack, setIsDraggingTrack] = useState(false);

  const totals = useMemo(() => computeBattlePassTotals(season), [season]);
  const claimableCount = useMemo(
    () => countClaimableBattlePassRewards(season, state),
    [season, state]
  );
  const featuredSkin = useMemo(
    () => resolveFeaturedBattlePassSkin(season, skins),
    [season, skins]
  );
  const auraPreset =
    BP_AURA_PRESETS[season.effectPack.auraStyle] || BP_AURA_PRESETS.celestial;

  const plusPrice = season.plusPriceNormalStones ?? BATTLE_PASS_DEFAULT_PLUS_PRICE;
  const plusBonusLevels = season.plusBonusLevels ?? BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS;

  const scrollToLevel = (level: number, behavior: ScrollBehavior = 'smooth') => {
    const el = trackScrollRef.current;
    if (!el) return;
    const clamped = Math.max(1, Math.min(BATTLE_PASS_MAX_LEVEL, level));
    el.scrollTo({ left: (clamped - 1) * TRACK_COL_STEP, behavior });
  };

  useEffect(() => {
    if (tab !== 'rewards') return;
    const startIdx = Math.min(7, Math.max(0, Math.floor((progress.level - 1) / 10)));
    setTierIndex(startIdx);
    setVisibleStartLevel(Math.max(1, progress.level));
    const el = trackScrollRef.current;
    if (el && progress.level > 1) {
      el.scrollLeft = Math.max(0, (progress.level - 1) * TRACK_COL_STEP);
    }
  }, [season.id, tab]);

  const handleTrackScroll = () => {
    const el = trackScrollRef.current;
    if (!el) return;
    const approxStart = Math.max(
      1,
      Math.min(BATTLE_PASS_MAX_LEVEL, Math.round(el.scrollLeft / TRACK_COL_STEP) + 1)
    );
    setVisibleStartLevel(approxStart);
    const nextTier = Math.min(7, Math.max(0, Math.floor((approxStart - 1) / 10)));
    setTierIndex((prev) => (prev === nextTier ? prev : nextTier));
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackScrollRef.current;
    if (!el || e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = trackScrollRef.current;
    if (!drag.active || !el) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      setIsDraggingTrack(true);
    }
    if (drag.moved) {
      el.scrollLeft = drag.startScrollLeft - dx;
    }
  };

  const handleTrackPointerEnd = () => {
    if (!dragStateRef.current.active) return;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    setIsDraggingTrack(false);
    if (wasMoved) {
      window.setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 80);
    }
  };

  const nextMilestoneSlot = useMemo(() => {
    const anchor = Math.max(progress.level, visibleStartLevel);
    const targetLevel =
      MILESTONE_LEVELS.find((lv) => lv > anchor) ||
      MILESTONE_LEVELS[MILESTONE_LEVELS.length - 1];
    return (
      season.levels.find((s) => s.level === targetLevel) ||
      season.levels[season.levels.length - 1]
    );
  }, [season.levels, progress.level, visibleStartLevel]);

  const expPct =
    progress.level >= BATTLE_PASS_MAX_LEVEL
      ? 100
      : Math.min(100, Math.round((progress.exp / Math.max(1, season.expPerLevel)) * 100));

  const heroImageUrl =
    season.featuredHeroImageUrl || featuredSkin?.imageUrl || BP_ICON_URLS.skin;

  const legacyWeaponPool = useMemo(() => {
    if (season.odoramentaPoolWeaponIds && season.odoramentaPoolWeaponIds.length > 0) {
      const filtered = weapons.filter((w) =>
        season.odoramentaPoolWeaponIds!.includes(w.id)
      );
      if (filtered.length > 0) return filtered;
    }
    return weapons;
  }, [season.odoramentaPoolWeaponIds, weapons]);

  const weapon4Pool = useMemo(
    () => getWeaponChestCandidates(weapons, 4, season.weaponChest4PoolIds),
    [weapons, season.weaponChest4PoolIds]
  );

  const weapon5Pool = useMemo(
    () => getWeaponChestCandidates(weapons, 5, season.weaponChest5PoolIds),
    [weapons, season.weaponChest5PoolIds]
  );

  const characterPool = useMemo(() => {
    if (season.characterChestPoolNames && season.characterChestPoolNames.length > 0) {
      const filtered = characters.filter((c) =>
        season.characterChestPoolNames!.includes(c.name)
      );
      if (filtered.length > 0) return filtered;
    }
    return characters;
  }, [characters, season.characterChestPoolNames]);

  const filteredMissions = useMemo(() => {
    if (missionFilter === 'all') return season.missions;
    return season.missions.filter((m) => m.cadence === missionFilter);
  }, [season.missions, missionFilter]);

  const missionCounts = useMemo(() => {
    const done = new Set(progress.completedMissionIds);
    const pendingFor = (cadence: MissionFilter) =>
      season.missions.filter(
        (m) => (cadence === 'all' || m.cadence === cadence) && !done.has(m.id)
      ).length;
    return {
      weekly: pendingFor('weekly'),
      daily: pendingFor('daily'),
      season: pendingFor('season'),
      all: pendingFor('all'),
    };
  }, [season.missions, progress.completedMissionIds]);

  const ownedSkinsList = useMemo(
    () => skins.filter((s) => ownedSkinIds.includes(s.id)),
    [skins, ownedSkinIds]
  );
  const selectableSkinsForEffect = ownedSkinsList.length > 0 ? ownedSkinsList : skins;

  const inv = state.inventory;
  const totalChests =
    inv.odoramentaChests +
    (inv.weaponChests4 || 0) +
    (inv.weaponChests5 || 0) +
    (inv.characterChests || 0) +
    (inv.resourceChests || 0);
  const totalInventoryBadges =
    inv.standardTickets +
    inv.limitedTickets +
    totalChests +
    inv.effectPacks.length;

  const renderRewardTile = (
    level: number,
    track: 'free' | 'paid',
    reward: BattlePassRewardItem,
    isHighlight: boolean
  ) => {
    const meta = BP_REWARD_META[reward.kind] || BP_REWARD_META.stone_normal;
    const iconUrl = resolveRewardIconUrl(reward, season, skins);
    const claimed =
      track === 'free'
        ? progress.claimedFreeLevels.includes(level)
        : progress.claimedPaidLevels.includes(level);
    const unlockedTrack = track === 'free' || progress.unlocked;
    const reached = progress.level >= level;
    const claimable = unlockedTrack && reached && !claimed;

    const isSkin = reward.kind === 'skin';
    const isEffect = reward.kind === 'effect_pack';

    return (
      <button
        key={`${track}-${level}`}
        type="button"
        data-testid={`bp-slot-${track}-${level}`}
        onClick={() => {
          if (dragStateRef.current.moved) return;
          if (claimable) {
            onClaimSlot(season, level, track);
          } else if (track === 'paid' && !progress.unlocked) {
            setShowPurchaseModal(true);
          } else if (isSkin && featuredSkin) {
            onOpenSkinDetail(featuredSkin);
          }
        }}
        title={`${meta.label} × ${reward.amount}${reward.label ? ` — ${reward.label}` : ''}`}
        className={`group relative w-full h-[98px] rounded-[6px] overflow-hidden flex flex-col items-center justify-between pt-1.5 pb-0 px-1 transition-all border bg-white ${
          claimable
            ? 'border-amber-400 ring-2 ring-[#F5EC2B] shadow-[0_6px_18px_rgba(245,236,43,0.4)] hover:-translate-y-0.5 cursor-pointer'
            : claimed
            ? 'border-slate-300/80 opacity-65'
            : isHighlight && track === 'paid'
            ? 'border-amber-400/90 shadow-sm hover:border-amber-500 cursor-pointer'
            : 'border-slate-300/90 hover:border-slate-500 cursor-pointer'
        }`}
      >
        {/* Top corner lock or claimed indicator */}
        {claimed ? (
          <span className="absolute top-1 right-1 z-20 w-4 h-4 rounded-sm bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        ) : !unlockedTrack ? (
          <span className="absolute top-1 right-1 z-20 w-4 h-4 rounded-sm bg-zinc-800/80 text-white flex items-center justify-center">
            <Lock className="w-2.5 h-2.5" />
          </span>
        ) : claimable ? (
          <span className="absolute top-0.5 right-0.5 z-20 w-2.5 h-2.5 rotate-45 bg-[#F97316] shadow-sm" />
        ) : null}

        {/* Subtle aura glow for effect pack */}
        {isEffect && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{ background: auraPreset.glowCss }}
          />
        )}

        {/* Item art on crisp white tile */}
        <div className="relative z-10 flex-1 w-full flex items-center justify-center px-0.5 pt-0.5">
          <img
            src={iconUrl}
            alt={reward.label || meta.shortLabel}
            className={`transition-transform duration-200 group-hover:scale-105 ${
              isSkin
                ? 'w-full h-[58px] object-cover object-top rounded-[4px]'
                : 'w-[50px] h-[50px] object-contain drop-shadow-[0_2px_3px_rgba(0,0,0,0.16)]'
            }`}
          />
        </div>

        {/* Bottom label + rarity bar */}
        <div className="relative z-10 w-full text-center px-0.5 pb-1">
          <span
            className={`block truncate text-[10px] leading-tight font-bold tabular-nums ${
              claimed
                ? 'text-slate-500'
                : claimable
                ? 'text-zinc-950'
                : 'text-zinc-800'
            }`}
          >
            {isSkin
              ? 'Skin 5★'
              : reward.amount > 1
              ? `×${formatCompact(reward.amount)}`
              : meta.shortLabel}
          </span>
        </div>
        <div
          className={`w-full h-[3.5px] shrink-0 ${
            claimed
              ? 'bg-emerald-500'
              : RARITY_BOTTOM_BAR[meta.rarityColor]
          }`}
        />
      </button>
    );
  };

  const activeWeaponModalList =
    weaponChestModal === 4
      ? weapon4Pool
      : weaponChestModal === 5
      ? weapon5Pool
      : legacyWeaponPool;

  const openWeaponChestModal = (kind: 'legacy' | 4 | 5) => {
    setWeaponChestModal(kind);
    const list =
      kind === 4 ? weapon4Pool : kind === 5 ? weapon5Pool : legacyWeaponPool;
    setSelectedWeaponId(list[0]?.id || '');
  };

  const openCharChestModal = () => {
    setCharChestModal(true);
    setSelectedCharName(characterPool[0]?.name || '');
  };

  const handleCompleteVisibleMissions = () => {
    const done = new Set(progress.completedMissionIds);
    filteredMissions.forEach((m) => {
      if (!done.has(m.id)) {
        onCompleteMission(season, m.id);
      }
    });
  };

  return (
    <div
      data-testid="battle-pass-view"
      className="relative min-h-[calc(100vh-80px)] w-full overflow-x-clip bg-[#151518] text-zinc-900"
    >
      {/* Clean Light-Metallic Studio Background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 65% at 50% 18%, #F3F4F6 0%, #D9DDE3 48%, #26272C 88%, #151619 100%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px] opacity-20"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 50% 100%, rgba(255,255,255,0.22) 0%, transparent 72%)',
        }}
      />

      {/* TOP DIAGONAL-STRIPED DARK NAVIGATION BAR */}
      <header
        className="relative z-20 w-full border-b border-black/35 shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
        style={{
          background:
            'repeating-linear-gradient(-45deg, #1E1E22, #1E1E22 7px, #25252A 7px, #25252A 14px)',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 h-[56px] flex items-stretch justify-between gap-4">
          <div className="flex items-stretch overflow-x-auto no-scrollbar">
            {[
              { id: 'rewards' as BpTab, label: 'Phần Thưởng', badge: claimableCount },
              { id: 'missions' as BpTab, label: 'Nhiệm Vụ', badge: missionCounts.all },
              { id: 'inventory' as BpTab, label: 'Kho Vật Phẩm', badge: totalInventoryBadges },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`bp-tab-${item.id}`}
                  onClick={() => setTab(item.id)}
                  className={`relative px-6 md:px-8 flex items-center gap-2.5 text-sm font-bold tracking-wide transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[4px] leading-none tabular-nums ${
                        active
                          ? 'bg-zinc-900 text-[#F5EC2B]'
                          : 'bg-white/15 text-zinc-100'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {active && (
                    <span
                      aria-hidden
                      className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rotate-45 bg-[#F97316]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Season Switcher */}
            {seasons.length > 1 && (
              <div className="hidden sm:flex items-center gap-1 bg-black/30 rounded-[4px] p-1 border border-white/10">
                {seasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSeason(s.id)}
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-mono font-bold transition-colors ${
                      s.id === season.id
                        ? 'bg-[#F5EC2B] text-zinc-950'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {s.versionRange}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowInfoTip((v) => !v)}
              aria-label="Thông tin Hộp Tiếp Tế"
              className="w-8 h-8 rounded-full border border-white/25 text-zinc-200 hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {isAdmin && onOpenAdminBattlePass && (
              <button
                type="button"
                onClick={onOpenAdminBattlePass}
                className="px-3 py-1.5 rounded-[4px] bg-[#F5EC2B] hover:bg-yellow-300 text-zinc-950 text-xs font-extrabold whitespace-nowrap"
              >
                Quản Trị
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Optional Info Popover */}
      {showInfoTip && (
        <div className="relative z-30 max-w-[1440px] mx-auto px-4 md:px-6 pt-3">
          <div className="rounded-[6px] bg-white border border-slate-300 shadow-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-700">
            <p className="leading-relaxed">
              <strong className="text-zinc-950">Hộp Tiếp Tế ({season.versionRange})</strong> gồm 80 cấp độ: hoàn trả{' '}
              <strong className="text-zinc-950">{totals.refundNormalStones.toLocaleString('vi-VN')} Đá Thường</strong>,{' '}
              <strong className="text-zinc-950">{totals.paidGems} Ngọc</strong>,{' '}
              <strong className="text-zinc-950">{totals.freeStandardTickets} Vé Banner Thường (Free)</strong>,{' '}
              <strong className="text-zinc-950">{totals.paidLimitTickets} Vé Banner Limit (Paid)</strong>,{' '}
              <strong className="text-zinc-950">Rương Vũ Khí 4★ (Lv.30)</strong>,{' '}
              <strong className="text-zinc-950">Skin Battle Pass 5★ (Lv.50)</strong>,{' '}
              <strong className="text-zinc-950">Rương Char (Lv.60)</strong> và{' '}
              <strong className="text-zinc-950">Rương Vũ Khí 5★ (Lv.70)</strong>.
              Vé banner được giữ riêng trong Kho Vật Phẩm.
            </p>
            <button
              type="button"
              onClick={() => setShowInfoTip(false)}
              className="text-zinc-500 hover:text-zinc-900 font-bold"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT CONTAINER */}
      <main className="relative z-10 max-w-[1440px] mx-auto px-4 md:px-6 py-5 space-y-4">
        {/* DARK METALLIC PASS LEVEL BAR (matches image_8ba8ad5e.png) */}
        <section className="flex flex-col md:flex-row items-stretch md:items-center gap-0 rounded-[8px] overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.22)] border border-black/25">
          {/* Left bright metallic crest card */}
          <div className="bg-gradient-to-r from-[#E5E7EB] via-[#F4F5F7] to-[#D1D5DB] px-5 py-3 flex items-center gap-3.5 shrink-0 border-b md:border-b-0 md:border-r border-black/15">
            <BattlePassBadge size="md" className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.22)]" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-600">
                Ver {season.versionRange}
              </p>
              <h1 className="font-display text-base md:text-lg font-extrabold text-zinc-950 whitespace-nowrap">
                {season.title}
              </h1>
            </div>
          </div>

          {/* Right dark graphite level capsule */}
          <div
            className="flex-1 px-5 py-3 text-white flex flex-wrap items-center justify-between gap-4"
            style={{
              background: 'linear-gradient(90deg, #323338 0%, #232428 55%, #17181B 100%)',
            }}
          >
            <div className="flex items-center gap-4 flex-1 min-w-[240px]">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-4xl font-extrabold leading-none tabular-nums text-white">
                  {progress.level}
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-bold text-white">Cấp Tiếp Tế</p>
                  <p className="text-[11px] text-zinc-400 font-mono">{season.durationNote}</p>
                </div>
              </div>

              <div className="flex-1 max-w-[360px] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1 rounded-[3px] bg-lime-400/20 border border-lime-400/40 px-1.5 py-0.5 text-lime-300 font-bold">
                    {progress.unlocked ? 'ĐÃ MỞ KHÓA' : 'MIỄN PHÍ'}
                  </span>
                  <span className="text-zinc-200 tabular-nums">
                    {progress.level >= BATTLE_PASS_MAX_LEVEL
                      ? 'TỐI ĐA 80/80'
                      : `${progress.exp}/${season.expPerLevel} EXP`}
                  </span>
                </div>
                <div className="h-[5px] w-full rounded-full bg-black/55 overflow-hidden">
                  <div
                    className="h-full bg-[#F5EC2B] transition-all duration-300"
                    style={{ width: `${expPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-testid="bp-open-buy-levels"
                disabled={progress.level >= BATTLE_PASS_MAX_LEVEL}
                onClick={() => setBuyLevelModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-white transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#F5EC2B]" />
                Mua Cấp
              </button>

              {!progress.unlocked ? (
                <button
                  type="button"
                  data-testid="bp-unlock-btn"
                  onClick={() => setShowPurchaseModal(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F5EC2B] hover:bg-yellow-300 px-4 py-1.5 text-xs font-extrabold text-zinc-950 shadow-[0_4px_14px_rgba(245,236,43,0.35)] transition-colors"
                >
                  <img
                    src="/assets/icons/stone_star.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                  Mở Khóa ({season.unlockPriceNormalStones.toLocaleString('vi-VN')})
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-3.5 py-1.5 text-xs font-bold text-emerald-200">
                  <Check className="w-3.5 h-3.5" />
                  Cao Cấp
                </span>
              )}
            </div>
          </div>
        </section>

        {/* TAB 1: REWARDS */}
        {tab === 'rewards' && (
          <div className="space-y-4">
            {/* Compact Hero Showcase for Skin Lv.50 & Core Milestones */}
            <section className="rounded-[8px] bg-white/90 backdrop-blur-sm border border-slate-300/90 shadow-[0_10px_28px_rgba(0,0,0,0.1)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
              {/* Left Featured Skin Art */}
              <div className="lg:col-span-5 relative min-h-[180px] bg-gradient-to-br from-[#F8F9FA] via-[#E9ECEF] to-[#D6DBE0] flex items-center justify-center overflow-hidden p-4 border-b lg:border-b-0 lg:border-r border-slate-200">
                {showAuraPreview && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{ background: auraPreset.glowCss }}
                  />
                )}
                <div className="relative z-10 flex items-center gap-4 w-full">
                  <div
                    className={`relative w-[124px] h-[146px] rounded-[8px] overflow-hidden bg-white border-2 shrink-0 shadow-md ${
                      showAuraPreview ? auraPreset.ringClass : 'border-slate-300'
                    }`}
                  >
                    <img
                      src={heroImageUrl}
                      alt={featuredSkin?.name || season.title}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-1 left-1 right-1 bg-zinc-950/85 text-[#F5EC2B] font-mono text-[10px] font-bold text-center py-0.5 rounded-[3px]">
                      Lv.50
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <BattlePassBadge size="xs" />
                    <div>
                      <p className="text-[11px] font-mono font-bold uppercase text-zinc-500">
                        {featuredSkin?.character || 'Mùa ' + season.seasonNumber} · 5★
                      </p>
                      <h2 className="font-display text-lg font-extrabold text-zinc-950 truncate">
                        {featuredSkin?.name || 'Trang Phục Hộp Tiếp Tế'}
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {featuredSkin && (
                        <button
                          type="button"
                          onClick={() => onOpenSkinDetail(featuredSkin)}
                          className="rounded-full border border-zinc-300 bg-white hover:bg-zinc-100 px-3 py-1 text-[11px] font-bold text-zinc-800 transition-colors"
                        >
                          Xem Skin
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAuraPreview((v) => !v)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                          showAuraPreview
                            ? 'bg-zinc-900 text-[#F5EC2B] border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-300'
                        }`}
                      >
                        <Sparkles className="inline w-3 h-3 mr-1" />
                        Hào Quang
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Quick Reward Highlights (Crisp White Tiles) */}
              <div className="lg:col-span-7 p-4 flex flex-col justify-between gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-600">
                    Phần Thưởng Tiêu Biểu Mùa {season.versionRange}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAllRewardsModal(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-zinc-800 hover:text-zinc-950 underline underline-offset-4"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Xem Tổng Quà
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    {
                      icon: CHEST_WEAPON_ICON,
                      label: 'Rương Vũ Khí 4★',
                      sub: 'Lv.30 · Chọn 1/4',
                      bar: 'bg-violet-500',
                    },
                    {
                      icon: CHEST_CHARACTER_ICON,
                      label: 'Rương Char Tự Chọn',
                      sub: 'Lv.60 · Tự chọn',
                      bar: 'bg-sky-500',
                    },
                    {
                      icon: CHEST_WEAPON_ICON,
                      label: 'Rương Vũ Khí 5★',
                      sub: 'Lv.70 · Chọn 1/4',
                      bar: 'bg-amber-400',
                    },
                    {
                      icon: CHEST_RESOURCE_ICON,
                      label: 'Rương Tài Nguyên',
                      sub: 'Lv.1 & Lv.80',
                      bar: 'bg-amber-400',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-[6px] bg-white border border-slate-200 overflow-hidden flex flex-col items-center text-center gap-1 px-2 pt-2 pb-2.5 shadow-sm relative"
                    >
                      <img
                        src={item.icon}
                        alt={item.label}
                        className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.18)]"
                      />
                      <div className="w-full min-w-0">
                        <p className="text-[11px] font-extrabold text-zinc-900 leading-tight">{item.label}</p>
                        <p className="text-[10px] font-mono text-zinc-500 mt-0.5">{item.sub}</p>
                      </div>
                      <span className={`absolute bottom-0 inset-x-0 h-[3px] ${item.bar}`} />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80 text-[11px] font-mono text-zinc-600">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>Hoàn trả: <strong className="text-zinc-950">{totals.refundNormalStones} Đá</strong></span>
                    <span>Ngọc: <strong className="text-amber-700">{totals.paidGems}</strong></span>
                    <span>Vé Thường: <strong className="text-sky-700">{totals.freeStandardTickets}</strong></span>
                    <span>Vé Limit: <strong className="text-rose-700">{totals.paidLimitTickets}</strong></span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPurchaseModal(true)}
                    className="rounded-full bg-zinc-900 hover:bg-zinc-800 text-[#F5EC2B] px-3 py-1 font-sans text-[11px] font-bold transition-colors"
                  >
                    {progress.unlocked ? 'So Sánh Gói' : 'Chọn Gói Tiếp Tế'}
                  </button>
                </div>
              </div>
            </section>

            {/* Quick-Jump Tier Strip + Scroll Controls (All 80 levels continuous) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {TIER_RANGES.map((range) => {
                  const active = tierIndex === range.index;
                  const containsSkin = range.start <= 50 && range.end >= 50;
                  return (
                    <button
                      key={range.index}
                      type="button"
                      data-testid={`bp-jump-${range.start}`}
                      onClick={() => {
                        setTierIndex(range.index);
                        scrollToLevel(range.start);
                      }}
                      className={`relative pl-3 pr-4 py-1.5 rounded-[6px] text-xs font-mono font-bold whitespace-nowrap transition-all border ${
                        active
                          ? 'bg-white text-zinc-950 border-zinc-900 shadow-sm'
                          : 'bg-white/75 text-zinc-700 border-slate-300 hover:bg-white'
                      }`}
                    >
                      {range.label}
                      {containsSkin && (
                        <span className="ml-1 text-[10px] text-amber-600 font-extrabold">★</span>
                      )}
                      {active && (
                        <span
                          aria-hidden
                          className="absolute top-1 right-1 w-1.5 h-1.5 rotate-45 bg-[#F97316]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono text-zinc-600">
                  Vuốt ngang · Lv.1–80
                </span>
                <button
                  type="button"
                  aria-label="Cuộn trái"
                  onClick={() => trackScrollRef.current?.scrollBy({ left: -TRACK_COL_STEP * 6, behavior: 'smooth' })}
                  className="w-8 h-8 rounded-[6px] bg-white border border-slate-300 text-zinc-800 hover:bg-slate-100 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cuộn phải"
                  onClick={() => trackScrollRef.current?.scrollBy({ left: TRACK_COL_STEP * 6, behavior: 'smooth' })}
                  className="w-8 h-8 rounded-[6px] bg-white border border-slate-300 text-zinc-800 hover:bg-slate-100 flex items-center justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Continuous Swipeable 80-Level Dual Track Board (Basic White/Silver + Premium Gold/Yellow) */}
            <section className="rounded-[10px] bg-white/95 border border-slate-300 shadow-[0_14px_34px_rgba(0,0,0,0.16)] overflow-hidden flex items-stretch">
              {/* Fixed Left Track Header Column (Emblems + Colored Strips) */}
              <div className="w-[126px] sm:w-[138px] shrink-0 flex flex-col border-r border-slate-300/90 z-20 bg-white">
                <div className="h-9 px-3 flex items-center text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-600 bg-[#F4F5F7] border-b border-slate-200">
                  Mốc Cấp
                </div>
                {/* Basic / Free Header */}
                <div className="h-[118px] px-2.5 py-2 flex flex-col items-center justify-center gap-1.5 text-center bg-gradient-to-b from-[#FFFFFF] via-[#F4F5F7] to-[#E5E7EB] border-b border-slate-300/80">
                  <BasicSupplyEmblem />
                  <div className="leading-tight">
                    <span className="block text-xs font-extrabold text-zinc-950">Cơ Bản</span>
                    <span className="block text-[10px] font-mono text-zinc-500">Miễn Phí</span>
                  </div>
                </div>
                {/* Premium / Paid Header */}
                <div className="h-[118px] px-2.5 py-2 flex flex-col items-center justify-center gap-1 text-center bg-gradient-to-b from-[#F5EC2B] via-[#FACC15] to-[#EAB308] border-b border-amber-500/70">
                  <PremiumSupplyEmblem />
                  <div className="leading-tight">
                    <span className="block text-xs font-extrabold text-zinc-950">Cao Cấp</span>
                    {!progress.unlocked ? (
                      <button
                        type="button"
                        onClick={() => setShowPurchaseModal(true)}
                        className="text-[10px] font-bold text-zinc-900 hover:underline"
                      >
                        Mở khóa →
                      </button>
                    ) : (
                      <span className="block text-[10px] font-mono font-bold text-zinc-800">Đã mở</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Scrollable / Swipeable 80-Level Strip */}
              <div
                ref={trackScrollRef}
                data-testid="bp-track-scroll"
                onScroll={handleTrackScroll}
                onPointerDown={handleTrackPointerDown}
                onPointerMove={handleTrackPointerMove}
                onPointerUp={handleTrackPointerEnd}
                onPointerLeave={handleTrackPointerEnd}
                onPointerCancel={handleTrackPointerEnd}
                className={`flex-1 min-w-0 overflow-x-auto no-scrollbar select-none touch-pan-x ${
                  isDraggingTrack ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                <div className="w-max flex flex-col">
                  {/* Level Numbers Header Band */}
                  <div className="h-9 flex items-center gap-[8px] px-2 bg-[#F4F5F7] border-b border-slate-200">
                    {season.levels.map((slot) => {
                      const reached = progress.level >= slot.level;
                      const isCurrent = progress.level === slot.level;
                      const isMilestone = MILESTONE_LEVELS.includes(slot.level);
                      return (
                        <div
                          key={slot.level}
                          style={{ width: `${TRACK_COL_WIDTH}px` }}
                          className={`h-6 shrink-0 rounded-[4px] flex items-center justify-center font-mono text-xs font-extrabold tabular-nums transition-colors ${
                            isCurrent
                              ? 'bg-[#F5EC2B] text-zinc-950 ring-1 ring-zinc-900'
                              : isMilestone
                              ? 'bg-zinc-900 text-[#F5EC2B]'
                              : reached
                              ? 'bg-zinc-800 text-white'
                              : 'text-zinc-600'
                          }`}
                        >
                          Lv.{slot.level}
                        </div>
                      );
                    })}
                  </div>

                  {/* Basic / Free Band (Clean White/Silver) */}
                  <div className="h-[118px] flex items-center gap-[8px] px-2 bg-gradient-to-r from-[#F8F9FA] via-[#FFFFFF] to-[#ECEDF0] border-b border-slate-300/80">
                    {season.levels.map((slot) => (
                      <div
                        key={`free-${slot.level}`}
                        style={{ width: `${TRACK_COL_WIDTH}px` }}
                        className="shrink-0"
                      >
                        {renderRewardTile(slot.level, 'free', slot.free, false)}
                      </div>
                    ))}
                  </div>

                  {/* Premium / Paid Band (Vibrant Acid-Yellow / Gold) */}
                  <div className="h-[118px] flex items-center gap-[8px] px-2 bg-gradient-to-r from-[#F5EC2B] via-[#FACC15] to-[#EAB308] border-b border-amber-500/70">
                    {season.levels.map((slot) => (
                      <div
                        key={`paid-${slot.level}`}
                        style={{ width: `${TRACK_COL_WIDTH}px` }}
                        className="shrink-0"
                      >
                        {renderRewardTile(
                          slot.level,
                          'paid',
                          slot.paid,
                          Boolean(slot.isHighlight)
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Right Next-Milestone Column (like Lv.45 in Endfield ref) */}
              {nextMilestoneSlot && (
                <div className="hidden sm:flex w-[108px] shrink-0 flex-col border-l-2 border-zinc-900/20 bg-white z-20 shadow-[-6px_0_16px_rgba(0,0,0,0.08)]">
                  <button
                    type="button"
                    onClick={() => scrollToLevel(nextMilestoneSlot.level)}
                    title={`Tới mốc Lv.${nextMilestoneSlot.level}`}
                    className="h-9 flex items-center justify-center font-mono text-xs font-black text-[#F5EC2B] bg-zinc-900 hover:bg-zinc-800 border-b border-zinc-900 transition-colors"
                  >
                    Lv.{nextMilestoneSlot.level}
                  </button>
                  <div className="h-[118px] px-2 flex items-center justify-center bg-[#F4F5F7] border-b border-slate-300/80">
                    {renderRewardTile(nextMilestoneSlot.level, 'free', nextMilestoneSlot.free, false)}
                  </div>
                  <div className="h-[118px] px-2 flex items-center justify-center bg-gradient-to-b from-[#F5EC2B] to-[#EAB308] border-b border-amber-500/70">
                    {renderRewardTile(nextMilestoneSlot.level, 'paid', nextMilestoneSlot.paid, true)}
                  </div>
                </div>
              )}
            </section>

            {/* Bottom Action Bar matching image_8ba8ad5e.png */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setTab('missions')}
                className="inline-flex items-center gap-3 rounded-[6px] bg-white/95 hover:bg-white border border-slate-300 px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-sm transition-colors"
              >
                <span className="w-6 h-6 rounded-[4px] bg-zinc-900 text-[#F5EC2B] flex items-center justify-center font-mono text-[11px] font-bold">
                  XP
                </span>
                <span>Hoàn thành nhiệm vụ để nhận thêm EXP Hộp Tiếp Tế</span>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>

              <button
                type="button"
                data-testid="bp-claim-all"
                disabled={claimableCount === 0}
                onClick={() => onClaimAll(season)}
                className="inline-flex items-center gap-3 rounded-full bg-[#F5EC2B] hover:bg-yellow-300 disabled:bg-zinc-300 disabled:text-zinc-600 pl-7 pr-2 py-2 text-sm font-extrabold text-zinc-950 shadow-[0_8px_22px_rgba(245,236,43,0.35)] transition-all"
              >
                <span className="border-t border-b border-transparent">
                  Nhận Tất Cả {claimableCount > 0 ? `(${claimableCount})` : ''}
                </span>
                <span className="w-8 h-8 rounded-full bg-zinc-950 text-[#F5EC2B] flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: MISSIONS (Exact match to image_8ba8ad5e.png) */}
        {tab === 'missions' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4">
              {/* Left Category Card with Acid-Yellow Active Block */}
              <aside className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_10px_28px_rgba(0,0,0,0.12)] overflow-hidden flex flex-col self-start">
                <div className="h-3 bg-zinc-900" />
                {[
                  { id: 'weekly' as MissionFilter, title: 'Nhiệm Vụ Tuần', sub: `Ver ${season.versionRange}` },
                  { id: 'daily' as MissionFilter, title: 'Hằng Ngày', sub: 'Làm mới mỗi ngày' },
                  { id: 'season' as MissionFilter, title: 'Nhiệm Vụ Mùa', sub: 'Xuyên suốt 2 phiên bản' },
                  { id: 'all' as MissionFilter, title: 'Tất Cả Nhiệm Vụ', sub: `${season.missions.length} nhiệm vụ` },
                ].map((cat, idx) => {
                  const active = missionFilter === cat.id;
                  const pending = missionCounts[cat.id];
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMissionFilter(cat.id)}
                      className={`relative w-full text-left px-4 py-4 transition-colors ${
                        idx > 0 ? 'border-t border-slate-200' : ''
                      } ${
                        active
                          ? 'bg-[#F5EC2B] text-zinc-950'
                          : 'bg-white text-zinc-800 hover:bg-slate-50'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden
                          className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rotate-45 bg-[#F97316]"
                        />
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold">{cat.title}</span>
                        <span
                          className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-[3px] ${
                            active ? 'bg-zinc-950/15 text-zinc-950' : 'bg-slate-100 text-zinc-500'
                          }`}
                        >
                          {pending}
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-zinc-800 font-medium' : 'text-zinc-500'
                        }`}
                      >
                        {cat.sub}
                      </p>
                    </button>
                  );
                })}
              </aside>

              {/* Right Mission List Container */}
              <section className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_12px_30px_rgba(0,0,0,0.12)] overflow-hidden">
                {/* Sub-tabs header */}
                <div className="px-4 pt-3 pb-2.5 border-b border-slate-200 flex items-center gap-2 overflow-x-auto bg-[#F8F9FA]">
                  {(
                    [
                      { id: 'weekly', label: 'Tuần' },
                      { id: 'daily', label: 'Hằng Ngày' },
                      { id: 'season', label: 'Mùa' },
                      { id: 'all', label: 'Tất Cả' },
                    ] as const
                  ).map((sub) => {
                    const active = missionFilter === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setMissionFilter(sub.id)}
                        className={`relative px-5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${
                          active
                            ? 'bg-white text-zinc-950 border-slate-400 shadow-sm'
                            : 'bg-transparent text-zinc-600 border-transparent hover:bg-white/60'
                        }`}
                      >
                        {sub.label}
                        {active && (
                          <span
                            aria-hidden
                            className="absolute -top-0.5 right-2 w-2 h-2 rotate-45 bg-[#F97316]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* White Mission Rows */}
                <div className="p-3.5 md:p-4 space-y-2.5 bg-[#ECEEF1]">
                  {filteredMissions.length === 0 ? (
                    <div className="rounded-[6px] bg-white border border-slate-200 p-8 text-center text-sm text-zinc-500">
                      Không có nhiệm vụ nào trong mục này.
                    </div>
                  ) : (
                    filteredMissions.map((mission) => {
                      const done = progress.completedMissionIds.includes(mission.id);
                      return (
                        <div
                          key={mission.id}
                          className={`relative rounded-[6px] bg-white border border-slate-200 px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center gap-4 overflow-hidden transition-all ${
                            done ? 'opacity-70' : 'shadow-sm hover:border-slate-300'
                          }`}
                        >
                          {/* Subtle COMPLETED watermark when done */}
                          {done && (
                            <span
                              aria-hidden
                              className="pointer-events-none select-none absolute right-6 top-1/2 -translate-y-1/2 font-mono text-3xl md:text-4xl font-black tracking-[0.18em] text-slate-200/80 uppercase"
                            >
                              COMPLETED
                            </span>
                          )}

                          {/* EXP Square Icon */}
                          <div className="flex items-center gap-2.5 shrink-0 relative z-10">
                            <div
                              className={`w-11 h-11 rounded-[6px] flex flex-col items-center justify-center font-mono font-black ${
                                done ? 'bg-slate-300 text-slate-600' : 'bg-zinc-900 text-[#F5EC2B]'
                              }`}
                            >
                              <span className="text-[9px] leading-none tracking-widest opacity-80">
                                BP
                              </span>
                              <span className="text-xs leading-tight">EXP</span>
                            </div>
                            <span className="font-mono text-sm font-extrabold text-zinc-800 w-14 tabular-nums">
                              × {mission.expReward}
                            </span>
                          </div>

                          {/* Title + Yellow Progress Bar */}
                          <div className="flex-1 min-w-[200px] space-y-1.5 relative z-10">
                            <p
                              className={`text-sm font-bold ${
                                done ? 'text-zinc-500' : 'text-zinc-950'
                              }`}
                            >
                              {mission.title}
                            </p>
                            <p className="text-xs text-zinc-500">{mission.description}</p>
                            <div className="flex items-center gap-3 pt-0.5">
                              <div className="h-[4px] flex-1 max-w-[240px] rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className="h-full bg-[#F5EC2B] transition-all"
                                  style={{ width: done ? '100%' : '55%' }}
                                />
                              </div>
                              <span className="font-mono text-[11px] font-bold text-zinc-500 tabular-nums">
                                {done ? '1/1' : '0/1'}
                              </span>
                            </div>
                          </div>

                          {/* Pill CTA */}
                          <div className="relative z-10 shrink-0 ml-auto">
                            {done ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-300 px-4 py-1.5 text-xs font-bold text-slate-500">
                                <Check className="w-3.5 h-3.5" />
                                Xong
                              </span>
                            ) : (
                              <button
                                type="button"
                                data-testid={`bp-mission-${mission.id}`}
                                onClick={() => onCompleteMission(season, mission.id)}
                                className="rounded-full bg-white hover:bg-[#F5EC2B] border border-slate-400 hover:border-zinc-900 px-6 py-1.5 text-xs font-extrabold text-zinc-900 shadow-sm transition-colors"
                              >
                                Nhận
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* Bottom Mission Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="rounded-[6px] bg-white/95 border border-slate-300 px-4 py-2.5 text-xs font-semibold text-zinc-700 shadow-sm">
                Còn <strong className="text-zinc-950">{missionCounts[missionFilter]}</strong> nhiệm vụ chưa nhận trong mục này
              </div>
              <button
                type="button"
                disabled={missionCounts[missionFilter] === 0}
                onClick={handleCompleteVisibleMissions}
                className="inline-flex items-center gap-3 rounded-full bg-[#F5EC2B] hover:bg-yellow-300 disabled:bg-zinc-300 disabled:text-zinc-600 pl-7 pr-2 py-2 text-sm font-extrabold text-zinc-950 shadow-[0_8px_22px_rgba(245,236,43,0.35)] transition-all"
              >
                <span>Nhận Tất Cả EXP</span>
                <span className="w-8 h-8 rounded-full bg-zinc-950 text-[#F5EC2B] flex items-center justify-center">
                  <Download className="w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: INVENTORY (Crisp White Tiles + Transparent Cutout Assets) */}
        {tab === 'inventory' && (
          <div className="space-y-4">
            {/* Chests Section */}
            <section className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Package className="w-5 h-5 text-zinc-900" />
                  <h2 className="font-display text-base font-extrabold text-zinc-950">
                    Rương Tự Chọn & Quà Đặc Biệt
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-zinc-500">
                  Tổng: {totalChests} rương
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    id: 'w4',
                    title: 'Rương Vũ Khí 4★',
                    desc: 'Chọn 1 trong 4 vũ khí 4★',
                    count: inv.weaponChests4 || 0,
                    icon: CHEST_WEAPON_ICON,
                    bar: 'bg-violet-500',
                    onOpen: () => openWeaponChestModal(4),
                  },
                  {
                    id: 'w5',
                    title: 'Rương Vũ Khí 5★',
                    desc: 'Chọn 1 trong 4 vũ khí 5★',
                    count: inv.weaponChests5 || 0,
                    icon: CHEST_WEAPON_ICON,
                    bar: 'bg-amber-400',
                    onOpen: () => openWeaponChestModal(5),
                  },
                  {
                    id: 'char',
                    title: 'Rương Char Tự Chọn',
                    desc: 'Chọn 1 nhân vật vào bộ sưu tập',
                    count: inv.characterChests || 0,
                    icon: CHEST_CHARACTER_ICON,
                    bar: 'bg-sky-500',
                    onOpen: openCharChestModal,
                  },
                  {
                    id: 'res',
                    title: 'Rương Tài Nguyên',
                    desc: 'Đá, Ngọc, Vé Skin, Limit, Nhựa',
                    count: inv.resourceChests || 0,
                    icon: CHEST_RESOURCE_ICON,
                    bar: 'bg-amber-400',
                    onOpen: () => setResourceChestModal(true),
                  },
                ].map((chest) => (
                  <div
                    key={chest.id}
                    className="relative rounded-[8px] bg-white border border-slate-200 shadow-sm p-4 flex flex-col justify-between gap-3 overflow-hidden"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={chest.icon}
                        alt={chest.title}
                        className="w-16 h-16 object-contain shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.18)]"
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold text-zinc-500">
                          Sở hữu: <strong className="text-zinc-950">{chest.count}</strong>
                        </p>
                        <h3 className="text-sm font-extrabold text-zinc-950 leading-snug mt-0.5">
                          {chest.title}
                        </h3>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{chest.desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={chest.count <= 0}
                      onClick={chest.onOpen}
                      className="w-full rounded-full bg-zinc-900 hover:bg-[#F5EC2B] hover:text-zinc-950 disabled:bg-slate-200 disabled:text-slate-500 py-2 text-xs font-extrabold text-white transition-colors"
                    >
                      {chest.count > 0 ? 'Mở Rương' : 'Chưa có rương'}
                    </button>
                    <span className={`absolute bottom-0 inset-x-0 h-[3.5px] ${chest.bar}`} />
                  </div>
                ))}
              </div>

              {inv.odoramentaChests > 0 && (
                <div className="rounded-[6px] bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={CHEST_WEAPON_ICON} alt="" className="w-10 h-10 object-contain" />
                    <div className="text-xs">
                      <p className="font-bold text-zinc-950">Rương Odoramenta Cũ (×{inv.odoramentaChests})</p>
                      <p className="text-zinc-600">Có thể mở để nhận Odoramenta tùy chọn.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openWeaponChestModal('legacy')}
                    className="rounded-full bg-amber-400 hover:bg-amber-300 px-4 py-1.5 text-xs font-extrabold text-zinc-950"
                  >
                    Mở Rương
                  </button>
                </div>
              )}
            </section>

            {/* Tickets & Currency Grid (White Tiles) */}
            <section className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-5 space-y-4">
              <h2 className="font-display text-base font-extrabold text-zinc-950">
                Vé Banner & Tài Nguyên Đã Lưu
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                {[
                  { label: 'Vé Thường', value: inv.standardTickets, icon: BP_ICON_URLS.ticket_standard, bar: 'bg-sky-500' },
                  { label: 'Vé Limit', value: inv.limitedTickets, icon: BP_ICON_URLS.ticket_limit, bar: 'bg-amber-400' },
                  { label: 'Đồng Vàng', value: inv.goldCoins, icon: BP_ICON_URLS.coin_gold, bar: 'bg-amber-400' },
                  { label: 'Đồng Bạc', value: inv.silverCoins, icon: BP_ICON_URLS.coin_silver, bar: 'bg-slate-400' },
                  { label: 'Nhựa Trăng', value: inv.moonResin, icon: BP_ICON_URLS.moon_resin, bar: 'bg-sky-500' },
                  { label: 'Tinh Chất', value: inv.staminaVial, icon: BP_ICON_URLS.stamina_vial, bar: 'bg-violet-500' },
                  { label: 'Đồng Hồ Cát', value: inv.timeHourglass, icon: BP_ICON_URLS.time_hourglass, bar: 'bg-amber-400' },
                  { label: 'Lõi NC', value: inv.upgradeCores, icon: BP_ICON_URLS.upgrade_core, bar: 'bg-sky-500' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="relative rounded-[6px] bg-white border border-slate-200 p-3 flex flex-col items-center text-center gap-1.5 shadow-sm overflow-hidden"
                  >
                    <img
                      src={item.icon}
                      alt={item.label}
                      className="w-11 h-11 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.16)]"
                    />
                    <span className="font-mono text-base font-extrabold text-zinc-950 tabular-nums leading-none">
                      {formatCompact(item.value)}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-600 truncate w-full">
                      {item.label}
                    </span>
                    <span className={`absolute bottom-0 inset-x-0 h-[3px] ${item.bar}`} />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500">
                * Vé Banner Thường & Vé Banner Limit được lưu độc lập trong kho Hộp Tiếp Tế để chờ áp dụng khi ra mắt banner nhân vật.
              </p>
            </section>

            {/* Effect Packs & Claimed Weapons / Characters */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-600" />
                  <h3 className="font-display text-sm font-extrabold text-zinc-950">
                    Gói Hiệu Ứng Skin ({inv.effectPacks.length})
                  </h3>
                </div>
                {inv.effectPacks.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Đạt cấp 40 ở Hộp Tiếp Tế Cao Cấp để nhận gói hiệu ứng mùa này.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {inv.effectPacks.map((fx) => {
                      const preset = BP_AURA_PRESETS[fx.auraStyle] || BP_AURA_PRESETS.celestial;
                      const appliedSkins = Object.entries(inv.appliedEffectsBySkinId)
                        .filter(([, fxId]) => fxId === fx.id)
                        .map(([skinId]) => skins.find((s) => s.id === skinId))
                        .filter((s): s is Skin => Boolean(s));
                      return (
                        <div
                          key={fx.id}
                          className="rounded-[6px] bg-white border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-11 h-11 rounded-[6px] border border-slate-200 bg-white p-1 shrink-0 flex items-center justify-center relative overflow-hidden"
                              style={{ background: preset.glowCss }}
                            >
                              <img
                                src={BP_ICON_URLS.effect_pack}
                                alt={fx.name}
                                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-zinc-950 truncate">{fx.name}</p>
                              <p className="text-[11px] text-zinc-500 truncate">
                                {appliedSkins.length > 0
                                  ? `Đang áp: ${appliedSkins.map((s) => s.name).join(', ')}`
                                  : 'Chưa áp dụng lên skin nào'}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEffectApplyModalId(fx.id);
                              setSelectedSkinForFx(selectableSkinsForEffect[0]?.id || '');
                            }}
                            className="rounded-full bg-zinc-900 hover:bg-[#F5EC2B] hover:text-zinc-950 px-3.5 py-1.5 text-[11px] font-bold text-white transition-colors"
                          >
                            Áp Dụng Skin
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {Object.keys(inv.appliedEffectsBySkinId).length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    {Object.entries(inv.appliedEffectsBySkinId).map(([skinId, fxId]) => {
                      const sk = skins.find((s) => s.id === skinId);
                      const fx = inv.effectPacks.find((p) => p.id === fxId);
                      if (!sk || !fx) return null;
                      return (
                        <div
                          key={skinId}
                          className="flex items-center justify-between text-[11px] text-zinc-700"
                        >
                          <span className="truncate">
                            <strong>{sk.name}</strong> · {fx.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveEffectPack(skinId)}
                            className="text-rose-600 hover:text-rose-800 inline-flex items-center gap-1 font-bold"
                          >
                            <Trash2 className="w-3 h-3" />
                            Gỡ
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-[8px] bg-white/95 border border-slate-300 shadow-[0_10px_28px_rgba(0,0,0,0.12)] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Swords className="w-4 h-4 text-amber-600" />
                  <h3 className="font-display text-sm font-extrabold text-zinc-950">
                    Bộ Sưu Tập Từ Rương ({inv.ownedOdoramentaIds.length + (inv.ownedCharacterIds?.length || 0)})
                  </h3>
                </div>
                {inv.ownedOdoramentaIds.length === 0 && (inv.ownedCharacterIds?.length || 0) === 0 ? (
                  <p className="text-xs text-zinc-500">
                    Mở Rương Vũ Khí 4★/5★ hoặc Rương Char để lưu vật phẩm vào đây.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inv.ownedOdoramentaIds.map((id) => {
                      const w = weapons.find((wp) => wp.id === id);
                      return (
                        <div
                          key={id}
                          className="rounded-[6px] bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-bold text-zinc-900 truncate">
                            {w?.name || id}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-amber-600">
                            {w ? `${w.rarity}★ Vũ Khí` : 'Vũ Khí'}
                          </span>
                        </div>
                      );
                    })}
                    {(inv.ownedCharacterIds || []).map((name) => (
                      <div
                        key={name}
                        className="rounded-[6px] bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-bold text-zinc-900 inline-flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-sky-600" />
                          {name}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-sky-600">
                          Nhân Vật
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      {/* ================================================================= */}
      {/* PURCHASE / UNLOCK MODAL (Exact 2-band style from image_7998e80a)  */}
      {/* ================================================================= */}
      {showPurchaseModal && (
        <div
          data-testid="bp-purchase-modal"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 md:p-6 overflow-y-auto"
          onClick={() => setShowPurchaseModal(false)}
        >
          <div
            className="relative w-full max-w-[1040px] space-y-4 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Modal Title Bar */}
            <div className="flex items-center justify-between text-white px-1">
              <div className="flex items-center gap-3">
                <BattlePassBadge size="sm" />
                <div>
                  <h2 className="font-display text-lg font-extrabold tracking-wide">
                    Mở Khóa Hộp Tiếp Tế · Ver {season.versionRange}
                  </h2>
                  <p className="text-xs text-zinc-300 inline-flex items-center gap-1.5">
                    <span>Ngọc Đặc Biệt hiện có:</span>
                    <img src="/assets/icons/stone_star.png" alt="" className="w-4 h-4 object-contain" />
                    <strong className="text-[#F5EC2B] font-mono">{wallet.stoneStar.toLocaleString('vi-VN')}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng mở khóa"
                onClick={() => setShowPurchaseModal(false)}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* BAND 1: HỘP TIẾP TẾ CAO CẤP (Yellow Stripe) */}
            <div className="relative rounded-[6px] overflow-hidden border border-white/25 shadow-[0_18px_48px_rgba(0,0,0,0.45)] flex">
              {/* Left acid-yellow stripe */}
              <div className="w-2.5 md:w-3.5 bg-[#F5EC2B] shrink-0" />
              <div className="flex-1 bg-gradient-to-r from-[#DCDDE2] via-[#ECEEF2] to-[#CFD2D8] relative overflow-hidden">
                {/* Giant subtle background watermark */}
                <span
                  aria-hidden
                  className="pointer-events-none select-none absolute left-6 bottom-2 font-mono text-[68px] font-black tracking-widest text-black/[0.045] leading-none"
                >
                  SUPPLY
                </span>

                {/* Dark Header Strip */}
                <div className="bg-gradient-to-r from-[#26272B] via-[#313339] to-[#26272B] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-sm md:text-base font-extrabold">
                      Hộp Tiếp Tế Cao Cấp
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[3px] bg-lime-400/20 border border-lime-400/50 px-2 py-0.5 text-[11px] font-bold text-[#D9F99D]">
                      Hoàn trả {totals.refundNormalStones} Đá Thường
                    </span>
                  </div>
                  <span className="text-xs font-mono text-zinc-200">
                    Mở khóa 80 cấp trả phí · +{totals.paidGems} Ngọc
                  </span>
                </div>

                {/* Horizontal Items + All Rewards + Buy CTA */}
                <div className="relative z-10 p-3 md:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      { label: 'Skin Battle Pass 5★', badge: 'Lv.50', icon: heroImageUrl, isSkin: true },
                      { label: 'Rương VK 4★ (1/4)', badge: 'Lv.30', icon: CHEST_WEAPON_ICON },
                      { label: 'Rương VK 5★ (1/4)', badge: 'Lv.70', icon: CHEST_WEAPON_ICON },
                      { label: 'Gói Hiệu Ứng Skin', badge: 'Lv.40', icon: BP_ICON_URLS.effect_pack },
                      { label: `Đá Thường ×${totals.refundNormalStones}`, badge: 'Tổng', icon: BP_ICON_URLS.stone_normal },
                    ].map((card) => (
                      <div key={card.label} className="flex flex-col items-center text-center gap-1">
                        <span className="text-[10px] font-mono font-bold text-zinc-600 inline-flex items-center gap-0.5">
                          <Lock className="w-2.5 h-2.5" />
                          {card.badge}
                        </span>
                        <div className="w-full h-[84px] rounded-[4px] bg-white/90 border border-slate-300/90 shadow-sm flex items-center justify-center p-1.5 overflow-hidden">
                          <img
                            src={card.icon}
                            alt={card.label}
                            className={
                              card.isSkin
                                ? 'w-full h-full object-cover object-top rounded-[3px]'
                                : 'w-14 h-14 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.2)]'
                            }
                          />
                        </div>
                        <span className="text-[11px] font-bold text-zinc-900 leading-tight line-clamp-1">
                          {card.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Dark right "All Rewards" & Buy button */}
                  <div className="flex lg:flex-col items-stretch gap-2 shrink-0 lg:w-[156px]">
                    <button
                      type="button"
                      onClick={() => setShowAllRewardsModal(true)}
                      className="flex-1 rounded-[4px] bg-[#202124] hover:bg-zinc-800 text-white px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors"
                    >
                      <Search className="w-3.5 h-3.5 text-[#F5EC2B]" />
                      Tất Cả Quà
                    </button>
                    <button
                      type="button"
                      data-testid="bp-buy-standard"
                      disabled={progress.unlocked}
                      onClick={() => {
                        onUnlockSeason(season, 'standard');
                        setShowPurchaseModal(false);
                      }}
                      className="flex-1 rounded-[4px] bg-[#F5EC2B] hover:bg-yellow-300 disabled:bg-zinc-400 disabled:text-zinc-700 text-zinc-950 px-3 py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                    >
                      <img src="/assets/icons/stone_star.png" alt="" className="w-4 h-4 object-contain" />
                      {progress.unlocked
                        ? 'Đã Mở Khóa'
                        : `${season.unlockPriceNormalStones.toLocaleString('vi-VN')} Ngọc`}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* BAND 2: GÓI TIẾP TẾ PLUS (Crimson Red Stripe) */}
            <div className="relative rounded-[6px] overflow-hidden border border-white/25 shadow-[0_18px_48px_rgba(0,0,0,0.45)] flex">
              {/* Left crimson stripe */}
              <div className="w-2.5 md:w-3.5 bg-[#E11D48] shrink-0" />
              <div className="flex-1 bg-gradient-to-r from-[#DCDDE2] via-[#ECEEF2] to-[#CFD2D8] relative overflow-hidden">
                <span
                  aria-hidden
                  className="pointer-events-none select-none absolute left-6 bottom-2 font-mono text-[68px] font-black tracking-widest text-black/[0.045] leading-none"
                >
                  CUSTOM
                </span>

                {/* Dark Header Strip */}
                <div className="bg-gradient-to-r from-[#26272B] via-[#313339] to-[#26272B] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-sm md:text-base font-extrabold">
                      Gói Tiếp Tế Plus
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[3px] bg-rose-500/25 border border-rose-400/60 px-2 py-0.5 text-[11px] font-bold text-rose-200">
                      ƯU ĐÃI TỐI ĐA
                    </span>
                  </div>
                  <span className="text-xs font-mono text-zinc-200">
                    Bao gồm toàn bộ Hộp Cao Cấp + quà nhận ngay
                  </span>
                </div>

                {/* Horizontal Items + Red NHẬN NGAY Tags */}
                <div className="relative z-10 p-3 md:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      { label: `+${plusBonusLevels} Cấp Ngay`, instant: true, icon: BP_ICON_URLS.upgrade_core },
                      { label: 'Rương Tài Nguyên ×1', instant: true, icon: CHEST_RESOURCE_ICON },
                      { label: 'Đá Thường ×200', instant: true, icon: BP_ICON_URLS.stone_normal },
                      { label: 'Rương Char Tự Chọn', badge: 'Lv.60', icon: CHEST_CHARACTER_ICON },
                      { label: 'Rương VK 5★ (1/4)', badge: 'Lv.70', icon: CHEST_WEAPON_ICON },
                    ].map((card) => (
                      <div key={card.label} className="flex flex-col items-center text-center gap-1">
                        {card.instant ? (
                          <span className="w-full rounded-[2px] bg-[#E11D48] text-white text-[10px] font-extrabold tracking-wide py-0.5 text-center shadow-sm">
                            ✓ NHẬN NGAY
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold text-zinc-600 inline-flex items-center gap-0.5 py-0.5">
                            <Lock className="w-2.5 h-2.5" />
                            {card.badge}
                          </span>
                        )}
                        <div
                          className={`w-full h-[84px] rounded-[4px] bg-white/95 border shadow-sm flex items-center justify-center p-1.5 overflow-hidden ${
                            card.instant ? 'border-rose-400/80' : 'border-slate-300/90'
                          }`}
                        >
                          <img
                            src={card.icon}
                            alt={card.label}
                            className="w-14 h-14 object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.2)]"
                          />
                        </div>
                        <span className="text-[11px] font-bold text-zinc-900 leading-tight line-clamp-1">
                          {card.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Dark right "All Rewards" & Crimson Buy button */}
                  <div className="flex lg:flex-col items-stretch gap-2 shrink-0 lg:w-[156px]">
                    <button
                      type="button"
                      onClick={() => setShowAllRewardsModal(true)}
                      className="flex-1 rounded-[4px] bg-[#202124] hover:bg-zinc-800 text-white px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold transition-colors"
                    >
                      <Search className="w-3.5 h-3.5 text-rose-400" />
                      Tất Cả Quà
                    </button>
                    <button
                      type="button"
                      data-testid="bp-buy-plus"
                      disabled={progress.unlocked}
                      onClick={() => {
                        onUnlockSeason(season, 'plus');
                        setShowPurchaseModal(false);
                      }}
                      className="flex-1 rounded-[4px] bg-[#E11D48] hover:bg-rose-500 disabled:bg-zinc-400 disabled:text-zinc-700 text-white px-3 py-2.5 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                    >
                      <img src="/assets/icons/stone_star.png" alt="" className="w-4 h-4 object-contain" />
                      {progress.unlocked
                        ? 'Đã Mở Khóa'
                        : `${plusPrice.toLocaleString('vi-VN')} Ngọc`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ALL REWARDS SUMMARY MODAL */}
      {showAllRewardsModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAllRewardsModal(false)}
        >
          <div
            className="w-full max-w-[680px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">
                Tổng Hợp Phần Thưởng 80 Cấp · {season.versionRange}
              </h3>
              <button
                type="button"
                onClick={() => setShowAllRewardsModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#ECEEF1]">
              {[
                { label: 'Đá Hoàn Trả', val: totals.refundNormalStones, icon: BP_ICON_URLS.stone_normal },
                { label: 'Ngọc Đặc Biệt', val: totals.paidGems, icon: BP_ICON_URLS.stone_star },
                { label: 'Vé Thường (Free)', val: totals.freeStandardTickets, icon: BP_ICON_URLS.ticket_standard },
                { label: 'Vé Limit (Paid)', val: totals.paidLimitTickets, icon: BP_ICON_URLS.ticket_limit },
                { label: 'Vé Quay Skin', val: totals.freeSkinTickets + totals.paidSkinTickets, icon: BP_ICON_URLS.ticket_skin },
                { label: 'Skin Battle Pass 5★', val: totals.skinCount, icon: heroImageUrl },
                { label: 'Rương Vũ Khí 4★/5★', val: totals.odoramentaChestCount, icon: CHEST_WEAPON_ICON },
                { label: 'Gói Hiệu Ứng', val: totals.effectPackCount, icon: BP_ICON_URLS.effect_pack },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[6px] bg-white border border-slate-200 p-3 flex flex-col items-center text-center gap-1.5"
                >
                  <img src={stat.icon} alt="" className="w-10 h-10 object-contain rounded-[4px]" />
                  <span className="font-mono text-base font-extrabold text-zinc-950 tabular-nums">
                    {stat.val.toLocaleString('vi-VN')}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-600">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BUY LEVELS MODAL */}
      {buyLevelModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBuyLevelModal(false)}
        >
          <div
            className="w-full max-w-[400px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">Mua Cấp Tiếp Tế</h3>
              <button type="button" onClick={() => setBuyLevelModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-600 font-medium">Số cấp muốn mua</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBuyCount((c) => Math.max(1, c - 1))}
                    className="w-8 h-8 rounded-[4px] bg-slate-100 hover:bg-slate-200 font-bold"
                  >
                    −
                  </button>
                  <span className="font-mono font-extrabold text-lg w-8 text-center tabular-nums">
                    {buyCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBuyCount((c) =>
                        Math.min(Math.max(1, BATTLE_PASS_MAX_LEVEL - progress.level), c + 1)
                      )
                    }
                    className="w-8 h-8 rounded-[4px] bg-slate-100 hover:bg-slate-200 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="rounded-[6px] bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-zinc-600">Chi phí ({BATTLE_PASS_LEVEL_BUY_COST} Đá/cấp)</span>
                <span className="font-mono font-extrabold text-zinc-950 inline-flex items-center gap-1">
                  <img src="/assets/icons/stone_normal.png" alt="" className="w-4 h-4 object-contain" />
                  {(buyCount * BATTLE_PASS_LEVEL_BUY_COST).toLocaleString('vi-VN')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onBuyLevels(season, buyCount);
                  setBuyLevelModal(false);
                }}
                className="w-full rounded-full bg-[#F5EC2B] hover:bg-yellow-300 py-2.5 text-sm font-extrabold text-zinc-950"
              >
                Xác Nhận Mua +{buyCount} Cấp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WEAPON CHEST PICKER MODAL (4★ 1/4, 5★ 1/4, or legacy Odoramenta) */}
      {weaponChestModal !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setWeaponChestModal(null)}
        >
          <div
            className="w-full max-w-[640px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={CHEST_WEAPON_ICON} alt="" className="w-7 h-7 object-contain" />
                <h3 className="font-display text-base font-extrabold">
                  {weaponChestModal === 4
                    ? 'Rương Vũ Khí 4★ (Chọn 1 trong 4)'
                    : weaponChestModal === 5
                    ? 'Rương Vũ Khí 5★ (Chọn 1 trong 4)'
                    : 'Rương Odoramenta Tự Chọn'}
                </h3>
              </div>
              <button type="button" onClick={() => setWeaponChestModal(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 bg-[#ECEEF1]">
              {activeWeaponModalList.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-6">
                  Chưa có vũ khí nào trong danh sách. Hãy thêm ở mục Quản Trị → Hộp Tiếp Tế.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeWeaponModalList.map((w) => {
                    const selected = selectedWeaponId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedWeaponId(w.id)}
                        className={`rounded-[6px] bg-white p-3 border text-left flex items-center gap-3 transition-all ${
                          selected
                            ? 'border-zinc-900 ring-2 ring-[#F5EC2B]'
                            : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={w.imageUrl || CHEST_WEAPON_ICON}
                          alt={w.name}
                          className="w-12 h-12 rounded-[4px] object-contain bg-slate-50 border border-slate-200 p-0.5 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-zinc-950 truncate">{w.name}</p>
                          <p className="text-[11px] font-mono text-amber-600">{w.rarity}★ · {w.weaponType}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                disabled={!selectedWeaponId}
                onClick={() => {
                  if (!selectedWeaponId) return;
                  if (weaponChestModal === 'legacy') {
                    onOpenOdoramentaChest(selectedWeaponId);
                  } else if (weaponChestModal === 4 || weaponChestModal === 5) {
                    onOpenWeaponChest(weaponChestModal, selectedWeaponId);
                  }
                  setWeaponChestModal(null);
                }}
                className="w-full rounded-full bg-[#F5EC2B] hover:bg-yellow-300 disabled:bg-slate-300 py-2.5 text-sm font-extrabold text-zinc-950"
              >
                Xác Nhận Nhận Vũ Khí
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHARACTER CHEST PICKER MODAL */}
      {charChestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCharChestModal(false)}
        >
          <div
            className="w-full max-w-[680px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={CHEST_CHARACTER_ICON} alt="" className="w-7 h-7 object-contain" />
                <h3 className="font-display text-base font-extrabold">Rương Char Tự Chọn</h3>
              </div>
              <button type="button" onClick={() => setCharChestModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 bg-[#ECEEF1] max-h-[65vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {characterPool.map((c) => {
                  const selected = selectedCharName === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedCharName(c.name)}
                      className={`rounded-[6px] bg-white p-2.5 border text-left flex items-center gap-2.5 transition-all ${
                        selected
                          ? 'border-zinc-900 ring-2 ring-[#F5EC2B]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={c.avatarUrl || c.e6ImageUrl || CHEST_CHARACTER_ICON}
                        alt={c.name}
                        className="w-10 h-10 rounded-[4px] object-cover object-top shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-zinc-950 truncate">{c.name}</p>
                        <p className="text-[10px] font-mono text-zinc-500 truncate">{c.element}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={!selectedCharName}
                onClick={() => {
                  if (!selectedCharName) return;
                  onOpenCharacterChest(selectedCharName);
                  setCharChestModal(false);
                }}
                className="w-full rounded-full bg-[#F5EC2B] hover:bg-yellow-300 disabled:bg-slate-300 py-2.5 text-sm font-extrabold text-zinc-950"
              >
                Xác Nhận Chọn Nhân Vật
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESOURCE CHEST PICKER MODAL */}
      {resourceChestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setResourceChestModal(false)}
        >
          <div
            className="w-full max-w-[620px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={CHEST_RESOURCE_ICON} alt="" className="w-7 h-7 object-contain" />
                <h3 className="font-display text-base font-extrabold">Rương Tài Nguyên Tự Chọn</h3>
              </div>
              <button type="button" onClick={() => setResourceChestModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#ECEEF1]">
              {RESOURCE_CHEST_CHOICES.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onOpenResourceChest(opt.id);
                    setResourceChestModal(false);
                  }}
                  className="rounded-[6px] bg-white border border-slate-200 hover:border-zinc-900 hover:ring-2 hover:ring-[#F5EC2B] p-3.5 flex flex-col items-center text-center gap-2 transition-all"
                >
                  <img src={opt.iconUrl} alt={opt.label} className="w-12 h-12 object-contain" />
                  <span className="font-mono text-sm font-extrabold text-amber-600">
                    {opt.amountLabel}
                  </span>
                  <span className="text-xs font-bold text-zinc-900 leading-tight">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* APPLY EFFECT PACK TO SKIN MODAL */}
      {effectApplyModalId && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEffectApplyModalId(null)}
        >
          <div
            className="w-full max-w-[540px] rounded-[8px] bg-white border border-slate-300 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-zinc-900 text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">Chọn Skin Áp Dụng Hiệu Ứng</h3>
              <button type="button" onClick={() => setEffectApplyModalId(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 bg-[#ECEEF1]">
              <select
                value={selectedSkinForFx}
                onChange={(e) => setSelectedSkinForFx(e.target.value)}
                className="w-full rounded-[6px] border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-zinc-900"
              >
                {selectableSkinsForEffect.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.character} — {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedSkinForFx}
                onClick={() => {
                  if (!selectedSkinForFx) return;
                  onApplyEffectPack(effectApplyModalId, selectedSkinForFx);
                  setEffectApplyModalId(null);
                }}
                className="w-full rounded-full bg-[#F5EC2B] hover:bg-yellow-300 py-2.5 text-sm font-extrabold text-zinc-950"
              >
                Áp Dụng Hiệu Ứng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
