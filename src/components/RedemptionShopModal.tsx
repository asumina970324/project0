import React from 'react';
import { ArrowLeft, Backpack, Check, Sparkles, Star, X } from 'lucide-react';
import {
  CURRENCY_META,
  REDEMPTION_BOX_ITEMS,
  SMALL_ITEM_META,
} from '../data/seedData';
import { RedemptionBoxItem, Skin, SmallItemKey, Wallet } from '../types';
import {
  getBannerBoxPurchaseCount,
  getSmallItemCount,
} from '../utils/gachaEngine';

interface RedemptionShopModalProps {
  open: boolean;
  skins: Skin[];
  featuredSkinIds?: string[];
  activeBannerId?: string;
  bannerTitle?: string;
  wallet: Wallet;
  ownedSkinIds: string[];
  boxPurchaseCounts: Record<string, number>;
  onClose: () => void;
  onRedeemSkin: (skin: Skin) => void;
  onRedeemBox: (item: RedemptionBoxItem) => void;
  onUseSmallItem: (itemKey: SmallItemKey) => void;
}

const SMALL_ITEM_KEYS: SmallItemKey[] = [
  'moon_resin',
  'stamina_vial',
  'time_hourglass',
];

export const RedemptionShopModal: React.FC<RedemptionShopModalProps> = ({
  open,
  skins,
  featuredSkinIds = [],
  activeBannerId,
  bannerTitle,
  wallet,
  ownedSkinIds,
  boxPurchaseCounts,
  onClose,
  onRedeemSkin,
  onRedeemBox,
  onUseSmallItem,
}) => {
  if (!open) return null;

  const isFeaturedOnBanner = (s: Skin) =>
    s.acquisitionType === 'gacha' &&
    (featuredSkinIds.length > 0
      ? featuredSkinIds.includes(s.id)
      : Boolean(activeBannerId) && s.bannerId === activeBannerId);

  // Strictly isolate redemption shop skins to ONLY the active banner
  const redeemableSkins = skins.filter(isFeaturedOnBanner);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Shop Đổi Huy Hiệu Gacha"
      data-testid="redemption-shop-modal"
    >
      <div className="relative w-full max-w-5xl rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-[#FEF08A] via-[#FEF9C3] to-[#FFFBEB] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Golden Header Bar */}
        <div className="px-5 md:px-7 py-4 bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 border-b border-amber-400/70 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Quay lại Banner Gacha"
              className="w-9 h-9 rounded-lg bg-white/80 hover:bg-white text-slate-900 flex items-center justify-center border border-amber-400/60 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl md:text-2xl font-bold text-slate-900">
                  Shop Đổi Huy Hiệu Gacha
                </h3>
                {bannerTitle && (
                  <span
                    data-testid="shop-active-banner-label"
                    className="rounded-md bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300"
                  >
                    Kho Đổi Đồ · {bannerTitle}
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-950/80 font-medium mt-0.5">
                Skin và giới hạn đổi vật phẩm được tách riêng cho từng Banner Gacha
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-xl bg-white border border-amber-400 px-4 py-2 shadow-xs">
              <img
                src={CURRENCY_META.gacha_points.icon}
                alt="Huy Hiệu Gacha"
                className="w-7 h-7 object-contain"
              />
              <span
                className="font-mono text-base font-bold tabular-nums text-amber-800"
                data-testid="gacha-points-balance"
              >
                {wallet.gachaPoints.toLocaleString('vi-VN')} Huy Hiệu
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Shop Đổi Điểm"
              className="w-9 h-9 rounded-lg bg-slate-900/10 hover:bg-slate-900/20 text-slate-900 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 md:p-7 overflow-y-auto space-y-6">
          {/* Strictly Isolated Featured Skins for Active Banner */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-900">
                Trang Phục Đổi Bằng Huy Hiệu ({redeemableSkins.length})
              </h4>
              <span className="text-xs text-amber-950/75 font-medium">
                Chỉ hiển thị Skin thuộc banner đang chọn
              </span>
            </div>

            {redeemableSkins.length > 0 ? (
              <div
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
                data-testid="banner-shop-skins-grid"
              >
                {redeemableSkins.map((skin) => {
                  const cost =
                    skin.gachaPointCost && skin.gachaPointCost > 0
                      ? skin.gachaPointCost
                      : skin.tier === 5
                        ? 999
                        : 399;
                  const owned = ownedSkinIds.includes(skin.id);
                  const canRedeem = wallet.gachaPoints >= cost;
                  const progressPct = Math.min(
                    100,
                    Math.round((wallet.gachaPoints / cost) * 100)
                  );

                  return (
                    <div
                      key={skin.id}
                      data-testid={`shop-skin-card-${skin.id}`}
                      className="rounded-xl border border-amber-300 bg-white p-4 flex flex-col sm:flex-row items-stretch gap-4 shadow-sm"
                    >
                      <div className="w-full sm:w-36 h-36 rounded-lg bg-white border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center relative">
                        <img
                          src={skin.imageUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-1.5"
                        />
                        <span className="absolute top-1.5 left-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Trong Banner
                        </span>
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              {skin.character} · {skin.theme}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                              {skin.tier}★ <Star className="w-3.5 h-3.5 fill-current" />
                            </span>
                          </div>
                          <h4 className="text-lg font-bold text-slate-900 mt-0.5">
                            {skin.name}
                          </h4>

                          {!owned && (
                            <div className="mt-2.5">
                              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-600 mb-1">
                                <span>Tiến độ đổi</span>
                                <span>
                                  {Math.min(wallet.gachaPoints, cost)}/{cost} ({progressPct}%)
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-amber-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500 transition-all duration-300"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums text-amber-800">
                            <img
                              src={CURRENCY_META.gacha_points.icon}
                              alt=""
                              className="w-5 h-5 object-contain"
                            />
                            <span>{cost} Huy Hiệu</span>
                          </div>

                          {owned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                              <Check className="w-3.5 h-3.5" />
                              Đã sở hữu
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canRedeem}
                              onClick={() => onRedeemSkin(skin)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                                canRedeem
                                  ? 'bg-gradient-to-r from-amber-500 to-red-600 hover:from-amber-400 hover:to-red-500 text-white shadow-sm'
                                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {canRedeem
                                ? 'Đổi Skin Ngay'
                                : `Thiếu ${cost - wallet.gachaPoints}`}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                data-testid="banner-shop-empty-skins"
                className="rounded-xl border border-dashed border-amber-400 bg-white/80 p-6 text-center text-sm text-slate-600"
              >
                Banner này chưa gắn Skin Gacha riêng. Bạn có thể chọn Skin vào Banner tại{' '}
                <strong className="text-slate-900">Quản Trị Studio → Banner Gacha</strong>, hoặc đổi các vật phẩm & vé bên dưới.
              </div>
            )}
          </div>

          {/* Túi Vật Phẩm Nhỏ (Stamina / Resin / Hourglass Inventory Strip) */}
          <div
            data-testid="small-items-bag"
            className="rounded-xl border border-amber-300 bg-white/90 p-4 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Backpack className="w-4 h-4 text-amber-700" />
                <h4 className="text-sm font-bold text-slate-900">
                  Túi Vật Phẩm Nhỏ (Thể Lực & Thời Gian)
                </h4>
              </div>
              <span className="text-xs text-slate-500">
                Đổi bằng Huy Hiệu bên dưới rồi bấm Dùng để nhận Ngọc hoặc Vé Skin
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SMALL_ITEM_KEYS.map((key) => {
                const meta = SMALL_ITEM_META[key];
                const count = getSmallItemCount(boxPurchaseCounts, key);
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-slate-900 border border-amber-300/40 flex items-center justify-center shrink-0">
                        <img
                          src={meta.iconUrl}
                          alt={meta.name}
                          className="w-9 h-9 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-slate-900 leading-tight">
                            {meta.name}
                          </p>
                          <span
                            data-testid={`bag-count-${key}`}
                            className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-900 tabular-nums shrink-0"
                          >
                            ×{count}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {meta.useLabel}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`use-small-item-${key}`}
                      disabled={count < 1}
                      onClick={() => onUseSmallItem(key)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors shrink-0 ${
                        count >= 1
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Dùng
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Per-Banner Small Items & Exchange Boxes */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="text-sm font-bold text-slate-900">
                Vật Phẩm Nhỏ & Vé Quy Đổi (Giới Hạn Riêng Banner Này)
              </h4>
              <span className="text-xs text-amber-950/75 font-medium">
                Mỗi Banner có số lượt đổi vật phẩm độc lập
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {REDEMPTION_BOX_ITEMS.map((box) => {
                const used = getBannerBoxPurchaseCount(
                  boxPurchaseCounts,
                  activeBannerId,
                  box.id
                );
                const remaining = Math.max(0, box.limit - used);
                const canBuy = remaining > 0 && wallet.gachaPoints >= box.pointCost;
                const isSmallItem = box.rewardKind === 'item';

                return (
                  <div
                    key={box.id}
                    className={`rounded-xl border bg-white p-3.5 flex flex-col justify-between gap-3 ${
                      isSmallItem ? 'border-sky-300 shadow-xs' : 'border-amber-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                          isSmallItem
                            ? 'bg-slate-900 border-sky-300/60'
                            : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <img
                          src={box.iconUrl}
                          alt={box.name}
                          className="w-10 h-10 object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {box.name}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {box.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1 text-xs">
                        <img
                          src={CURRENCY_META.gacha_points.icon}
                          alt=""
                          className="w-4 h-4 object-contain"
                        />
                        <span className="font-mono font-bold text-amber-800 tabular-nums">
                          {box.pointCost}
                        </span>
                        <span
                          data-testid={`box-remaining-${box.id}`}
                          className="text-slate-500 font-mono tabular-nums"
                        >
                          ({remaining}/{box.limit})
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid={`redeem-box-${box.id}`}
                        disabled={!canBuy}
                        onClick={() => onRedeemBox(box)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          canBuy
                            ? 'bg-slate-900 hover:bg-slate-800 text-white'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {remaining === 0 ? 'Hết lượt' : 'Đổi'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
