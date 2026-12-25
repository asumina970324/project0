import React, { useEffect, useState } from 'react';
import { ArrowRight, Minus, Plus, Repeat, Sparkles, X } from 'lucide-react';
import { CURRENCY_META, EXCHANGE_RECIPES } from '../data/seedData';
import { BannerKind, ExchangeRecipeId, Wallet } from '../types';
import { getCurrencyBalance } from '../utils/gachaEngine';

interface CurrencyExchangePanelProps {
  wallet: Wallet;
  onConvert: (recipeId: ExchangeRecipeId, times: number) => void;
  defaultRecipeId?: ExchangeRecipeId;
}

export const CurrencyExchangePanel: React.FC<CurrencyExchangePanelProps> = ({
  wallet,
  onConvert,
  defaultRecipeId = 'stone_normal_to_ticket_limit',
}) => {
  const [selectedId, setSelectedId] = useState<ExchangeRecipeId>(defaultRecipeId);
  const [times, setTimes] = useState<number>(1);

  const recipe =
    EXCHANGE_RECIPES.find((r) => r.id === selectedId) || EXCHANGE_RECIPES[0];
  const fromMeta = CURRENCY_META[recipe.fromCurrency];
  const toMeta = CURRENCY_META[recipe.toCurrency];
  const available = getCurrencyBalance(wallet, recipe.fromCurrency);
  const maxTimes = Math.max(0, Math.floor(available / recipe.fromAmount));
  const clampedTimes = maxTimes === 0 ? 1 : Math.min(Math.max(1, times), maxTimes);
  const totalCost = recipe.fromAmount * clampedTimes;
  const totalGain = recipe.toAmount * clampedTimes;
  const canAfford = maxTimes >= 1 && available >= totalCost;

  useEffect(() => {
    setTimes(1);
  }, [selectedId]);

  return (
    <div className="space-y-6">
      {/* Recipe Selector Tabs (no table!) */}
      <div className="flex flex-wrap items-center gap-2">
        {EXCHANGE_RECIPES.map((r) => {
          const active = r.id === recipe.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedId(r.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border transition-all whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <img
                src={CURRENCY_META[r.toCurrency].icon}
                alt=""
                className="w-4 h-4 object-contain"
              />
              <span>{r.title}</span>
            </button>
          );
        })}
      </div>

      {/* Flexible Slider Stage */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900">
              {recipe.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tỉ lệ quy đổi:{' '}
              <strong className="font-mono text-slate-800">
                {recipe.fromAmount} {fromMeta.shortName} = {recipe.toAmount}{' '}
                {toMeta.shortName}
              </strong>{' '}
              · Đang có:{' '}
              <strong className="font-mono text-slate-800 tabular-nums">
                {available.toLocaleString('vi-VN')}
              </strong>{' '}
              {fromMeta.shortName}
            </p>
          </div>
        </div>

        {/* Visual Exchange Box */}
        <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-4">
          <div className="sm:col-span-5 rounded-xl bg-white border border-slate-200 p-4 flex items-center gap-3.5">
            <img
              src={fromMeta.icon}
              alt={fromMeta.name}
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <p className="text-xs text-slate-500">Tiêu hao {fromMeta.name}</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                -{totalCost.toLocaleString('vi-VN')}
              </p>
            </div>
          </div>

          <div className="sm:col-span-1 flex justify-center">
            <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div className="sm:col-span-5 rounded-xl bg-white border border-amber-300 p-4 flex items-center gap-3.5">
            <img
              src={toMeta.icon}
              alt={toMeta.name}
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <p className="text-xs text-slate-500">Nhận {toMeta.name}</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-emerald-700">
                +{totalGain.toLocaleString('vi-VN')}
              </p>
            </div>
          </div>
        </div>

        {/* Range Slider + Steppers */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={clampedTimes <= 1}
              onClick={() => setTimes(Math.max(1, clampedTimes - 1))}
              aria-label="Giảm số lượng đổi"
              className="w-9 h-9 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-slate-800"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              type="range"
              aria-label="Thanh kéo số lượng quy đổi"
              min={1}
              max={Math.max(1, maxTimes)}
              value={clampedTimes}
              disabled={maxTimes < 1}
              onChange={(e) => setTimes(Number(e.target.value))}
              className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
            />

            <button
              type="button"
              disabled={clampedTimes >= maxTimes}
              onClick={() => setTimes(Math.min(maxTimes, clampedTimes + 1))}
              aria-label="Tăng số lượng đổi"
              className="w-9 h-9 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center text-slate-800"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[1, 5, 10].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={maxTimes < preset}
                  onClick={() => setTimes(preset)}
                  className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-700"
                >
                  ×{preset}
                </button>
              ))}
              <button
                type="button"
                disabled={maxTimes < 1}
                onClick={() => setTimes(maxTimes)}
                className="px-3 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-xs font-semibold text-amber-900"
              >
                Tối đa ({maxTimes})
              </button>
            </div>

            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onConvert(recipe.id, clampedTimes)}
              className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold transition-colors ${
                canAfford
                  ? 'bg-slate-900 hover:bg-slate-800 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Repeat className="w-4 h-4" />
              Xác Nhận Quy Đổi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickConvertModalProps {
  open: boolean;
  wallet: Wallet;
  shortfallBanner: BannerKind | null;
  shortfallMissing: number;
  pendingRollCount: 1 | 5 | 10 | null;
  onConvert: (
    recipeId: ExchangeRecipeId,
    times: number,
    autoRollCount?: 1 | 5 | 10 | null
  ) => void;
  onClose: () => void;
}

export const QuickConvertModal: React.FC<QuickConvertModalProps> = ({
  open,
  wallet,
  shortfallBanner,
  shortfallMissing,
  pendingRollCount,
  onConvert,
  onClose,
}) => {
  const isNormalBanner = shortfallBanner === 'normal';
  const defaultRecipe: ExchangeRecipeId = isNormalBanner
    ? 'stone_normal_to_ticket_normal'
    : 'stone_normal_to_ticket_limit';

  const [recipeId, setRecipeId] = useState<ExchangeRecipeId>(defaultRecipe);
  const [times, setTimes] = useState<number>(Math.max(1, shortfallMissing));

  useEffect(() => {
    if (!open) return;
    setRecipeId(defaultRecipe);
    setTimes(Math.max(1, shortfallMissing || 1));
  }, [open, defaultRecipe, shortfallMissing]);

  if (!open) return null;

  const availableOptions: { id: ExchangeRecipeId; label: string }[] = isNormalBanner
    ? [
        { id: 'stone_normal_to_ticket_normal', label: 'Ngọc (100 = 1 vé)' },
        { id: 'points_to_ticket_normal', label: 'Huy Hiệu (10 = 1 vé)' },
      ]
    : [
        { id: 'stone_normal_to_ticket_limit', label: 'Ngọc (100 = 1 vé)' },
        { id: 'stone_star_to_ticket_limit', label: 'Đá Đặc Biệt (20 = 1 vé)' },
        { id: 'points_to_ticket_limit', label: 'Huy Hiệu (15 = 1 vé)' },
      ];

  const recipe =
    EXCHANGE_RECIPES.find((r) => r.id === recipeId) || EXCHANGE_RECIPES[0];
  const fromMeta = CURRENCY_META[recipe.fromCurrency];
  const toMeta = CURRENCY_META[recipe.toCurrency];
  const available = getCurrencyBalance(wallet, recipe.fromCurrency);
  const maxTimes = Math.max(0, Math.floor(available / recipe.fromAmount));
  const sliderVal =
    maxTimes === 0 ? 1 : Math.min(Math.max(1, times), maxTimes);
  const totalCost = recipe.fromAmount * sliderVal;
  const totalGain = recipe.toAmount * sliderVal;
  const canAfford = maxTimes >= 1 && available >= totalCost;
  const coversShortfall = shortfallMissing > 0 && totalGain >= shortfallMissing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận quy đổi vé quay skin"
      data-testid="quick-convert-modal"
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        {/* Clean Gacha-Game Confirmation Header */}
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold">
              {shortfallMissing > 0
                ? 'Không Đủ Vé · Quy Đổi Nhanh'
                : 'Quy Đổi Vé Quay Linh Hoạt'}
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              {shortfallMissing > 0
                ? `Còn thiếu ${shortfallMissing} ${toMeta.name} — Kéo chọn số lượng muốn đổi`
                : `Tỉ lệ chuẩn: ${recipe.fromAmount} ${fromMeta.shortName} = ${recipe.toAmount} ${toMeta.shortName}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ đổi vé"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Source Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {availableOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRecipeId(opt.id)}
                className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  recipeId === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Visual Conversion Pair */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={fromMeta.icon}
                alt={fromMeta.name}
                className="w-11 h-11 object-contain"
              />
              <div>
                <p className="font-mono text-xl font-bold tabular-nums text-slate-900">
                  {totalCost.toLocaleString('vi-VN')}
                </p>
                <p className="text-xs text-slate-500">
                  {fromMeta.shortName} (Có: {available.toLocaleString('vi-VN')})
                </p>
              </div>
            </div>

            <ArrowRight className="w-5 h-5 text-amber-600 shrink-0" />

            <div className="flex items-center gap-3">
              <img
                src={toMeta.icon}
                alt={toMeta.name}
                className="w-11 h-11 object-contain"
              />
              <div>
                <p className="font-mono text-xl font-bold tabular-nums text-emerald-700">
                  +{totalGain}
                </p>
                <p className="text-xs text-slate-500">{toMeta.name}</p>
              </div>
            </div>
          </div>

          {/* Flexible Slider */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={sliderVal <= 1}
                onClick={() => setTimes(Math.max(1, sliderVal - 1))}
                aria-label="Giảm vé đổi"
                className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="range"
                aria-label="Thanh kéo số vé muốn đổi"
                data-testid="exchange-slider"
                min={1}
                max={Math.max(1, maxTimes)}
                value={sliderVal}
                disabled={maxTimes < 1}
                onChange={(e) => setTimes(Number(e.target.value))}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />

              <button
                type="button"
                disabled={sliderVal >= maxTimes}
                onClick={() => setTimes(Math.min(maxTimes, sliderVal + 1))}
                aria-label="Tăng vé đổi"
                className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                {shortfallMissing > 0 && maxTimes >= shortfallMissing && (
                  <button
                    type="button"
                    onClick={() => setTimes(shortfallMissing)}
                    className="px-2.5 py-1 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-950 font-semibold"
                  >
                    Vừa đủ ({shortfallMissing})
                  </button>
                )}
                <button
                  type="button"
                  disabled={maxTimes < 10}
                  onClick={() => setTimes(10)}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-semibold"
                >
                  ×10
                </button>
                <button
                  type="button"
                  disabled={maxTimes < 1}
                  onClick={() => setTimes(maxTimes)}
                  className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 font-semibold"
                >
                  Tối đa ({maxTimes})
                </button>
              </div>
              <span className="text-slate-500 font-mono tabular-nums">
                {sliderVal} / {maxTimes} vé khả dụng
              </span>
            </div>
          </div>

          {/* Confirm / Cancel */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 text-sm font-semibold text-slate-700"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={() =>
                onConvert(
                  recipe.id,
                  sliderVal,
                  coversShortfall ? pendingRollCount : null
                )
              }
              className={`flex-[1.5] inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors ${
                canAfford
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950 shadow-sm'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {coversShortfall && pendingRollCount
                ? `Đổi ${totalGain} Vé & Quay ×${pendingRollCount}`
                : `Xác Nhận Đổi ${totalGain} Vé`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
