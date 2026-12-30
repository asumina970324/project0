import React from 'react';
import { Calendar, Check, Gift, Layers, Mic, Sparkles, Star, X } from 'lucide-react';
import { CRYSTAL_GEM_ICON, CURRENCY_META } from '../data/seedData';
import { BattlePassEffectPack, CharacterProfile, Skin } from '../types';
import { BP_AURA_PRESETS } from '../utils/battlePass';
import { resolveCharacterDisplay } from '../utils/elementMeta';
import { isFreeSkin } from '../utils/gachaEngine';
import { CrystalBadge } from './CrystalBadge';
import { BattlePassBadge } from './BattlePassBadge';
import { CRYSTAL_PERMANENT_BANNER_ID } from './CrystalGachaPanel';
import { CutoutImage } from './CutoutImage';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';

interface SkinDetailModalProps {
  skin: Skin | null;
  characterProfile?: CharacterProfile;
  owned: boolean;
  canAffordDirect: boolean;
  onClose: () => void;
  onBuyDirect: (skin: Skin) => void;
  onOpenGachaBanner: (bannerId: string) => void;
  onViewCharacter?: (charName: string) => void;
  appliedEffectPack?: BattlePassEffectPack | null;
}

export const SkinDetailModal: React.FC<SkinDetailModalProps> = ({
  skin,
  characterProfile,
  owned,
  canAffordDirect,
  onClose,
  onBuyDirect,
  onOpenGachaBanner,
  onViewCharacter,
  appliedEffectPack,
}) => {
  if (!skin) return null;

  const currency = CURRENCY_META[skin.priceCurrency];
  const isCrystal = skin.specialTag === 'crystal';
  const isBattlePass = skin.specialTag === 'battle_pass';
  const crystalCost =
    typeof skin.crystalGemCost === 'number' && skin.crystalGemCost > 0
      ? Math.round(skin.crystalGemCost)
      : 1;
  const isGacha = skin.acquisitionType === 'gacha';
  const isFree = isFreeSkin(skin);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết trang phục ${skin.name}`}
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chi tiết trang phục"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left artwork */}
        <div
          className={`relative md:col-span-6 bg-gradient-to-b from-slate-900/5 to-purple-900/10 border-b md:border-b-0 md:border-r border-slate-100 flex items-center justify-center p-6 min-h-[300px] md:min-h-[480px] ${
            appliedEffectPack ? `ring-2 ring-inset ${BP_AURA_PRESETS[appliedEffectPack.auraStyle]?.ringClass || ''}` : ''
          }`}
        >
          {appliedEffectPack && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-75"
              style={{
                background: BP_AURA_PRESETS[appliedEffectPack.auraStyle]?.glowCss,
              }}
            />
          )}
          {isCrystal ? (
            <CutoutImage
              src={skin.imageUrl}
              alt={skin.name}
              className="relative z-[1] w-full h-full max-h-[440px] object-contain drop-shadow-xl"
            />
          ) : (
            <img
              src={skin.imageUrl}
              alt={skin.name}
              referrerPolicy="no-referrer"
              className="relative z-[1] w-full h-full max-h-[440px] object-contain"
            />
          )}
          {isCrystal && (
            <div className="absolute top-4 left-4 z-10">
              <CrystalBadge size="md" surface="light" />
            </div>
          )}
          {isBattlePass && (
            <div className="absolute top-4 left-4 z-10">
              <BattlePassBadge size="sm" />
            </div>
          )}
          {appliedEffectPack && (
            <div
              className="absolute bottom-4 left-4 right-4 z-10 flex items-center gap-2 rounded-xl bg-slate-950/80 backdrop-blur-sm border border-white/20 px-3 py-2 text-xs text-white"
              data-testid="skin-applied-effect-badge"
            >
              <Sparkles
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: appliedEffectPack.accentHex || '#F59E0B' }}
              />
              <span className="truncate font-semibold">{appliedEffectPack.name}</span>
            </div>
          )}
        </div>

        {/* Right details */}
        <div className="md:col-span-6 p-6 md:p-7 flex flex-col justify-between gap-5 bg-slate-50/70">
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {isCrystalSkin(skin) ? (
                  <span className="font-bold text-indigo-700">
                    {formatSkinTierLabel(skin.tier)}
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-0.5 font-bold ${
                      skin.tier === 5 ? 'text-amber-600' : 'text-purple-700'
                    }`}
                  >
                    {skin.tier}★ <Star className="w-3.5 h-3.5 fill-current" />
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700">
                  {isCrystal
                    ? 'Skin Tag Crystal'
                    : isBattlePass
                      ? 'Skin Battle Pass (5★)'
                      : skin.acquisitionType === 'gacha'
                        ? 'Skin Gacha'
                        : isFree
                          ? 'Skin Miễn Phí (Free)'
                          : skin.acquisitionType === 'special'
                            ? 'Skin Đặc Biệt'
                            : 'Skin Thường'}
                </span>
                {isCrystal && <CrystalBadge size="xs" surface="light" />}
                {isBattlePass && <BattlePassBadge size="xs" />}
                {skin.versionAdded && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">{skin.versionAdded}</span>
                  </>
                )}
              </div>

              <h3 className="font-display text-2xl md:text-3xl font-bold text-slate-900 mt-1.5">
                {skin.name}
              </h3>

              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {skin.description}
              </p>
            </div>

            {/* Character Gacha Identity Box */}
            <div className="rounded-xl bg-white border border-slate-200 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={characterProfile?.avatarUrl || skin.imageUrl}
                  alt={skin.character}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover object-top bg-white border border-amber-300 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {characterProfile && (
                      <img
                        src={resolveCharacterDisplay(characterProfile).elementMeta.iconUrl}
                        alt=""
                        className="w-4 h-4 object-contain shrink-0"
                      />
                    )}
                    <span className="text-sm font-bold text-slate-900">
                      {skin.character}
                    </span>
                    {characterProfile?.title && (
                      <span className="text-xs text-slate-500 truncate">
                        · {characterProfile.title}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                    {characterProfile?.element && (
                      <span>
                        Hệ: <strong className="text-slate-700">{characterProfile.element}</strong>
                      </span>
                    )}
                    {characterProfile?.role && (
                      <span>
                        Vai trò: <strong className="text-slate-700">{characterProfile.role}</strong>
                      </span>
                    )}
                    {characterProfile?.nation && (
                      <span>
                        Quốc gia: <strong className="text-slate-700">{characterProfile.nation}</strong>
                      </span>
                    )}
                    {characterProfile?.cv && (
                      <span className="inline-flex items-center gap-1">
                        <Mic className="w-3 h-3 text-slate-400" />
                        {characterProfile.cv}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {onViewCharacter && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewCharacter(skin.character);
                  }}
                  className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-800 whitespace-nowrap"
                >
                  Hồ sơ & E6
                </button>
              )}
            </div>

            {/* General Gacha Metadata Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  Chủ đề
                </p>
                <p className="font-semibold text-slate-800 mt-0.5 truncate">
                  {skin.theme}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Ngày ra mắt
                </p>
                <p className="font-mono font-semibold text-slate-800 mt-0.5">
                  {skin.releaseDate}
                </p>
              </div>
              <div className="col-span-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5">
                <p className="text-[11px] text-slate-400">Hiệu ứng đi kèm</p>
                <p className="font-medium text-slate-800 mt-0.5">
                  {skin.effectSummary || 'Kèm Avatar nhân vật & Hiệu ứng sảnh chờ'}
                </p>
              </div>
            </div>

            {/* Price / Acquisition Box */}
            <div className="rounded-xl bg-white border border-slate-200 p-4 space-y-2">
              <p className="text-xs text-slate-500 font-medium">Phương thức sở hữu</p>
              <div className="flex items-center gap-3">
                {isCrystal ? (
                  <CutoutImage
                    src={CRYSTAL_GEM_ICON}
                    alt="Đá Quý Crystal"
                    autoCrop
                    className="w-9 h-9 object-contain shrink-0"
                  />
                ) : isFree ? (
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5" />
                  </div>
                ) : (
                  <img
                    src={currency.icon}
                    alt={currency.name}
                    className="w-9 h-9 object-contain shrink-0"
                  />
                )}
                <div>
                  <p
                    className={`font-mono text-lg font-bold tabular-nums ${
                      isCrystal
                        ? 'text-indigo-900'
                        : isFree
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                    }`}
                  >
                    {isCrystal
                      ? `${crystalCost} Đá Quý Crystal`
                      : isGacha
                        ? `${skin.gachaPointCost ?? 999} Huy Hiệu Gacha`
                        : isFree
                          ? 'Miễn Phí (Free)'
                          : `${skin.priceAmount.toLocaleString('vi-VN')} ${currency.name}`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isCrystal
                      ? 'Quay Banner Crystal Vĩnh Viễn để nhận Đá Quý đổi trang phục này'
                      : isGacha
                        ? 'Quay Banner để nổ trực tiếp hoặc tích đủ Huy Hiệu đổi'
                        : isFree
                          ? 'Nhận miễn phí vĩnh viễn không tốn Đá'
                          : 'Mua mở khóa vĩnh viễn trong kho trang phục'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {owned ? (
              <div className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white">
                <Check className="w-4 h-4" />
                Đã sở hữu trong bộ sưu tập
              </div>
            ) : isCrystal ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGachaBanner(CRYSTAL_PERMANENT_BANNER_ID);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 px-5 py-3 text-sm font-semibold text-white transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Mở Banner Crystal Vĩnh Viễn
              </button>
            ) : isGacha ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGachaBanner(skin.bannerId || 'banner-heartful-limit');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 px-5 py-3 text-sm font-semibold text-white transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Mở Banner Gacha Skin
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onBuyDirect(skin)}
                disabled={!canAffordDirect}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
                  canAffordDirect
                    ? isFree
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                {isFree && <Gift className="w-4 h-4" />}
                {isFree
                  ? 'Nhận Miễn Phí Ngay'
                  : canAffordDirect
                    ? `Mua ngay (${skin.priceAmount.toLocaleString('vi-VN')} ${currency.shortName})`
                    : `Không đủ ${currency.shortName}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
