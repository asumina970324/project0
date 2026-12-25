import React, { useState } from 'react';
import {
  Check,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { CURRENCY_META, GACHA_MILESTONES } from '../data/seedData';
import {
  BannerKind,
  GachaBanner,
  GachaMilestone,
  RedemptionBoxItem,
  Skin,
  SmallItemKey,
  Wallet,
} from '../types';
import { formatSkinTierLabel } from '../utils/skinTier';
import { RedemptionShopModal } from './RedemptionShopModal';

type BannerFitMode = 'cover' | 'contain';
const BANNER_FIT_STORAGE_KEY = 'aurelle_banner_fit_v1';

function loadBannerFitPrefs(): Record<string, BannerFitMode> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(BANNER_FIT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface GachaSectionProps {
  banners: GachaBanner[];
  activeBannerId: string;
  onSelectBanner: (id: string) => void;
  skins: Skin[];
  wallet: Wallet;
  pity4: number;
  pity5: number;
  totalRolls: number;
  ownedSkinIds: string[];
  claimedMilestones: number[];
  boxPurchaseCounts: Record<string, number>;
  onRoll: (count: 1 | 10, kind: BannerKind, featuredSkins: Skin[]) => void;
  onClaimMilestone: (milestone: GachaMilestone) => void;
  onRedeemSkin: (skin: Skin) => void;
  onRedeemBox: (item: RedemptionBoxItem, bannerId?: string) => void;
  onUseSmallItem: (itemKey: SmallItemKey) => void;
  onOpenExchange: (bannerKind: BannerKind) => void;
  onSelectSkin: (skin: Skin) => void;
}

export const GachaSection: React.FC<GachaSectionProps> = ({
  banners,
  activeBannerId,
  onSelectBanner,
  skins,
  wallet,
  pity4,
  pity5,
  totalRolls,
  ownedSkinIds,
  claimedMilestones,
  boxPurchaseCounts,
  onRoll,
  onClaimMilestone,
  onRedeemSkin,
  onRedeemBox,
  onUseSmallItem,
  onOpenExchange,
  onSelectSkin,
}) => {
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showFeaturedModal, setShowFeaturedModal] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [bannerFitMap, setBannerFitMap] = useState<Record<string, BannerFitMode>>(
    () => loadBannerFitPrefs()
  );

  const activeBanner =
    banners.find((b) => b.id === activeBannerId) || banners[0];
  const activeFitMode: BannerFitMode = bannerFitMap[activeBanner.id] || 'cover';

  const toggleBannerFit = () => {
    const nextMode: BannerFitMode = activeFitMode === 'cover' ? 'contain' : 'cover';
    setBannerFitMap((prev) => {
      const updated = { ...prev, [activeBanner.id]: nextMode };
      try {
        window.localStorage.setItem(BANNER_FIT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota error
      }
      return updated;
    });
  };

  const gachaSkins = skins.filter((s) => s.acquisitionType === 'gacha');
  const featuredSkins =
    activeBanner.featuredSkinIds.length > 0
      ? gachaSkins.filter((s) => activeBanner.featuredSkinIds.includes(s.id))
      : gachaSkins.filter((s) => s.bannerId === activeBanner.id);
  const spotlightSkin = featuredSkins[0] || gachaSkins[0] || skins[0];

  const ticketIcon =
    activeBanner.kind === 'limit'
      ? CURRENCY_META.ticket_limit.icon
      : CURRENCY_META.ticket_normal.icon;
  const ticketName =
    activeBanner.kind === 'limit'
      ? CURRENCY_META.ticket_limit.name
      : CURRENCY_META.ticket_normal.name;
  const ticketBalance =
    activeBanner.kind === 'limit' ? wallet.ticketLimit : wallet.ticketNormal;

  const rollsUntilFourStar = Math.max(1, 8 - pity4);
  const rollsUntilFiveStar = Math.max(1, 40 - pity5);
  const targetPointCost =
    spotlightSkin?.gachaPointCost && spotlightSkin.gachaPointCost > 0
      ? spotlightSkin.gachaPointCost
      : 999;
  const remainingNeeded = Math.max(0, targetPointCost - wallet.gachaPoints);

  return (
    <div className="space-y-4 max-w-[960px] mx-auto w-full">
      {/* Main Widescreen 16:9 Banner Stage (960×540 native pixel match to prevent blur) */}
      <section
        aria-label={`Banner ${activeBanner.title}`}
        className="relative w-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl text-white min-h-[470px] sm:min-h-0 sm:aspect-[16/9] flex flex-col justify-between"
        style={{
          background: `linear-gradient(135deg, ${activeBanner.accentFrom} 0%, #0F172A 52%, ${activeBanner.accentTo} 100%)`,
        }}
      >
        {/* Crisp Native-Scaled Artwork */}
        {activeFitMode === 'contain' ? (
          <>
            <img
              src={activeBanner.heroImageUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center blur-xl scale-105 opacity-55 pointer-events-none"
            />
            <img
              src={activeBanner.heroImageUrl}
              alt={activeBanner.title}
              referrerPolicy="no-referrer"
              data-testid="gacha-banner-hero-img"
              data-fit-mode="contain"
              className="absolute inset-0 w-full h-full object-contain object-center pointer-events-none"
            />
          </>
        ) : (
          <img
            src={activeBanner.heroImageUrl}
            alt={activeBanner.title}
            referrerPolicy="no-referrer"
            data-testid="gacha-banner-hero-img"
            data-fit-mode="cover"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        )}

        {/* Measured Edge Scrims — keep center focal art completely clear */}
        <div className="absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-slate-950/70 via-slate-950/20 to-transparent pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-slate-950/92 via-slate-950/45 to-transparent pointer-events-none" />

        {/* TOP ROW: Left Vertical Stacked Banner Switcher + Right Compact Info Box */}
        <div className="relative z-10 p-3.5 sm:p-5 flex items-start justify-between gap-3">
          {/* Top-Left Vertical Thumbnail Banner Switcher */}
          <div
            className="flex flex-col gap-1.5 w-44 sm:w-56 shrink-0"
            role="tablist"
            aria-label="Chọn banner gacha"
          >
            {banners.map((banner) => {
              const active = banner.id === activeBanner.id;
              return (
                <button
                  key={banner.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`gacha-banner-tab-${banner.id}`}
                  onClick={() => onSelectBanner(banner.id)}
                  className={`group relative h-10 sm:h-11 rounded-lg overflow-hidden text-left transition-all ${
                    active
                      ? 'ring-2 ring-amber-300 border border-white/80 shadow-lg opacity-100'
                      : 'border border-white/25 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={banner.heroImageUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  <div
                    className={`absolute inset-0 ${
                      active
                        ? 'bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-slate-950/20'
                        : 'bg-slate-950/70 group-hover:bg-slate-950/55'
                    }`}
                  />
                  <div className="relative z-10 h-full px-2.5 flex items-center justify-between gap-1.5">
                    <span className="text-[11px] sm:text-xs font-bold text-white truncate drop-shadow">
                      {banner.title}
                    </span>
                    {active && (
                      <span className="w-1.5 h-4 rounded-full bg-amber-300 shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Top-Right Compact Highlight Notice & Huy Hiệu Target */}
          <div className="hidden sm:flex flex-col gap-1.5 w-60 rounded-xl bg-slate-950/75 backdrop-blur-sm border border-white/15 p-3 shadow-lg">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-rose-300 truncate">
                {activeBanner.period}
              </span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums shrink-0">
                <img
                  src={CURRENCY_META.gacha_points.icon}
                  alt=""
                  className="w-4 h-4 object-contain"
                />
                {wallet.gachaPoints}/{targetPointCost}
              </span>
            </div>
            <p className="text-[11px] text-slate-200 leading-snug line-clamp-2">
              {remainingNeeded === 0
                ? `Đã đủ Huy Hiệu để đổi ${spotlightSkin?.name || 'Skin 5★'} tại Shop!`
                : `Nổ Tím 8 lượt (+40/55/65), Nổ Vàng 40 lượt (+105/125). Còn thiếu ${remainingNeeded} Huy Hiệu.`}
            </p>
          </div>
        </div>

        {/* BOTTOM ROW: Left Title/Pity/Controls + Right Shop/Exchange/Draw Buttons */}
        <div className="relative z-10 p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          {/* Bottom-Left: Kicker, Bold Title, Pity Strip, Utility Icon Buttons */}
          <div className="space-y-2 max-w-md">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded bg-slate-950/75 border border-white/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200 mb-1">
                <span>
                  {spotlightSkin?.character || 'Skin Gacha'} · {featuredSkins.length} Skin
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                {activeBanner.title}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-200/95 line-clamp-1 mt-0.5 drop-shadow">
                {activeBanner.period} · {activeBanner.subtitle}
              </p>
            </div>

            {/* Pity & Roll Count Bar */}
            <div
              data-testid="gacha-pity-bar"
              className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/80 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-[11px] text-slate-200"
            >
              <span>
                Bảo hiểm 4★: còn{' '}
                <strong className="font-mono text-purple-300 tabular-nums">
                  {rollsUntilFourStar}/8
                </strong>{' '}
                lượt
              </span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>
                Bảo hiểm 5★: còn{' '}
                <strong className="font-mono text-amber-300 tabular-nums">
                  {rollsUntilFiveStar}/40
                </strong>{' '}
                lượt
              </span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span>
                Tổng:{' '}
                <strong className="font-mono text-white tabular-nums">
                  {totalRolls}
                </strong>
              </span>
            </div>

            {/* Bottom-Left Compact Utility Buttons (Skin list, Rates, Frame Fit) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => setShowFeaturedModal(true)}
                data-testid="open-featured-skins-btn"
                className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 px-2.5 text-[11px] font-semibold text-white transition-colors"
                title="Xem danh sách Skin trong Banner"
              >
                <Search className="w-3.5 h-3.5 text-amber-300" />
                <span>Xem Skin ({featuredSkins.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRatesModal(true)}
                className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 px-2.5 text-[11px] font-semibold text-white transition-colors"
                title="Tỉ lệ rơi & chi tiết Huy Hiệu"
              >
                <Info className="w-3.5 h-3.5 text-sky-300" />
                <span>Tỉ lệ</span>
              </button>

              <button
                type="button"
                data-testid="toggle-banner-fit-btn"
                onClick={toggleBannerFit}
                title="Chuyển giữa vừa toàn ảnh không cắt viền và phủ đầy khung"
                className="inline-flex items-center gap-1.5 h-8 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 px-2.5 text-[11px] font-semibold text-amber-200 transition-colors"
              >
                {activeFitMode === 'contain' ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Vừa khung</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span>Phủ đầy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bottom-Right: Shop Action + Ticket Counter + Dual Stylized Draw Buttons */}
          <div className="flex flex-col items-stretch sm:items-end gap-2.5 shrink-0">
            {/* Compact Shop & Ticket Bar */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
              <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/85 backdrop-blur-sm border border-white/20 px-2.5 py-1.5">
                <img
                  src={ticketIcon}
                  alt={ticketName}
                  className="w-5 h-5 object-contain"
                />
                <span className="font-mono text-xs font-bold tabular-nums text-white">
                  {ticketBalance.toLocaleString('vi-VN')}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenExchange(activeBanner.kind)}
                  aria-label={`Đổi thêm ${ticketName}`}
                  title={`Đổi thêm ${ticketName}`}
                  className="w-5 h-5 rounded bg-white/15 hover:bg-amber-400 hover:text-slate-950 text-white flex items-center justify-center transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShopOpen(true)}
                data-testid="open-redemption-shop-btn"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-950/85 hover:bg-slate-900 backdrop-blur-sm border border-amber-300/60 px-3 py-1.5 text-xs font-bold text-white shadow-lg transition-colors"
              >
                <img
                  src={CURRENCY_META.gacha_points.icon}
                  alt=""
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span>Shop Đổi Huy Hiệu</span>
                <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
              </button>
            </div>

            {/* Dual Game-Style Wide Draw CTAs */}
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => onRoll(1, activeBanner.kind, featuredSkins)}
                className="relative overflow-hidden sm:w-40 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 border border-indigo-200/40 text-white px-3.5 py-2.5 shadow-xl transition-all active:scale-[0.98] text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <img src={ticketIcon} alt="" className="w-5 h-5 object-contain" />
                    <span className="font-mono text-[11px] font-bold text-indigo-100 tabular-nums">
                      ×1
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-white/35 tracking-widest">
                    001
                  </span>
                </div>
                <p className="text-sm font-bold tracking-tight mt-0.5 whitespace-nowrap">
                  QUAY ×1
                </p>
              </button>

              <button
                type="button"
                onClick={() => onRoll(10, activeBanner.kind, featuredSkins)}
                className="relative overflow-hidden sm:w-44 rounded-xl bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 hover:from-orange-400 hover:to-yellow-200 border border-amber-100 text-slate-950 px-3.5 py-2.5 shadow-xl transition-all active:scale-[0.98] text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <img src={ticketIcon} alt="" className="w-5 h-5 object-contain" />
                    <span className="font-mono text-[11px] font-bold text-slate-900 tabular-nums">
                      ×10
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-slate-950/30 tracking-widest">
                    010
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-1 mt-0.5">
                  <span className="text-sm font-bold tracking-tight whitespace-nowrap">
                    QUAY ×10
                  </span>
                  <span className="text-[10px] font-bold text-slate-900/80 whitespace-nowrap">
                    4★+
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Compact Featured Skins Bar Below Banner (Zero Artwork Occlusion) */}
      <div
        data-testid="banner-featured-skins-strip"
        className="rounded-xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Layers className="w-4 h-4 text-amber-600" />
            <span>Trang Phục Góp Mặt Trong Banner ({featuredSkins.length})</span>
          </div>
          <span className="text-slate-500">
            Bấm vào skin để xem chi tiết hiệu ứng & mô tả
          </span>
        </div>

        {featuredSkins.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {featuredSkins.map((skin) => {
              const owned = ownedSkinIds.includes(skin.id);
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelectSkin(skin)}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 hover:border-amber-400 bg-slate-50/70 hover:bg-amber-50/40 p-2 text-left transition-colors"
                >
                  <img
                    src={skin.imageUrl}
                    alt={skin.name}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-lg object-contain bg-white border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {skin.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {skin.character} · {formatSkinTierLabel(skin.tier)}
                    </p>
                  </div>
                  {owned && (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-1">
            Chưa chọn Skin Gacha riêng cho banner này — hãy chọn ở Quản Trị Studio → Banner Gacha.
          </p>
        )}
      </div>

      {/* Horizontal Mốc Tích Lũy Quay Strip Below Banner */}
      <div className="rounded-xl bg-slate-900 text-white border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-amber-300">Mốc Tích Lũy Quay</span>
          <span className="font-mono tabular-nums text-slate-300">
            {totalRolls} lượt
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {GACHA_MILESTONES.map((m) => {
            const reached = totalRolls >= m.rollsRequired;
            const claimed = claimedMilestones.includes(m.rollsRequired);
            const meta = CURRENCY_META[m.rewardCurrency];
            return (
              <div
                key={m.rollsRequired}
                className={`rounded-lg border px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                  claimed
                    ? 'border-emerald-500/40 bg-emerald-950/45'
                    : reached
                      ? 'border-amber-400 bg-amber-500/20'
                      : 'border-white/10 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <img
                    src={meta.icon}
                    alt={meta.name}
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <div className="min-w-0 leading-tight">
                    <p className="text-[11px] font-bold text-white truncate">
                      +{m.rewardAmount} {meta.shortName}
                    </p>
                    <p className="text-[10px] font-mono tabular-nums text-slate-300">
                      Mốc {m.rollsRequired}
                    </p>
                  </div>
                </div>
                {claimed ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : reached ? (
                  <button
                    type="button"
                    onClick={() => onClaimMilestone(m)}
                    className="rounded bg-amber-400 hover:bg-amber-300 px-2 py-0.5 text-[10px] font-bold text-slate-950 shrink-0"
                  >
                    Nhận
                  </button>
                ) : (
                  <span className="text-[10px] font-mono text-slate-300 tabular-nums shrink-0">
                    {totalRolls}/{m.rollsRequired}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Redemption Shop Modal triggered by the Shop button */}
      <RedemptionShopModal
        open={shopOpen}
        skins={skins}
        featuredSkinIds={activeBanner.featuredSkinIds}
        activeBannerId={activeBanner.id}
        bannerTitle={activeBanner.title}
        wallet={wallet}
        ownedSkinIds={ownedSkinIds}
        boxPurchaseCounts={boxPurchaseCounts}
        onClose={() => setShopOpen(false)}
        onRedeemSkin={onRedeemSkin}
        onRedeemBox={(item) => onRedeemBox(item, activeBanner.id)}
        onUseSmallItem={onUseSmallItem}
      />

      {/* Featured Skins Quick Preview Modal */}
      {showFeaturedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Skin trong Banner"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Trang Phục Trong Banner · {activeBanner.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn trang phục để xem hiệu ứng và thông tin chi tiết
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFeaturedModal(false)}
                aria-label="Đóng danh sách skin banner"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {featuredSkins.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
                {featuredSkins.map((skin) => {
                  const owned = ownedSkinIds.includes(skin.id);
                  return (
                    <button
                      key={skin.id}
                      type="button"
                      onClick={() => {
                        setShowFeaturedModal(false);
                        onSelectSkin(skin);
                      }}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 hover:border-amber-400 bg-slate-50 p-3 text-left transition-colors"
                    >
                      <img
                        src={skin.imageUrl}
                        alt={skin.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-lg object-contain bg-white border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {skin.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {skin.character} · {formatSkinTierLabel(skin.tier)}
                        </p>
                        {owned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-1">
                            <Check className="w-3 h-3" /> Đã sở hữu
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-4 text-center">
                Banner này chưa gắn Skin Gacha riêng.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Rates & Badge Payout Modal */}
      {showRatesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chi tiết tỉ lệ Gacha"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Cơ Chế Rơi Huy Hiệu & Skin
              </h3>
              <button
                type="button"
                onClick={() => setShowRatesModal(false)}
                aria-label="Đóng bảng tỉ lệ"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="rounded-xl bg-gradient-to-r from-rose-50 via-amber-50 to-violet-50 border border-rose-200 p-3.5">
                <p className="font-bold text-rose-700">
                  Nổ Skin Đặc Biệt · Tỉ lệ hiếm 0.6%
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Kích hoạt hiệu ứng cầu vồng & khung vàng riêng biệt khi trúng trực tiếp Skin Gacha (+25 hoặc +50 Huy Hiệu, hoặc +65/+150 Huy Hiệu nếu trùng).
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-300 p-3.5">
                <p className="font-bold text-amber-800">
                  5★ Nổ Vàng Hoàng Kim · Tỉ lệ 2.2% (Chắc chắn mỗi 40 lượt)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Nhận ngay +105 hoặc +125 Huy Hiệu Gacha. Bộ đếm bảo hiểm 40 lượt không bị mất khi nổ Skin hiếm.
                </p>
              </div>
              <div className="rounded-xl bg-purple-50 border border-purple-200 p-3.5">
                <p className="font-bold text-purple-800">
                  4★ Nổ Tím Tử Tinh · Tỉ lệ 11.5% (Chắc chắn mỗi 8 lượt)
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Nhận ngay +40, +55 hoặc +65 Huy Hiệu Gacha để tích điểm vào Shop Đổi Skin.
                </p>
              </div>
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5">
                <p className="font-bold text-sky-900">
                  3★ Thường Băng Lam · Tỉ lệ ~85.7%
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Nhận +3 hoặc +5 Huy Hiệu Gacha mỗi lượt. Tích đủ 999 Huy Hiệu để đổi thẳng Skin 5★ tại Shop.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowRatesModal(false);
                  setShopOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Mở Shop Đổi Huy Hiệu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
