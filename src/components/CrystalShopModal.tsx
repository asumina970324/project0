import React from 'react';
import { ArrowLeft, Check, Gem, Sparkles, Star, X } from 'lucide-react';
import {
  CRYSTAL_GEM_ICON,
  CRYSTAL_SHARD_FIVE_STAR_COST,
  CRYSTAL_SHARD_FOUR_STAR_COST,
  CRYSTAL_SHARD_TO_GEM_COST,
  CRYSTAL_SHARDS_ICON,
} from '../data/seedData';
import { Skin, Wallet } from '../types';
import {
  getCurrencyBalance,
  resolveCrystalFiveStarShopSkins,
  resolveCrystalFourStarPoolSkins,
} from '../utils/gachaEngine';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';
import { CrystalBadge } from './CrystalBadge';
import { CutoutImage } from './CutoutImage';

interface CrystalShopModalProps {
  open: boolean;
  skins: Skin[];
  crystalPoolSkinIds: string[];
  wallet: Wallet;
  ownedSkinIds: string[];
  onClose: () => void;
  onRedeemCrystalSkin: (skin: Skin) => void;
  onRedeemGemWithShards: () => void;
  onRedeemSkinWithShards: (skin: Skin, shardCost: number) => void;
  onSelectSkin: (skin: Skin) => void;
}

export const CrystalShopModal: React.FC<CrystalShopModalProps> = ({
  open,
  skins,
  crystalPoolSkinIds,
  wallet,
  ownedSkinIds,
  onClose,
  onRedeemCrystalSkin,
  onRedeemGemWithShards,
  onRedeemSkinWithShards,
  onSelectSkin,
}) => {
  if (!open) return null;

  const crystalSkins = skins.filter((s) => isCrystalSkin(s));
  const fiveStarPool = resolveCrystalFiveStarShopSkins(skins);
  const fourStarPool = resolveCrystalFourStarPoolSkins(skins, crystalPoolSkinIds);

  const gemBalance = getCurrencyBalance(wallet, 'crystal_gem');
  const shardsBalance = getCurrencyBalance(wallet, 'crystal_shards');
  const canExchangeGem = shardsBalance >= CRYSTAL_SHARD_TO_GEM_COST;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Shop Đá Quý Crystal & Crystal Shards"
      data-testid="crystal-shop-modal"
    >
      <div className="relative w-full max-w-5xl rounded-2xl border border-indigo-300/60 bg-gradient-to-b from-[#EEF2FF] via-[#F8FAFC] to-[#F5F3FF] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 md:px-7 py-4 bg-gradient-to-r from-[#171235] via-[#261E52] to-[#112240] text-white border-b border-indigo-300/30 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Quay lại Banner Crystal"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/20 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-xl md:text-2xl font-bold text-white">
                  Shop Đá Quý Crystal & Shards
                </h3>
                <CrystalBadge size="sm" surface="dark" />
              </div>
              <p className="text-xs text-indigo-100/85 mt-0.5">
                Đổi Đá Quý lấy Skin Bậc Crystal, hoặc dùng Crystal Shards quy đổi Đá Quý & Skin 5★ / 4★ Pool
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-purple-200/40 px-3 py-1.5">
              <CutoutImage
                src={CRYSTAL_SHARDS_ICON}
                alt="Crystal Shards"
                autoCrop
                maxDimension={160}
                className="w-6 h-6 object-contain shrink-0"
              />
              <span
                data-testid="crystal-shop-shards-balance"
                className="font-mono text-xs sm:text-sm font-bold tabular-nums text-purple-100"
              >
                {shardsBalance.toLocaleString('vi-VN')} Shards
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-white/10 border border-sky-200/40 px-3 py-1.5">
              <CutoutImage
                src={CRYSTAL_GEM_ICON}
                alt="Đá Quý Crystal"
                autoCrop
                maxDimension={160}
                className="w-6 h-6 object-contain shrink-0"
              />
              <span
                data-testid="crystal-shop-gem-balance"
                className="font-mono text-xs sm:text-sm font-bold tabular-nums text-sky-100"
              >
                {gemBalance.toLocaleString('vi-VN')} Đá Quý
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng Kho Đổi Đá Quý Crystal"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 md:p-7 overflow-y-auto space-y-7">
          {/* Section 1: Crystal Tier Skins */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display text-lg font-bold text-slate-900">
                1. Trang Phục Bậc Crystal (Đổi Bằng Đá Quý Crystal)
              </h4>
            </div>

            {crystalSkins.length === 0 ? (
              <div className="rounded-xl border border-dashed border-indigo-300 bg-white p-6 text-center text-sm text-slate-600">
                Chưa có trang phục nào bậc Crystal.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {crystalSkins.map((skin) => {
                  const gemCost =
                    typeof skin.crystalGemCost === 'number' && skin.crystalGemCost > 0
                      ? Math.round(skin.crystalGemCost)
                      : 1;
                  const owned = ownedSkinIds.includes(skin.id);
                  const canRedeem = gemBalance >= gemCost;

                  return (
                    <div
                      key={skin.id}
                      data-testid={`crystal-shop-skin-${skin.id}`}
                      className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-[#19143B] via-[#221A4C] to-[#132245] text-white p-4 flex flex-col sm:flex-row items-stretch gap-4 shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectSkin(skin);
                        }}
                        className="relative w-full sm:w-40 h-44 rounded-xl bg-slate-950/45 border border-indigo-300/35 overflow-hidden shrink-0 flex items-center justify-center p-2 hover:border-amber-300 transition-colors"
                      >
                        <CutoutImage
                          src={skin.imageUrl}
                          alt={skin.name}
                          autoCrop
                          maxDimension={600}
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute top-1.5 left-1.5">
                          <CrystalBadge size="xs" surface="dark" />
                        </div>
                      </button>

                      <div className="flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-indigo-200">
                            <span className="font-semibold text-amber-200 truncate">
                              {skin.character} · {skin.theme}
                            </span>
                            <span className="font-bold text-sky-200 shrink-0">
                              {formatSkinTierLabel(skin.tier)}
                            </span>
                          </div>
                          <h5 className="text-lg font-bold text-white mt-0.5">
                            {skin.name}
                          </h5>
                          <p className="text-xs text-indigo-100/80 mt-1 line-clamp-2">
                            {skin.effectSummary || skin.tagline}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/15">
                          <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums text-sky-100 whitespace-nowrap">
                            <CutoutImage
                              src={CRYSTAL_GEM_ICON}
                              alt=""
                              autoCrop
                              maxDimension={120}
                              className="w-5 h-5 object-contain shrink-0"
                            />
                            <span>{gemCost} Đá Quý</span>
                          </div>

                          {owned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 bg-emerald-500/25 border border-emerald-300/40 px-3 py-1.5 rounded-lg whitespace-nowrap">
                              <Check className="w-3.5 h-3.5" />
                              Đã sở hữu
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!canRedeem}
                              data-testid={`redeem-crystal-skin-${skin.id}`}
                              onClick={() => onRedeemCrystalSkin(skin)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                                canRedeem
                                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-yellow-200 text-slate-950 shadow-sm'
                                  : 'bg-white/10 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {canRedeem ? (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" />
                                  Đổi Skin Crystal
                                </>
                              ) : (
                                <>
                                  <Gem className="w-3.5 h-3.5" />
                                  Thiếu {gemCost - gemBalance} Đá Quý
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: 2,100 Crystal Shards -> 1 Đá Quý Crystal */}
          <section className="rounded-2xl border border-purple-200 bg-white p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-slate-900 border border-purple-300/45 flex items-center justify-center shrink-0">
                <CutoutImage
                  src={CRYSTAL_GEM_ICON}
                  alt="Đá Quý Crystal"
                  autoCrop
                  maxDimension={160}
                  className="w-9 h-9 object-contain"
                />
              </div>
              <div>
                <h4 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  2. Quy Đổi Đá Quý Crystal Bằng Crystal Shards
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dùng{' '}
                  <strong className="font-mono text-purple-800">
                    {CRYSTAL_SHARD_TO_GEM_COST.toLocaleString('vi-VN')} Crystal Shards
                  </strong>{' '}
                  để đúc ngay <strong className="text-indigo-800">1 Đá Quý Crystal</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!canExchangeGem}
              data-testid="redeem-gem-with-shards-btn"
              onClick={onRedeemGemWithShards}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                canExchangeGem
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CutoutImage
                src={CRYSTAL_SHARDS_ICON}
                alt=""
                autoCrop
                maxDimension={120}
                className="w-4 h-4 object-contain"
              />
              {canExchangeGem
                ? `Đổi 1 Đá Quý (${CRYSTAL_SHARD_TO_GEM_COST.toLocaleString('vi-VN')} Shards)`
                : `Thiếu ${(CRYSTAL_SHARD_TO_GEM_COST - shardsBalance).toLocaleString('vi-VN')} Shards`}
            </button>
          </section>

          {/* Section 3: Redeem 5★ Janelle/Gladius (1,100 Shards) & 4★ Pool Skins (110 Shards) */}
          <section className="space-y-4">
            <h4 className="font-display text-lg font-bold text-slate-900">
              3. Đổi Skin 5★ & 4★ Pool Bằng Crystal Shards
            </h4>

            {/* Janelle 5★ & Gladius 5★ */}
            {fiveStarPool.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-amber-800">
                  Skin 5★ Trọng Tâm — {CRYSTAL_SHARD_FIVE_STAR_COST.toLocaleString('vi-VN')} Crystal Shards / Skin
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {fiveStarPool.map((skin) => {
                    const owned = ownedSkinIds.includes(skin.id);
                    const canBuy = shardsBalance >= CRYSTAL_SHARD_FIVE_STAR_COST;
                    return (
                      <div
                        key={skin.id}
                        data-testid={`crystal-shard-shop-${skin.id}`}
                        className="rounded-xl border border-amber-200 bg-white p-3.5 flex items-center justify-between gap-3 shadow-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectSkin(skin);
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <img
                            src={skin.imageUrl}
                            alt={skin.name}
                            referrerPolicy="no-referrer"
                            className="w-16 h-16 rounded-lg object-contain bg-slate-50 border border-amber-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                              <span>{skin.character}</span>
                              <span>· 5★</span>
                              <Star className="w-3 h-3 fill-current" />
                            </p>
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {skin.name}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-purple-800 mt-0.5">
                              {CRYSTAL_SHARD_FIVE_STAR_COST.toLocaleString('vi-VN')} Shards
                            </p>
                          </div>
                        </button>

                        {owned ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Đã có
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            data-testid={`redeem-shard-skin-${skin.id}`}
                            onClick={() =>
                              onRedeemSkinWithShards(skin, CRYSTAL_SHARD_FIVE_STAR_COST)
                            }
                            className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                              canBuy
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {canBuy ? 'Đổi 5★' : 'Thiếu Shards'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4 Pool 4★ Skins */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-purple-800">
                4 Skin 4★ Trong Pool — {CRYSTAL_SHARD_FOUR_STAR_COST} Crystal Shards / Skin
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {fourStarPool.map((skin) => {
                  const owned = ownedSkinIds.includes(skin.id);
                  const canBuy = shardsBalance >= CRYSTAL_SHARD_FOUR_STAR_COST;
                  return (
                    <div
                      key={skin.id}
                      data-testid={`crystal-shard-shop-${skin.id}`}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between gap-3 shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectSkin(skin);
                        }}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left"
                      >
                        <img
                          src={skin.imageUrl}
                          alt={skin.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-lg object-contain bg-slate-50 border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-purple-700">
                            {skin.character} · {formatSkinTierLabel(skin.tier)}
                          </p>
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {skin.name}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-purple-800 mt-0.5">
                            {CRYSTAL_SHARD_FOUR_STAR_COST} Shards
                          </p>
                        </div>
                      </button>

                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Đã có
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canBuy}
                          data-testid={`redeem-shard-skin-${skin.id}`}
                          onClick={() =>
                            onRedeemSkinWithShards(skin, CRYSTAL_SHARD_FOUR_STAR_COST)
                          }
                          className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                            canBuy
                              ? 'bg-purple-600 hover:bg-purple-500 text-white'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {canBuy ? 'Đổi 4★' : 'Thiếu Shards'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
