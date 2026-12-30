import React, { useEffect, useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  Gem,
  Gift,
  Info,
  Layers,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CRYSTAL_CHEST_CHARACTER_NAMES,
  CRYSTAL_FIRST_SKIN_IMAGE,
  CHEST_CHARACTER_ICON,
  CRYSTAL_GEM_ICON,
  CRYSTAL_HARD_PITY,
  CRYSTAL_MULTI_STONE_PER_ROLL,
  CRYSTAL_MULTI_STONE_TOTAL,
  CRYSTAL_SHARD_DUPLICATE_AMOUNT,
  CRYSTAL_SHARD_FIVE_STAR_COST,
  CRYSTAL_SHARD_FOUR_STAR_COST,
  CRYSTAL_SHARDS_ICON,
  CRYSTAL_SINGLE_STONE_COST,
  CRYSTAL_SOFT_PITY_START,
  CRYSTAL_UPGRADE_MATERIALS,
  CURRENCY_META,
} from '../data/seedData';
import {
  CharacterProfile,
  CrystalMaterialKey,
  ElementKey,
  Skin,
  Wallet,
} from '../types';
import {
  pickNextRandomCrystalSkinIndex,
  resolveCrystalChestCharacters,
} from '../utils/elementKitTheme';
import {
  resolveCharacterElementKey,
  resolveCharacterPrimaryPortrait,
} from '../utils/elementMeta';
import {
  getCrystalGemDropProbability,
  getCurrencyBalance,
  resolveCrystalFiveStarShopSkins,
  resolveCrystalFourStarPoolSkins,
} from '../utils/gachaEngine';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';
import { CrystalArchCard } from './CrystalArchCard';
import { CrystalBadge } from './CrystalBadge';
import { CrystalChestModal } from './CrystalChestModal';
import { CrystalShopModal } from './CrystalShopModal';
import { CutoutImage } from './CutoutImage';

export const CRYSTAL_PERMANENT_BANNER_ID = 'banner-crystal-permanent';
export const CRYSTAL_ROTATION_INTERVAL_MS = 90_000; // 1.5 minutes random Crystal skin rotation

interface CrystalGachaPanelProps {
  skins: Skin[];
  characters: CharacterProfile[];
  wallet: Wallet;
  ownedSkinIds: string[];
  crystalPity: number;
  crystalTotalRolls: number;
  crystalChestCount: number;
  crystalChestPicks: Record<string, number>;
  crystalPoolSkinIds: string[];
  crystalChestCharacters?: string[];
  crystalMaterials: Record<string, number>;
  onCrystalRoll: (count: 1 | 5) => void;
  onOpenCrystalChest: (characterName: string) => void;
  onRedeemCrystalSkin: (skin: Skin) => void;
  onRedeemGemWithShards: () => void;
  onRedeemSkinWithShards: (skin: Skin, shardCost: number) => void;
  onSelectSkin: (skin: Skin) => void;
}

const MATERIAL_KEYS: CrystalMaterialKey[] = [
  'crystal_resin',
  'equip_core',
  'equip_whetstone',
  'starlight_dust',
];

export const CrystalGachaPanel: React.FC<CrystalGachaPanelProps> = ({
  skins,
  characters,
  wallet,
  ownedSkinIds,
  crystalPity,
  crystalTotalRolls,
  crystalChestCount,
  crystalChestPicks,
  crystalPoolSkinIds,
  crystalChestCharacters,
  crystalMaterials,
  onCrystalRoll,
  onOpenCrystalChest,
  onRedeemCrystalSkin,
  onRedeemGemWithShards,
  onRedeemSkinWithShards,
  onSelectSkin,
}) => {
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [chestModalOpen, setChestModalOpen] = useState(false);
  const [crystalShopOpen, setCrystalShopOpen] = useState(false);

  const fourStarPool = resolveCrystalFourStarPoolSkins(skins, crystalPoolSkinIds);
  const fiveStarShopPool = resolveCrystalFiveStarShopSkins(skins);
  const chestCharacterNames = resolveCrystalChestCharacters(
    crystalChestCharacters,
    CRYSTAL_CHEST_CHARACTER_NAMES
  );

  // Rotate strictly among skins tagged Crystal every 1.5 minutes
  const crystalTaggedSkins = useMemo(
    () => skins.filter((s) => isCrystalSkin(s)),
    [skins]
  );

  const [spotlightIndex, setSpotlightIndex] = useState<number>(() =>
    crystalTaggedSkins.length > 1
      ? Math.floor(Math.random() * crystalTaggedSkins.length)
      : 0
  );

  useEffect(() => {
    if (spotlightIndex >= crystalTaggedSkins.length) {
      setSpotlightIndex(0);
    }
  }, [crystalTaggedSkins.length, spotlightIndex]);

  useEffect(() => {
    if (crystalTaggedSkins.length <= 1) return;
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) =>
        pickNextRandomCrystalSkinIndex(crystalTaggedSkins.length, prev)
      );
    }, CRYSTAL_ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [crystalTaggedSkins.length]);

  const spotlightSkin = crystalTaggedSkins[spotlightIndex] ?? crystalTaggedSkins[0];
  const heroArtUrl = spotlightSkin?.imageUrl || CRYSTAL_FIRST_SKIN_IMAGE;

  const findCharacterElementKey = (charName: string): ElementKey => {
    const profile = characters.find(
      (c) => c.name.trim().toLowerCase() === charName.trim().toLowerCase()
    );
    return profile ? resolveCharacterElementKey(profile) : 'quantum';
  };

  const stoneBalance = getCurrencyBalance(wallet, 'stone_normal');
  const gemBalance = getCurrencyBalance(wallet, 'crystal_gem');
  const shardsBalance = getCurrencyBalance(wallet, 'crystal_shards');

  const nextProb = getCrystalGemDropProbability(crystalPity);
  const nextPctLabel =
    nextProb >= 1 ? '100%' : nextProb >= 0.05 ? '5.0%' : '0.15%';
  const inSoftPity =
    crystalPity + 1 >= CRYSTAL_SOFT_PITY_START &&
    crystalPity + 1 < CRYSTAL_HARD_PITY;
  const atHardPity = crystalPity + 1 >= CRYSTAL_HARD_PITY;
  const pityRatio = Math.min(1, Math.max(0, crystalPity / CRYSTAL_HARD_PITY));

  // Semicircular SVG arc gauge metrics (radius 64, circumference / 2 ≈ 201)
  const arcRadius = 64;
  const halfCircumference = Math.PI * arcRadius;
  const arcDashOffset = halfCircumference * (1 - pityRatio);

  const shardSkinLeft = fiveStarShopPool[0] || fourStarPool[0];
  const shardSkinTopRight = fiveStarShopPool[1] || fourStarPool[1];
  const shardSkinLowerLeft = fourStarPool[0] || fiveStarShopPool[0];
  const shardSkinLowerRight = fourStarPool[1] || fourStarPool[2];

  return (
    <div
      className="space-y-5 max-w-[1120px] mx-auto w-full"
      data-testid="crystal-gacha-panel"
    >
      {/* Luxury Celestial Stage inspired by Mythic Draw Showcase */}
      <section
        aria-label="Banner Gacha Trang Phục Crystal Vĩnh Viễn"
        className="relative w-full rounded-3xl overflow-hidden border border-indigo-300/35 shadow-[0_28px_70px_rgba(10,17,40,0.48)] text-white min-h-[580px] sm:min-h-[600px] flex flex-col justify-between"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 46% 38%, rgba(125, 162, 238, 0.36) 0%, rgba(46, 68, 121, 0.48) 38%, rgba(24, 41, 82, 0.92) 72%, #0A1128 100%)',
        }}
      >
        {/* Celestial Stars & Luminous Horizon Clouds SVG */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-x-0 bottom-0 h-44"
            style={{
              background:
                'radial-gradient(ellipse 80% 70% at 50% 100%, rgba(196, 181, 253, 0.22) 0%, rgba(56, 189, 248, 0.08) 45%, transparent 78%)',
            }}
          />
          <div className="absolute top-12 left-[18%] w-1.5 h-1.5 rounded-full bg-amber-200/80 animate-pulse" />
          <div className="absolute top-24 left-[56%] w-1 h-1 rounded-full bg-sky-200/75" />
          <div className="absolute top-16 right-[22%] w-1.5 h-1.5 rounded-full bg-purple-200/80 animate-pulse" />
          <div className="absolute top-40 left-[12%] w-1 h-1 rounded-full bg-white/60" />

          {/* Architectural Celestial Columns Framing Stage */}
          <div className="hidden md:block absolute top-0 bottom-0 left-[23%] w-px bg-gradient-to-b from-amber-200/25 via-indigo-200/15 to-transparent" />
          <div className="hidden md:block absolute top-0 bottom-0 right-[29%] w-px bg-gradient-to-b from-amber-200/25 via-indigo-200/15 to-transparent" />

          {/* Floating Midground Astrolabe Rings (Left & Right) */}
          <svg
            viewBox="0 0 120 120"
            className="hidden md:block absolute left-10 top-1/2 -translate-y-1/2 w-28 h-28 opacity-45"
          >
            <circle cx="60" cy="60" r="46" fill="none" stroke="#E2C792" strokeWidth="1.5" />
            <circle
              cx="60"
              cy="60"
              r="34"
              fill="none"
              stroke="#93C5FD"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <circle cx="60" cy="60" r="8" fill="#FDE68A" fillOpacity="0.8" />
          </svg>

          {/* Grand Rotating Astrolabe Zodiac Backdrop behind Bertha */}
          <svg
            viewBox="0 0 520 520"
            className="absolute left-1/2 lg:left-[44%] top-[44%] -translate-x-1/2 -translate-y-1/2 w-[420px] sm:w-[500px] h-[420px] sm:h-[500px] opacity-60 animate-gacha-clock-cw"
            style={{ animationDuration: '46s' }}
          >
            <defs>
              <linearGradient id="crystalAstrolabeGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#93C5FD" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#DDD6FE" stopOpacity="0.8" />
              </linearGradient>
            </defs>
            <circle
              cx="260"
              cy="260"
              r="236"
              fill="none"
              stroke="url(#crystalAstrolabeGold)"
              strokeWidth="2.5"
            />
            <circle
              cx="260"
              cy="260"
              r="210"
              fill="none"
              stroke="#E2C792"
              strokeWidth="1.2"
              strokeDasharray="8 6"
              strokeOpacity="0.65"
            />
            <circle
              cx="260"
              cy="260"
              r="168"
              fill="none"
              stroke="#BAE6FD"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
            {Array.from({ length: 12 }).map((_, idx) => (
              <g key={idx} transform={`rotate(${idx * 30} 260 260)`}>
                <line
                  x1="260"
                  y1="24"
                  x2="260"
                  y2="50"
                  stroke="#FDE68A"
                  strokeWidth="1.5"
                  strokeOpacity="0.75"
                />
                <polygon
                  points="260,12 264,20 260,25 256,20"
                  fill="#FEF3C7"
                  fillOpacity="0.85"
                />
              </g>
            ))}
          </svg>
        </div>

        {/* TOP BAR: Left Hero Identity & Cutout CRYSTAL Crest | Right Wallet & Shop Utilities */}
        <div className="relative z-20 p-4 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          {/* Top-Left Identity */}
          <div className="space-y-1.5 max-w-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/60 backdrop-blur-md border border-indigo-200/30 px-3 py-1 text-[11px] font-semibold text-indigo-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Vĩnh Viễn · Quay Bằng Ngọc Trực Tiếp</span>
            </div>
            <div key={spotlightSkin?.id || 'default-crystal-hero'} className="animate-crystal-spotlight-in">
              <p className="text-sm sm:text-base font-bold tracking-wide text-amber-200/95">
                {spotlightSkin?.character || 'Bertha'}
              </p>
              <h2
                data-testid="crystal-spotlight-name"
                className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight drop-shadow-[0_3px_14px_rgba(10,17,40,0.9)]"
              >
                {spotlightSkin?.name || 'Nguyệt Mộng Pha Lê'}
              </h2>
            </div>
            <div className="pt-0.5 flex flex-wrap items-center gap-2.5">
              <CrystalBadge size="md" surface="dark" />
              <span className="text-xs font-semibold text-sky-200/90">
                Bậc {formatSkinTierLabel(spotlightSkin?.tier || 'crystal')}
              </span>
              {crystalTaggedSkins.length > 1 && (
                <span className="text-[11px] font-mono text-purple-200/80 tabular-nums">
                  ({spotlightIndex + 1}/{crystalTaggedSkins.length} · tự đổi ngẫu nhiên)
                </span>
              )}
            </div>
          </div>

          {/* Top-Right Compact Currency Pills & Action Buttons */}
          <div className="flex flex-col items-start lg:items-end gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {/* Ngọc Thường */}
              <div
                className="inline-flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-white/20 pl-2 pr-3 py-1 shadow-lg"
                title="Ngọc Thường dùng quay Crystal"
              >
                <img
                  src={CURRENCY_META.stone_normal.icon}
                  alt="Ngọc Thường"
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span
                  data-testid="crystal-normal-stone-balance"
                  className="font-mono text-xs font-bold tabular-nums text-white"
                >
                  {stoneBalance.toLocaleString('vi-VN')}
                </span>
              </div>

              {/* Crystal Shards (Cutout) */}
              <div
                className="inline-flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-purple-300/35 pl-2 pr-3 py-1 shadow-lg"
                title="Crystal Shards (nhận +100 khi trùng skin)"
              >
                <CutoutImage
                  src={CRYSTAL_SHARDS_ICON}
                  alt="Crystal Shards"
                  autoCrop
                  maxDimension={160}
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span
                  data-testid="crystal-shards-balance"
                  className="font-mono text-xs font-bold tabular-nums text-purple-100"
                >
                  {shardsBalance.toLocaleString('vi-VN')}
                </span>
              </div>

              {/* Đá Quý Crystal (Cutout) */}
              <div
                className="inline-flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-sky-300/45 pl-2 pr-3 py-1 shadow-lg"
                title="Đá Quý Crystal"
              >
                <CutoutImage
                  src={CRYSTAL_GEM_ICON}
                  alt="Đá Quý Crystal"
                  autoCrop
                  maxDimension={160}
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span
                  data-testid="crystal-gem-balance"
                  className="font-mono text-xs font-bold tabular-nums text-sky-100"
                >
                  {gemBalance.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCrystalShopOpen(true)}
                data-testid="open-crystal-shop-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500/90 via-purple-600/90 to-sky-600/90 hover:from-indigo-400 hover:to-sky-500 border border-sky-200/50 px-3.5 py-2 text-xs font-bold text-white shadow-lg transition-all whitespace-nowrap"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop Đá Quý & Shard</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRatesModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-white/20 px-3 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <Info className="w-3.5 h-3.5 text-sky-300" />
                <span>Tỉ lệ</span>
              </button>
            </div>
          </div>
        </div>

        {/* CENTER STAGE: Bertha Cutout Hero + Right Floating Faceted Crystal Shard Mosaic */}
        <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-center gap-4 px-4 sm:px-6 py-1">
          {/* Center-Left Floating Cutout Character Artwork on Glowing Pedestal */}
          <div className="lg:col-span-7 relative flex flex-col items-center justify-center min-h-[280px] sm:min-h-[340px]">
            {/* Glowing Rune Pedestal Ring */}
            <div
              className="pointer-events-none absolute bottom-1 w-72 sm:w-96 h-16 rounded-[100%] border border-amber-200/55 shadow-[0_0_45px_rgba(167,139,250,0.45)]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(196,181,253,0.36) 0%, rgba(56,189,248,0.16) 55%, rgba(15,23,42,0.5) 100%)',
              }}
            />

            <button
              type="button"
              onClick={() => spotlightSkin && onSelectSkin(spotlightSkin)}
              className="group relative z-10 flex items-center justify-center focus:outline-none transition-transform duration-300 hover:scale-[1.03]"
              title={
                spotlightSkin
                  ? `Xem chi tiết ${spotlightSkin.name}`
                  : 'Nguyệt Mộng Pha Lê'
              }
            >
              <div
                key={spotlightSkin?.id || 'default-crystal-art'}
                className="animate-crystal-spotlight-in"
              >
                <CutoutImage
                  src={heroArtUrl}
                  alt={spotlightSkin?.name || 'Nguyệt Mộng Pha Lê'}
                  autoCrop
                  maxDimension={1080}
                  data-testid="crystal-banner-hero-img"
                  className="w-64 h-64 sm:w-[340px] sm:h-[340px] object-contain drop-shadow-[0_22px_36px_rgba(15,23,42,0.75)] animate-crystal-float select-none"
                />
              </div>
            </button>
          </div>

          {/* Right Floating Faceted Crystal Shards Mosaic (Inspired by Reference Cluster) */}
          <div
            data-testid="crystal-shard-mosaic"
            className="lg:col-span-5 relative flex flex-col items-center justify-center py-2"
          >
            <div className="relative w-72 h-64 sm:w-80 sm:h-72 select-none">
              {/* Top-Right Faceted Shard: Gladius 5★ */}
              {shardSkinTopRight && (
                <button
                  type="button"
                  onClick={() => onSelectSkin(shardSkinTopRight)}
                  title={`${shardSkinTopRight.character} · ${shardSkinTopRight.name} (1,100 Shard)`}
                  className="group absolute top-0 right-0 w-36 h-28 transition-transform duration-300 hover:scale-105"
                  style={{
                    clipPath: 'polygon(14% 6%, 98% 2%, 86% 90%, 4% 96%)',
                    background:
                      'linear-gradient(135deg, rgba(192,132,252,0.75), rgba(79,70,229,0.55))',
                    padding: '2px',
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-hidden bg-slate-900"
                    style={{ clipPath: 'polygon(14% 6%, 98% 2%, 86% 90%, 4% 96%)' }}
                  >
                    <img
                      src={shardSkinTopRight.imageUrl}
                      alt={shardSkinTopRight.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100"
                    />
                    <span className="absolute bottom-2 right-5 whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 shadow-sm">
                      {shardSkinTopRight.character} 5★
                    </span>
                  </div>
                </button>
              )}

              {/* Upper-Left Faceted Shard: Janelle 5★ */}
              {shardSkinLeft && (
                <button
                  type="button"
                  onClick={() => onSelectSkin(shardSkinLeft)}
                  title={`${shardSkinLeft.character} · ${shardSkinLeft.name} (1,100 Shard)`}
                  className="group absolute top-6 left-2 w-24 h-24 transition-transform duration-300 hover:scale-105"
                  style={{
                    clipPath: 'polygon(0% 18%, 88% 4%, 96% 88%, 22% 100%)',
                    background:
                      'linear-gradient(135deg, rgba(224,179,255,0.75), rgba(109,40,217,0.55))',
                    padding: '2px',
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-hidden bg-slate-900"
                    style={{ clipPath: 'polygon(0% 18%, 88% 4%, 96% 88%, 22% 100%)' }}
                  >
                    <img
                      src={shardSkinLeft.imageUrl}
                      alt={shardSkinLeft.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100"
                    />
                    <span className="absolute bottom-1 left-3 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      {shardSkinLeft.character}
                    </span>
                  </div>
                </button>
              )}

              {/* Center Dominant Faceted Crystal Gem Shard */}
              <button
                type="button"
                onClick={() => setCrystalShopOpen(true)}
                title="Mở Shop Đá Quý Crystal & Crystal Shards"
                className="group absolute top-20 left-1/2 -translate-x-1/2 w-36 h-36 z-10 transition-transform duration-300 hover:scale-105 drop-shadow-[0_14px_28px_rgba(139,92,246,0.55)]"
                style={{
                  clipPath: 'polygon(6% 18%, 96% 4%, 72% 96%, 22% 76%)',
                  background:
                    'linear-gradient(145deg, rgba(243,232,255,0.88), rgba(139,92,246,0.78), rgba(56,189,248,0.65))',
                  padding: '2.5px',
                }}
              >
                <div
                  className="w-full h-full flex flex-col items-center justify-center relative overflow-hidden"
                  style={{
                    clipPath: 'polygon(6% 18%, 96% 4%, 72% 96%, 22% 76%)',
                    background:
                      'linear-gradient(155deg, rgba(49,27,104,0.92) 0%, rgba(109,40,217,0.78) 52%, rgba(30,64,175,0.9) 100%)',
                  }}
                >
                  <CutoutImage
                    src={CRYSTAL_GEM_ICON}
                    alt="Đá Quý Crystal"
                    autoCrop
                    maxDimension={280}
                    className="w-16 h-16 object-contain drop-shadow-[0_4px_12px_rgba(125,211,252,0.85)]"
                  />
                  <span className="text-[10px] font-bold text-sky-100 tracking-wide mt-0.5">
                    Đá Quý
                  </span>
                </div>
              </button>

              {/* Lower-Right 4★ Pool Faceted Shard */}
              {shardSkinLowerRight && (
                <button
                  type="button"
                  onClick={() => onSelectSkin(shardSkinLowerRight)}
                  title={`${shardSkinLowerRight.name} (Pool 4★)`}
                  className="group absolute bottom-5 right-3 w-24 h-24 transition-transform duration-300 hover:scale-105"
                  style={{
                    clipPath: 'polygon(14% 8%, 96% 24%, 74% 96%, 0% 78%)',
                    background:
                      'linear-gradient(135deg, rgba(196,181,253,0.7), rgba(79,70,229,0.5))',
                    padding: '2px',
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-hidden bg-slate-900"
                    style={{ clipPath: 'polygon(14% 8%, 96% 24%, 74% 96%, 0% 78%)' }}
                  >
                    <img
                      src={shardSkinLowerRight.imageUrl}
                      alt={shardSkinLowerRight.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100"
                    />
                  </div>
                </button>
              )}

              {/* Bottom-Left 4★ Pool Faceted Shard */}
              {shardSkinLowerLeft && (
                <button
                  type="button"
                  onClick={() => onSelectSkin(shardSkinLowerLeft)}
                  title={`${shardSkinLowerLeft.name} (Pool 4★)`}
                  className="group absolute bottom-2 left-6 w-24 h-24 transition-transform duration-300 hover:scale-105"
                  style={{
                    clipPath: 'polygon(22% 4%, 98% 26%, 68% 98%, 2% 62%)',
                    background:
                      'linear-gradient(135deg, rgba(167,139,250,0.7), rgba(56,189,248,0.5))',
                    padding: '2px',
                  }}
                >
                  <div
                    className="relative w-full h-full overflow-hidden bg-slate-900"
                    style={{ clipPath: 'polygon(22% 4%, 98% 26%, 68% 98%, 2% 62%)' }}
                  >
                    <img
                      src={shardSkinLowerLeft.imageUrl}
                      alt={shardSkinLowerLeft.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100"
                    />
                  </div>
                </button>
              )}
            </div>

            <p className="text-[11px] font-semibold text-purple-100/90 text-center max-w-xs">
              Trùng skin trong pool nhận{' '}
              <strong className="text-sky-200 font-mono">
                +{CRYSTAL_SHARD_DUPLICATE_AMOUNT} Crystal Shards
              </strong>
            </p>
          </div>
        </div>

        {/* BOTTOM DOCK: Chest Milestone Track + Curved Semicircular Luck/Pity Arc + Golden Quay ×1 / ×5 */}
        <div className="relative z-20 px-4 sm:px-6 pb-5 pt-2 bg-gradient-to-t from-[#080E22]/95 via-[#0B1430]/75 to-transparent flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          {/* Bottom-Left: Chest Track */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setChestModalOpen(true)}
              data-testid="open-crystal-chest-btn"
              className="group flex items-center gap-3 rounded-2xl bg-slate-950/75 hover:bg-slate-900/95 border border-amber-300/45 px-4 py-2.5 shadow-lg transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/35 to-amber-400/25 border border-amber-300/50 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5 text-amber-300" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <span>Rương Nhân Vật Tự Chọn</span>
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-slate-950 tabular-nums">
                    ×{crystalChestCount}
                  </span>
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {chestCharacterNames.join(' · ')} · Đã quay {crystalTotalRolls} lượt
                </p>
              </div>
            </button>
          </div>

          {/* Bottom-Center: Curved Luck / Pity Arc Gauge */}
          <div
            data-testid="crystal-pity-card"
            className="flex flex-col items-center justify-end shrink-0"
          >
            <div className="relative w-44 h-24 flex flex-col items-center justify-end">
              <svg viewBox="0 0 160 88" className="w-44 h-24 overflow-visible">
                <defs>
                  <linearGradient id="crystalLuckArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="55%" stopColor="#A855F7" />
                    <stop offset="100%" stopColor="#FBBF24" />
                  </linearGradient>
                </defs>
                {/* Track arc */}
                <path
                  d="M 16 76 A 64 64 0 0 1 144 76"
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                {/* Filled progress arc */}
                <path
                  d="M 16 76 A 64 64 0 0 1 144 76"
                  fill="none"
                  stroke="url(#crystalLuckArcGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={halfCircumference}
                  strokeDashoffset={arcDashOffset}
                  className="transition-all duration-300"
                />
              </svg>

              <div className="absolute bottom-1 flex flex-col items-center text-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                  Pity Đá Quý
                </span>
                <span
                  data-testid="crystal-pity-counter"
                  className="font-display text-2xl font-bold text-white tabular-nums leading-none mt-0.5 drop-shadow"
                >
                  {crystalPity}
                  <span className="text-xs font-mono text-slate-300 font-semibold">
                    /{CRYSTAL_HARD_PITY}
                  </span>
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-200 text-center mt-0.5">
              Lượt kế:{' '}
              <strong
                className={`font-mono ${
                  atHardPity || inSoftPity ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                {nextPctLabel}
              </strong>{' '}
              · {atHardPity ? 'Chắc chắn nổ!' : inSoftPity ? 'Tăng tốc 5%!' : '185+ tăng 5% · 200 bảo hiểm'}
            </p>
          </div>

          {/* Bottom-Right: Pastel Crystal Gradient Quay ×1 & Quay ×5 CTAs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="crystal-roll-1-btn"
              onClick={() => onCrystalRoll(1)}
              className="relative sm:w-44 rounded-xl bg-gradient-to-r from-purple-200 via-indigo-200 to-sky-200 hover:from-purple-100 hover:to-sky-100 border border-white/90 text-slate-950 px-4 py-2.5 shadow-md shadow-purple-500/20 transition-all active:scale-[0.98] text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <img
                    src={CURRENCY_META.stone_normal.icon}
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                    {CRYSTAL_SINGLE_STONE_COST} Ngọc
                  </span>
                </div>
              </div>
              <p className="text-sm font-extrabold tracking-tight mt-0.5 whitespace-nowrap text-slate-950">
                Quay ×1
              </p>
            </button>

            <button
              type="button"
              data-testid="crystal-roll-5-btn"
              onClick={() => onCrystalRoll(5)}
              className="relative sm:w-52 rounded-xl bg-gradient-to-r from-purple-300 via-indigo-200 to-sky-200 hover:from-purple-200 hover:to-sky-100 border border-white text-slate-950 px-4 py-2.5 shadow-lg shadow-purple-500/25 transition-all active:scale-[0.98] text-left"
            >
              <span className="absolute -top-2.5 left-3 rounded-md bg-gradient-to-r from-indigo-600 to-purple-600 border border-purple-200 px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
                -10% · {CRYSTAL_MULTI_STONE_PER_ROLL}/lần
              </span>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <div className="flex items-center gap-1.5">
                  <img
                    src={CURRENCY_META.stone_normal.icon}
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                  <span className="font-mono text-xs font-bold tabular-nums text-slate-900">
                    {CRYSTAL_MULTI_STONE_TOTAL} Ngọc
                  </span>
                </div>
              </div>
              <p className="text-sm font-extrabold tracking-tight mt-0.5 whitespace-nowrap text-slate-950">
                Quay ×5
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* BELOW STAGE: Ornate Pointed-Arch Showcase (4★ Pool + 4 Chest Characters) matching warm ivory gallery style */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 4★ Skin Pool + 5★ Highlight */}
        <div
          data-testid="crystal-four-star-pool-box"
          className="lg:col-span-7 rounded-3xl border border-amber-200/75 bg-gradient-to-b from-[#FFFDF7] via-[#FBF6EA] to-[#F3ECDC] p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-amber-200/70 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Pool Trang Phục 4★ ({fourStarPool.length}/4)</span>
            </div>
            <span className="text-[11px] font-medium text-amber-900/75">
              {CRYSTAL_SHARD_FOUR_STAR_COST} Shards/skin · Trùng +{CRYSTAL_SHARD_DUPLICATE_AMOUNT} Shards · Cấu hình tại Admin
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 px-1">
            {fourStarPool.map((skin) => {
              const owned = ownedSkinIds.includes(skin.id);
              return (
                <CrystalArchCard
                  key={skin.id}
                  title={skin.name}
                  subtitle={skin.character}
                  imageUrl={skin.imageUrl}
                  elementKey={findCharacterElementKey(skin.character)}
                  stars={4}
                  imageMode="portrait"
                  owned={owned}
                  onClick={() => onSelectSkin(skin)}
                  testId={`crystal-pool-arch-${skin.id}`}
                  ariaLabel={`Xem trang phục ${skin.name} của ${skin.character}`}
                />
              );
            })}
          </div>

          {fiveStarShopPool.length > 0 && (
            <div className="pt-3 border-t border-amber-200/60 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-amber-800">
                Skin 5★ Trọng Tâm ({CRYSTAL_SHARD_FIVE_STAR_COST.toLocaleString('vi-VN')} Shards/skin)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {fiveStarShopPool.map((skin) => {
                  const owned = ownedSkinIds.includes(skin.id);
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => onSelectSkin(skin)}
                      className="flex items-center gap-3 rounded-xl border border-amber-300/70 hover:border-amber-500 bg-white/80 hover:bg-white p-2 text-left transition-colors shadow-xs"
                    >
                      <div className="w-12 h-12 rounded-lg bg-[#FBF6EA] border border-amber-200/80 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                        <CutoutImage
                          src={skin.imageUrl}
                          alt={skin.name}
                          autoCrop
                          maxDimension={160}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {skin.name}
                        </p>
                        <p className="text-[11px] text-amber-800 truncate font-semibold">
                          {skin.character} · 5★ · {CRYSTAL_SHARD_FIVE_STAR_COST.toLocaleString('vi-VN')} Shards
                        </p>
                      </div>
                      {owned && <Check className="w-4 h-4 text-emerald-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Ornate Pointed-Arch Chest Characters + Materials Bag */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Rương Nhân Vật Tự Chọn — Vertical Pointed-Arch Cards */}
          <div
            data-testid="crystal-chest-showcase"
            className="rounded-3xl border border-amber-200/75 bg-gradient-to-b from-[#FFFDF7] via-[#FBF6EA] to-[#F3ECDC] p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <img
                  src={CHEST_CHARACTER_ICON}
                  alt="Rương Nhân Vật Tự Chọn"
                  className="w-7 h-7 object-contain shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]"
                />
                <span>Rương Nhân Vật Tự Chọn</span>
              </div>
              <button
                type="button"
                onClick={() => setChestModalOpen(true)}
                className="rounded-xl bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 hover:from-amber-200 hover:to-yellow-100 border border-amber-400/80 px-3 py-1 text-[11px] font-bold text-slate-950 whitespace-nowrap shadow-xs"
              >
                Mở Rương ({crystalChestCount})
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
              {chestCharacterNames.map((name) => {
                const profile = characters.find(
                  (c) => c.name.trim().toLowerCase() === name.toLowerCase()
                );
                const portrait = profile ? resolveCharacterPrimaryPortrait(profile) : '';
                const elKey = profile ? resolveCharacterElementKey(profile) : 'quantum';
                const count = Math.max(0, crystalChestPicks[name] ?? 0);
                return (
                  <CrystalArchCard
                    key={name}
                    title={name}
                    imageUrl={portrait}
                    elementKey={elKey}
                    stars={profile?.rarity === 4 ? 4 : 5}
                    imageMode="portrait"
                    countBadge={count}
                    compact
                    onClick={() => setChestModalOpen(true)}
                    testId={`crystal-chest-arch-${name}`}
                    ariaLabel={`Mở rương chọn ${name}`}
                  />
                );
              })}
            </div>
            <p className="text-[10px] text-amber-900/70 text-center">
              Danh sách 4 nhân vật rương được cấu hình tại Quản Trị Studio (Admin)
            </p>
          </div>

          {/* Túi Nhựa & Nguyên Liệu Trang Bị */}
          <div
            data-testid="crystal-materials-bag"
            className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Backpack className="w-4 h-4 text-indigo-600" />
                <span>Túi Nhựa & Nguyên Liệu Nâng Cấp Trang Bị</span>
              </div>
              <span className="text-[11px] text-slate-500">Nhận khi quay</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MATERIAL_KEYS.map((key) => {
                const meta = CRYSTAL_UPGRADE_MATERIALS[key];
                const count = Math.max(0, crystalMaterials[key] ?? 0);
                return (
                  <div
                    key={key}
                    data-testid={`crystal-mat-${key}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5 flex items-center gap-2.5"
                    title={meta.shortDesc}
                  >
                    <div className="w-9 h-9 rounded-lg bg-slate-900 border border-indigo-200/40 flex items-center justify-center shrink-0">
                      <CutoutImage
                        src={meta.iconUrl}
                        alt={meta.name}
                        autoCrop
                        className="w-7 h-7 object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-slate-900 truncate">
                        {meta.name}
                      </p>
                      <p className="font-mono text-xs font-bold text-indigo-700 tabular-nums">
                        ×{count.toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>



      {/* Rates Modal */}
      {showRatesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết tỉ lệ Gacha Crystal"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Cơ Chế Gacha Skin Bậc Crystal (Vĩnh Viễn)
              </h3>
              <button
                type="button"
                onClick={() => setShowRatesModal(false)}
                aria-label="Đóng bảng tỉ lệ Crystal"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="rounded-xl bg-gradient-to-r from-sky-50 via-indigo-50 to-purple-50 border border-indigo-200 p-3.5">
                <p className="font-bold text-indigo-900 flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-sky-600" />
                  Đá Quý Crystal · Tỉ lệ gốc 0.15% (185+: 5%, Bảo hiểm 200)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tỉ lệ cơ bản 0.15%, từ pity 185+ tăng lên 5% và chắc chắn nổ 1 Đá Quý tại lượt 200 (reset pity). Dùng Đá Quý để đổi skin bậc Crystal của Bertha.
                </p>
              </div>
              <div className="rounded-xl bg-purple-50 border border-purple-200 p-3.5">
                <p className="font-bold text-purple-900">
                  Skin Pool & Quy Đổi Crystal Shards (+100 khi trùng)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Có tỉ lệ ra skin 5★ (Janelle, Gladius) hoặc 4 skin 4★ tự chọn. Nếu quay trùng skin đã có sẽ tự quy đổi thành +100 Crystal Shards. Dùng 2,100 Shards đổi 1 Đá Quý Crystal, 1,100 Shards đổi skin 5★ Janelle/Gladius, hoặc 110 Shards đổi skin 4★ Pool.
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                <p className="font-bold text-amber-900">
                  Nhựa & Nguyên Liệu Nâng Cấp Trang Bị · Rương Nhân Vật Tự Chọn
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Các lượt quay nhận Nhựa Cô Đọng Pha Lê, Lõi Tinh Luyện, Tinh Chất Mài Trang Bị, Bụi Sao Cường Hóa, hoặc Rương Nhân Vật Tự Chọn ({chestCharacterNames.join(', ')}).
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="font-bold text-slate-900">
                  Chi Phí Quay Bằng Ngọc Trực Tiếp
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Quay ×1 tốn 160 Ngọc Thường; Quay ×5 giảm 10% còn 145 Ngọc/lần (tổng 725 Ngọc Thường).
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowRatesModal(false);
                  setCrystalShopOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Mở Shop Đá Quý & Crystal Shards
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Character Selector Chest Modal */}
      <CrystalChestModal
        open={chestModalOpen}
        chestCount={crystalChestCount}
        chestPicks={crystalChestPicks}
        chestCharacterNames={chestCharacterNames}
        characters={characters}
        onPickCharacter={onOpenCrystalChest}
        onClose={() => setChestModalOpen(false)}
      />

      {/* Crystal Gem & Shards Shop Modal */}
      <CrystalShopModal
        open={crystalShopOpen}
        skins={skins}
        crystalPoolSkinIds={crystalPoolSkinIds}
        wallet={wallet}
        ownedSkinIds={ownedSkinIds}
        onClose={() => setCrystalShopOpen(false)}
        onRedeemCrystalSkin={onRedeemCrystalSkin}
        onRedeemGemWithShards={onRedeemGemWithShards}
        onRedeemSkinWithShards={onRedeemSkinWithShards}
        onSelectSkin={onSelectSkin}
      />
    </div>
  );
};
