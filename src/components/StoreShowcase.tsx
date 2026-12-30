import React, { useRef, useState } from 'react';
import { Check, Clock, Eye, Gift, Info, Package, Plus, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { CRYSTAL_GEM_ICON, CURRENCY_META } from '../data/seedData';
import { Skin, SkinCombo, Wallet } from '../types';
import { getComboEffectivePrice, getCurrencyBalance, isFreeSkin } from '../utils/gachaEngine';
import { paginateItems } from '../utils/pagination';
import { CrystalBadge } from './CrystalBadge';
import { BattlePassBadge } from './BattlePassBadge';
import { CRYSTAL_PERMANENT_BANNER_ID } from './CrystalGachaPanel';
import { CutoutImage } from './CutoutImage';
import { PaginationBar } from './PaginationBar';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';

interface StoreShowcaseProps {
  skins: Skin[];
  combos: SkinCombo[];
  wallet: Wallet;
  ownedSkinIds: string[];
  onSelectSkin: (skin: Skin) => void;
  onBuyDirect: (skin: Skin) => void;
  onBuyCombo: (combo: SkinCombo) => void;
  onOpenGachaBanner: (bannerId: string) => void;
}

export const StoreShowcase: React.FC<StoreShowcaseProps> = ({
  skins,
  combos,
  wallet,
  ownedSkinIds,
  onSelectSkin,
  onBuyDirect,
  onBuyCombo,
  onOpenGachaBanner,
}) => {
  // Prioritize direct-purchase shop skins first in the HSR-style Store Spotlight
  const spotlightSkins = [
    ...skins.filter((s) => s.acquisitionType !== 'gacha'),
    ...skins.filter((s) => s.acquisitionType === 'gacha'),
  ].slice(0, 4);

  const [selectedId, setSelectedId] = useState<string>(
    spotlightSkins[0]?.id || ''
  );

  const [shopPage, setShopPage] = useState(1);
  const shopSectionRef = useRef<HTMLElement | null>(null);

  const activeSkin =
    spotlightSkins.find((s) => s.id === selectedId) || spotlightSkins[0];

  const shopOnlySkins = skins.filter((s) => s.acquisitionType !== 'gacha');
  const pagedShopSkins = paginateItems(shopOnlySkins, shopPage, 9);

  if (!activeSkin) return null;

  const currency = CURRENCY_META[activeSkin.priceCurrency];
  const isOwned = ownedSkinIds.includes(activeSkin.id);
  const isCrystal = activeSkin.specialTag === 'crystal';
  const crystalCost =
    typeof activeSkin.crystalGemCost === 'number' && activeSkin.crystalGemCost > 0
      ? Math.round(activeSkin.crystalGemCost)
      : 1;
  const isGacha = activeSkin.acquisitionType === 'gacha';
  const isFree = isFreeSkin(activeSkin);
  const canAfford =
    !isGacha &&
    !isCrystal &&
    (isFree ||
      getCurrencyBalance(wallet, activeSkin.priceCurrency) >= activeSkin.priceAmount);

  return (
    <div className="space-y-8">
      {/* HSR-Inspired Store Spotlight Hero */}
      <section
        aria-label="Cửa hàng trang phục nổi bật"
        className="relative rounded-2xl border border-indigo-200/80 overflow-hidden shadow-sm bg-gradient-to-br from-[#EEF2FF] via-[#FAF5FF] to-[#FFFBEB]"
      >
        {/* Soft luminous ambient circles like Image 1 */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 w-80 h-80 rounded-full bg-indigo-200/40 blur-3xl" />

        {/* Top Spotlight Tab Bar (like Cosmic Fashion / Trailblaze tabs in Image 1) */}
        <div className="relative z-10 px-5 pt-5">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-900/10 backdrop-blur-md border border-white/50"
            role="tablist"
            aria-label="Chọn trang phục nổi bật"
          >
            {spotlightSkins.map((s) => {
              const active = s.id === activeSkin.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(s.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/40'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Hero Split */}
        <div className="relative z-10 p-5 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Character / Skin Details */}
          <div className="lg:col-span-4 space-y-4 order-2 lg:order-1">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold">
                <span>{activeSkin.character}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700">{formatSkinTierLabel(activeSkin.tier)}</span>
                <span aria-hidden="true">·</span>
                <span>{activeSkin.theme}</span>
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-slate-900 mt-1.5 leading-tight">
                {activeSkin.name}
              </h2>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                {activeSkin.description}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSelectSkin(activeSkin)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/85 hover:bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Eye className="w-4 h-4" />
                Xem chi tiết
              </button>
            </div>
          </div>

          {/* Center Skin Showcase Frame (clean white background preserved for skins) */}
          <div className="lg:col-span-5 order-1 lg:order-2 flex justify-center">
            <div className="relative w-full max-w-md aspect-[4/3] rounded-2xl bg-white border border-white shadow-md overflow-hidden flex items-center justify-center p-3">
              <img
                src={activeSkin.imageUrl}
                alt={activeSkin.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
              {isCrystal && (
                <div className="absolute top-2.5 left-2.5">
                  <CrystalBadge size="sm" surface="light" />
                </div>
              )}
              {activeSkin.specialTag === 'battle_pass' && (
                <div className="absolute top-2.5 left-2.5">
                  <BattlePassBadge size="xs" />
                </div>
              )}
            </div>
          </div>

          {/* Right Event Details & Price CTA (Image 1 bottom-right pill bar) */}
          <div className="lg:col-span-3 order-3 flex flex-col justify-between gap-5">
            <div className="rounded-xl bg-white/75 backdrop-blur border border-white p-4 space-y-2.5 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Info className="w-3.5 h-3.5 text-indigo-600" />
                <span>Thông Tin Mở Bán</span>
              </div>
              <p className="text-xs text-slate-600 leading-snug">
                {activeSkin.tagline}
              </p>
              {activeSkin.discountEndLabel && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 pt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Ưu đãi còn: {activeSkin.discountEndLabel}</span>
                </div>
              )}
            </div>

            {/* Golden Price Purchase Capsule */}
            <div className="rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-200 border border-amber-300 p-3.5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isCrystal ? (
                    <CutoutImage
                      src={CRYSTAL_GEM_ICON}
                      alt="Đá Quý Crystal"
                      autoCrop
                      className="w-8 h-8 object-contain shrink-0"
                    />
                  ) : isFree ? (
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Gift className="w-4 h-4" />
                    </div>
                  ) : (
                    <img
                      src={currency.icon}
                      alt={currency.name}
                      className="w-8 h-8 object-contain shrink-0"
                    />
                  )}
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-mono text-xl font-bold tabular-nums ${
                          isFree ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isCrystal
                          ? `${crystalCost}`
                          : isGacha
                            ? `${activeSkin.gachaPointCost ?? 999}`
                            : isFree
                              ? 'MIỄN PHÍ'
                              : activeSkin.priceAmount.toLocaleString('vi-VN')}
                      </span>
                      {activeSkin.originalPrice && (
                        <span className="font-mono text-xs line-through text-slate-500 tabular-nums">
                          {activeSkin.originalPrice.toLocaleString('vi-VN')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700">
                      {isCrystal
                        ? 'Đá Quý Crystal'
                        : isGacha
                          ? 'Huy Hiệu Gacha'
                          : isFree
                            ? 'Sự kiện Free · 0 Đá'
                            : currency.name}
                    </p>
                  </div>
                </div>
              </div>

              {isOwned ? (
                <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white">
                  <Check className="w-4 h-4" />
                  Đã sở hữu
                </div>
              ) : isCrystal ? (
                <button
                  type="button"
                  onClick={() => onOpenGachaBanner(CRYSTAL_PERMANENT_BANNER_ID)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 py-2.5 text-xs font-bold text-white transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Vào Banner Crystal
                </button>
              ) : isGacha ? (
                <button
                  type="button"
                  onClick={() =>
                    onOpenGachaBanner(
                      activeSkin.bannerId || 'banner-heartful-limit'
                    )
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 py-2.5 text-xs font-bold text-white transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Vào Banner Gacha
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyDirect(activeSkin)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors ${
                    canAfford
                      ? isFree
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                      : 'bg-white/70 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isFree ? <Gift className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  {isFree
                    ? 'Nhận Miễn Phí'
                    : canAfford
                      ? 'Mua Trang Phục'
                      : `Thiếu ${currency.shortName}`}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Direct Purchase Skin Shop List */}
      <section
        ref={shopSectionRef}
        aria-label="Skin đang bán trong cửa hàng"
        className="scroll-mt-24 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Cửa Hàng Bán Trực Tiếp
            </h3>
            <p className="text-sm text-slate-500">
              Skin Thường mua bằng Đá Thường · Skin Đặc Biệt mua bằng Đá Đặc Biệt · Skin Free nhận 0 Đá
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pagedShopSkins.items.map((skin) => {
            const owned = ownedSkinIds.includes(skin.id);
            const meta = CURRENCY_META[skin.priceCurrency];
            const free = isFreeSkin(skin);
            const affordable =
              free ||
              getCurrencyBalance(wallet, skin.priceCurrency) >= skin.priceAmount;

            return (
              <article
                key={skin.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
              >
                <button
                  type="button"
                  onClick={() => onSelectSkin(skin)}
                  className="w-full aspect-[4/3] bg-white border-b border-slate-100 flex items-center justify-center p-3"
                >
                  <img
                    src={skin.imageUrl}
                    alt={skin.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {skin.character} · {skin.theme}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                        {isCrystalSkin(skin) ? (
                          formatSkinTierLabel(skin.tier)
                        ) : (
                          <>
                            {skin.tier}★ <Star className="w-3.5 h-3.5 fill-current" />
                          </>
                        )}
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-900 mt-1">
                      {skin.name}
                    </h4>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {free ? (
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                          <Gift className="w-4 h-4" />
                        </div>
                      ) : (
                        <img
                          src={meta.icon}
                          alt={meta.name}
                          className="w-7 h-7 object-contain shrink-0"
                        />
                      )}
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              free ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {free
                              ? 'Miễn phí'
                              : skin.priceAmount.toLocaleString('vi-VN')}
                          </span>
                          {skin.originalPrice && (
                            <span className="font-mono text-[11px] line-through text-slate-400 tabular-nums">
                              {skin.originalPrice.toLocaleString('vi-VN')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {free ? 'Free' : meta.shortName}
                        </p>
                      </div>
                    </div>

                    {owned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                        <Check className="w-3.5 h-3.5" />
                        Đã sở hữu
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuyDirect(skin)}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          affordable
                            ? free
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {free
                          ? 'Nhận Free'
                          : affordable
                            ? 'Mua ngay'
                            : 'Không đủ đá'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {pagedShopSkins.totalPages > 1 && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <PaginationBar
              currentPage={pagedShopSkins.page}
              totalPages={pagedShopSkins.totalPages}
              totalItems={pagedShopSkins.totalItems}
              startIndex={pagedShopSkins.startIndex}
              endIndex={pagedShopSkins.endIndex}
              itemLabel="skin cửa hàng"
              onPageChange={(nextPage) => {
                setShopPage(nextPage);
                shopSectionRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              testIdPrefix="shop-skins"
            />
          </div>
        )}
      </section>

      {/* Discounted 2-Skin Combos Section */}
      {combos.length > 0 && (
        <section aria-label="Combo trang phục giảm giá" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-6 h-6 text-amber-500" />
                Combo 2 Skin Giảm Giá
              </h3>
              <p className="text-sm text-slate-500">
                Mua trọn gói 2 trang phục với giá ưu đãi · Tự động trừ giá nếu bạn đã sở hữu sẵn 1 skin
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {combos.map((combo) => {
              const bundleSkins = combo.skinIds
                .map((id) => skins.find((s) => s.id === id))
                .filter((s): s is Skin => Boolean(s));
              if (bundleSkins.length === 0) return null;

              const meta = CURRENCY_META[combo.priceCurrency];
              const { effectivePrice, isPartiallyOwned, allOwned, unownedSkinIds } =
                getComboEffectivePrice(combo, ownedSkinIds);
              const affordable =
                !allOwned &&
                getCurrencyBalance(wallet, combo.priceCurrency) >= effectivePrice;
              const discountPct =
                combo.originalTotalPrice > effectivePrice
                  ? Math.round(
                      ((combo.originalTotalPrice - effectivePrice) /
                        combo.originalTotalPrice) *
                        100
                    )
                  : 0;

              return (
                <article
                  key={combo.id}
                  data-testid={`store-combo-${combo.id}`}
                  className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-white via-amber-50/35 to-rose-50/35 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          {combo.badgeLabel ||
                            (discountPct > 0 ? `Giảm ${discountPct}%` : 'Combo Ưu Đãi')}
                        </span>
                        {combo.discountEndLabel && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                            <Clock className="w-3.5 h-3.5" />
                            {combo.discountEndLabel}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-500">
                        Gồm {bundleSkins.length} trang phục
                      </span>
                    </div>

                    <div>
                      <h4 className="font-display text-xl font-bold text-slate-900">
                        {combo.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {combo.description}
                      </p>
                    </div>

                    {/* Side-by-side Skin Preview Cards (white background preserved) */}
                    <div className="grid grid-cols-2 gap-3 relative">
                      {bundleSkins.map((sk, idx) => {
                        const skOwned = ownedSkinIds.includes(sk.id);
                        return (
                          <div key={`${combo.id}-${sk.id}-${idx}`} className="relative">
                            <button
                              type="button"
                              onClick={() => onSelectSkin(sk)}
                              className="w-full rounded-xl border border-slate-200 bg-white overflow-hidden text-left hover:border-amber-400 transition-colors"
                            >
                              <div className="aspect-[4/3] bg-white p-2 flex items-center justify-center border-b border-slate-100 relative">
                                <img
                                  src={sk.imageUrl}
                                  alt={sk.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain"
                                />
                                {skOwned && (
                                  <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    <Check className="w-3 h-3" />
                                    Đã có
                                  </span>
                                )}
                              </div>
                              <div className="p-2.5">
                                <p className="text-[11px] font-semibold text-slate-500 truncate">
                                  {sk.character} · {formatSkinTierLabel(sk.tier)}
                                </p>
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {sk.name}
                                </p>
                              </div>
                            </button>
                            {idx === 0 && bundleSkins.length > 1 && (
                              <span
                                aria-hidden="true"
                                className="hidden sm:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-slate-900 text-white items-center justify-center shadow-sm border-2 border-white"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price & Buy Bar */}
                  <div className="pt-3 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={meta.icon}
                        alt={meta.name}
                        className="w-8 h-8 object-contain shrink-0"
                      />
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                            {allOwned ? '0' : effectivePrice.toLocaleString('vi-VN')}
                          </span>
                          {combo.originalTotalPrice > effectivePrice && !allOwned && (
                            <span className="font-mono text-xs line-through text-slate-400 tabular-nums">
                              {combo.originalTotalPrice.toLocaleString('vi-VN')}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {isPartiallyOwned
                            ? `Giá bù cho ${unownedSkinIds.length} skin còn thiếu`
                            : meta.name}
                        </p>
                      </div>
                    </div>

                    {allOwned ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-700">
                        <Check className="w-4 h-4" />
                        Đã sở hữu trọn bộ
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuyCombo(combo)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-bold transition-colors ${
                          affordable
                            ? 'bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-700 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        <ShoppingBag className="w-4 h-4" />
                        {affordable
                          ? isPartiallyOwned
                            ? `Mua Nốt (${unownedSkinIds.length} Skin)`
                            : 'Mua Combo Ngay'
                          : `Thiếu ${meta.shortName}`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
