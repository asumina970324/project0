import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BattlePassAuraStyle,
  BattlePassRewardItem,
  BattlePassRewardKind,
  BattlePassSeason,
  CharacterProfile,
  Skin,
  WeaponProfile,
} from '../types';
import {
  BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS,
  BATTLE_PASS_DEFAULT_PLUS_PRICE,
  BP_AURA_PRESETS,
  BP_REWARD_META,
  buildDefaultBattlePassLevels,
  computeBattlePassTotals,
  computeNextVersionRange,
  createDefaultBattlePassSeason,
  resolveRewardIconUrl,
} from '../utils/battlePass';
import {
  CHEST_CHARACTER_ICON,
  CHEST_WEAPON_ICON,
} from '../data/seedData';
import { readFileAsOptimizedDataUrl } from '../utils/imageInput';
import { BattlePassBadge } from './BattlePassBadge';

interface AdminBattlePassEditorProps {
  seasons: BattlePassSeason[];
  activeSeasonId: string;
  skins: Skin[];
  weapons: WeaponProfile[];
  characters?: CharacterProfile[];
  onSaveSeason: (season: BattlePassSeason) => void;
  onDeleteSeason: (seasonId: string) => void;
  onSetActiveSeason: (seasonId: string) => void;
}

const REWARD_KINDS = Object.keys(BP_REWARD_META) as BattlePassRewardKind[];
const AURA_STYLES = Object.keys(BP_AURA_PRESETS) as BattlePassAuraStyle[];

const TIER_TABS = Array.from({ length: 8 }, (_, idx) => ({
  index: idx,
  start: idx * 10 + 1,
  end: idx * 10 + 10,
  label: `Lv ${idx * 10 + 1}–${idx * 10 + 10}`,
}));

function cloneSeason(season: BattlePassSeason): BattlePassSeason {
  return {
    ...season,
    effectPack: { ...season.effectPack },
    odoramentaPoolWeaponIds: season.odoramentaPoolWeaponIds
      ? [...season.odoramentaPoolWeaponIds]
      : undefined,
    weaponChest4PoolIds: season.weaponChest4PoolIds
      ? [...season.weaponChest4PoolIds]
      : undefined,
    weaponChest5PoolIds: season.weaponChest5PoolIds
      ? [...season.weaponChest5PoolIds]
      : undefined,
    characterChestPoolNames: season.characterChestPoolNames
      ? [...season.characterChestPoolNames]
      : undefined,
    levels: season.levels.map((slot) => ({
      ...slot,
      free: { ...slot.free },
      paid: { ...slot.paid },
    })),
    missions: season.missions.map((m) => ({ ...m })),
  };
}

export const AdminBattlePassEditor: React.FC<AdminBattlePassEditorProps> = ({
  seasons,
  activeSeasonId,
  skins,
  weapons,
  characters = [],
  onSaveSeason,
  onDeleteSeason,
  onSetActiveSeason,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    activeSeasonId || seasons[0]?.id || ''
  );
  const [draft, setDraft] = useState<BattlePassSeason>(() => {
    const base =
      seasons.find((s) => s.id === activeSeasonId) ||
      seasons[0] ||
      createDefaultBattlePassSeason(skins[0]?.id || '', 1, '1.0 – 1.1');
    return cloneSeason(base);
  });
  const [dirty, setDirty] = useState(false);
  const [tierIdx, setTierIdx] = useState(0);
  const [savedMsg, setSavedMsg] = useState('');
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const target = seasons.find((s) => s.id === selectedId);
    if (target) {
      setDraft(cloneSeason(target));
      setDirty(false);
    } else if (seasons[0]) {
      setSelectedId(seasons[0].id);
      setDraft(cloneSeason(seasons[0]));
      setDirty(false);
    }
  }, [selectedId, seasons]);

  const totals = useMemo(() => computeBattlePassTotals(draft), [draft]);
  const tierRange = TIER_TABS[tierIdx] || TIER_TABS[0];
  const visibleLevels = useMemo(
    () =>
      draft.levels.filter(
        (slot) => slot.level >= tierRange.start && slot.level <= tierRange.end
      ),
    [draft.levels, tierRange]
  );

  const weapons4 = useMemo(
    () => weapons.filter((w) => w.rarity === 4),
    [weapons]
  );
  const weapons5 = useMemo(
    () => weapons.filter((w) => w.rarity === 5),
    [weapons]
  );

  const updateField = <K extends keyof BattlePassSeason>(
    key: K,
    value: BattlePassSeason[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSavedMsg('');
  };

  const updateEffectPack = <K extends keyof BattlePassSeason['effectPack']>(
    key: K,
    value: BattlePassSeason['effectPack'][K]
  ) => {
    setDraft((prev) => {
      const nextFx = { ...prev.effectPack, [key]: value };
      const nextLevels = prev.levels.map((slot) => {
        if (slot.paid.kind === 'effect_pack' && slot.paid.refId === prev.effectPack.id) {
          return {
            ...slot,
            paid: { ...slot.paid, label: nextFx.name },
          };
        }
        return slot;
      });
      return { ...prev, effectPack: nextFx, levels: nextLevels };
    });
    setDirty(true);
    setSavedMsg('');
  };

  const updateSlotReward = (
    level: number,
    track: 'free' | 'paid',
    patch: Partial<BattlePassRewardItem>
  ) => {
    setDraft((prev) => ({
      ...prev,
      levels: prev.levels.map((slot) => {
        if (slot.level !== level) return slot;
        const nextReward: BattlePassRewardItem = {
          ...slot[track],
          ...patch,
        };
        if (patch.kind) {
          nextReward.label = BP_REWARD_META[patch.kind]?.label || nextReward.label;
          if (patch.kind === 'skin' && !nextReward.refId) {
            nextReward.refId = prev.featuredSkinId || skins[0]?.id || '';
          }
          if (patch.kind === 'effect_pack' && !nextReward.refId) {
            nextReward.refId = prev.effectPack.id;
            nextReward.label = prev.effectPack.name;
          }
        }
        return {
          ...slot,
          [track]: nextReward,
        };
      }),
    }));
    setDirty(true);
    setSavedMsg('');
  };

  const toggleHighlight = (level: number) => {
    setDraft((prev) => ({
      ...prev,
      levels: prev.levels.map((slot) =>
        slot.level === level ? { ...slot, isHighlight: !slot.isHighlight } : slot
      ),
    }));
    setDirty(true);
  };

  const toggleWeaponChestPool = (rarity: 4 | 5, weaponId: string) => {
    const key = rarity === 4 ? 'weaponChest4PoolIds' : 'weaponChest5PoolIds';
    setDraft((prev) => {
      const current = prev[key] || [];
      const exists = current.includes(weaponId);
      if (exists) {
        const next = current.filter((id) => id !== weaponId);
        return { ...prev, [key]: next.length > 0 ? next : undefined };
      }
      if (current.length >= 4) {
        return prev;
      }
      return { ...prev, [key]: [...current, weaponId] };
    });
    setDirty(true);
    setSavedMsg('');
  };

  const toggleCharacterPool = (charName: string) => {
    setDraft((prev) => {
      const current = prev.characterChestPoolNames || [];
      const exists = current.includes(charName);
      const next = exists
        ? current.filter((n) => n !== charName)
        : [...current, charName];
      return {
        ...prev,
        characterChestPoolNames: next.length > 0 ? next : undefined,
      };
    });
    setDirty(true);
    setSavedMsg('');
  };

  const handleCreateNextSeason = () => {
    const { seasonNumber, versionRange } = computeNextVersionRange(seasons);
    const defaultSkinId =
      skins.find((s) => s.specialTag === 'battle_pass')?.id ||
      skins.find((s) => s.tier === 5)?.id ||
      skins[0]?.id ||
      '';
    const created = createDefaultBattlePassSeason(defaultSkinId, seasonNumber, versionRange);
    created.updatedAt = Date.now();
    onSaveSeason(created);
    setSelectedId(created.id);
    setDraft(cloneSeason(created));
    setDirty(false);
    setSavedMsg(`Đã tạo mùa mới ${versionRange} (80 cấp).`);
  };

  const handleResetLevels = () => {
    setDraft((prev) => ({
      ...prev,
      levels: buildDefaultBattlePassLevels(
        prev.featuredSkinId,
        prev.effectPack,
        prev.odoramentaChestTitle || 'Rương Vũ Khí Tự Chọn'
      ),
    }));
    setDirty(true);
    setSavedMsg('Đã khôi phục mẫu 80 cấp chuẩn (Skin Lv.50, Rương VK 4★ Lv.30 & 5★ Lv.70).');
  };

  const handleHeroUpload = async (file: File) => {
    try {
      const dataUrl = await readFileAsOptimizedDataUrl(file);
      updateField('featuredHeroImageUrl', dataUrl);
    } catch {
      // Ignore invalid image files silently
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: BattlePassSeason = {
      ...draft,
      title: draft.title.trim() || `Hộp Tiếp Tế · Mùa ${draft.seasonNumber}`,
      versionRange: draft.versionRange.trim() || '1.0 – 1.1',
      durationNote: draft.durationNote.trim() || `Phiên bản ${draft.versionRange.trim()}`,
      unlockPriceNormalStones: Math.max(
        0,
        Math.floor(Number(draft.unlockPriceNormalStones) || 0)
      ),
      plusPriceNormalStones: Math.max(
        0,
        Math.floor(Number(draft.plusPriceNormalStones ?? BATTLE_PASS_DEFAULT_PLUS_PRICE) || 0)
      ),
      plusBonusLevels: Math.max(
        0,
        Math.floor(Number(draft.plusBonusLevels ?? BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS) || 0)
      ),
      expPerLevel: Math.max(10, Math.floor(Number(draft.expPerLevel) || 100)),
      updatedAt: Date.now(),
    };
    onSaveSeason(cleaned);
    setDirty(false);
    setSavedMsg(`Đã lưu "${cleaned.title}" (${cleaned.versionRange}).`);
  };

  const isCurrentActive = draft.id === activeSeasonId;

  return (
    <form
      onSubmit={handleSave}
      data-testid="admin-battlepass-editor"
      className="space-y-6"
    >
      {/* Season Switcher Header */}
      <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BattlePassBadge size="sm" />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Quản Trị Hộp Tiếp Tế (Battle Pass)
              </h3>
              <p className="text-xs text-slate-500">
                Mỗi mùa kéo dài 2 phiên bản · Skin Lv.50 · Rương VK 4★ (Lv.30) & 5★ (Lv.70) chọn 1/4
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="admin-bp-create-season"
              onClick={handleCreateNextSeason}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3.5 py-2 text-xs font-bold text-indigo-900"
            >
              <Plus className="w-4 h-4" />
              Tạo Pass Mới (2 Ver)
            </button>
            <button
              type="submit"
              data-testid="admin-bp-save"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                dirty
                  ? 'bg-[#F5EC2B] hover:bg-yellow-300 text-zinc-950'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-white'
              }`}
            >
              <Save className="w-4 h-4" />
              Lưu Cấu Hình
            </button>
          </div>
        </div>

        {/* Season Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          {seasons.map((s) => {
            const selected = s.id === draft.id;
            const active = s.id === activeSeasonId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                  selected
                    ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                }`}
              >
                <span className="font-mono text-[11px]">{s.versionRange}</span>
                <span className="truncate max-w-[240px]">{s.title}</span>
                {active && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#F5EC2B] text-zinc-950">
                    Đang mở
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {!isCurrentActive ? (
              <button
                type="button"
                onClick={() => {
                  onSetActiveSeason(draft.id);
                  setSavedMsg(`Đã đặt "${draft.title}" làm mùa hiện tại.`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 font-semibold text-emerald-900"
              >
                <Check className="w-3.5 h-3.5" />
                Đặt làm mùa hiện tại
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <Check className="w-3.5 h-3.5" />
                Đang hiển thị mặc định ở trang Hộp Tiếp Tế
              </span>
            )}
            {seasons.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  onDeleteSeason(draft.id);
                  setSavedMsg('Đã xóa mùa Hộp Tiếp Tế.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 font-semibold text-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa mùa này
              </button>
            )}
          </div>
          {savedMsg && (
            <span className="text-emerald-700 font-semibold">{savedMsg}</span>
          )}
        </div>
      </section>

      {/* Reward Totals Audit Strip */}
      <section className="rounded-2xl bg-zinc-900 text-white p-4 md:p-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Tổng cấp', value: totals.totalLevels, color: 'text-white' },
          { label: 'Đá hoàn trả', value: totals.refundNormalStones.toLocaleString('vi-VN'), color: 'text-[#F5EC2B]' },
          { label: 'Ngọc trả phí', value: totals.paidGems.toLocaleString('vi-VN'), color: 'text-amber-300' },
          { label: 'Vé thường (Free)', value: totals.freeStandardTickets, color: 'text-sky-300' },
          { label: 'Vé limit (Paid)', value: totals.paidLimitTickets, color: 'text-rose-300' },
          { label: 'Skin (Lv.50)', value: totals.skinCount, color: 'text-amber-200' },
          { label: 'Hiệu ứng (Lv.40)', value: totals.effectPackCount, color: 'text-purple-300' },
          { label: 'Rương VK 4★/5★', value: totals.odoramentaChestCount, color: 'text-emerald-300' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl bg-white/5 border border-white/10 px-3 py-2"
          >
            <p className="text-[11px] text-zinc-400 truncate">{stat.label}</p>
            <p className={`font-mono text-lg font-bold tabular-nums mt-0.5 ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {/* Metadata + Pricing + Effect Pack */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-600" />
            <h4 className="font-display text-base font-bold text-slate-900">
              Thông Tin Mùa & Giá Hai Gói Tiếp Tế
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">Tên Hộp Tiếp Tế</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateField('title', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">
                Phiên bản (2 ver / pass)
              </span>
              <input
                type="text"
                value={draft.versionRange}
                onChange={(e) => updateField('versionRange', e.target.value)}
                placeholder="1.0 – 1.1"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-600">Mô tả ngắn</span>
              <input
                type="text"
                value={draft.subtitle}
                onChange={(e) => updateField('subtitle', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
                <img src="/assets/icons/stone_star.png" alt="" className="w-4 h-4 object-contain" />
                Giá Gói Cao Cấp (Ngọc Đặc Biệt)
              </span>
              <input
                type="number"
                min={0}
                value={draft.unlockPriceNormalStones}
                onChange={(e) =>
                  updateField('unlockPriceNormalStones', Math.max(0, Number(e.target.value) || 0))
                }
                data-testid="admin-bp-price"
                className="w-full rounded-xl border border-amber-300 bg-amber-50/50 px-3 py-2 text-sm font-mono font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5">
                <img src="/assets/icons/stone_star.png" alt="" className="w-4 h-4 object-contain" />
                Giá Gói Plus (Ngọc Đặc Biệt)
              </span>
              <input
                type="number"
                min={0}
                value={draft.plusPriceNormalStones ?? BATTLE_PASS_DEFAULT_PLUS_PRICE}
                onChange={(e) =>
                  updateField('plusPriceNormalStones', Math.max(0, Number(e.target.value) || 0))
                }
                data-testid="admin-bp-plus-price"
                className="w-full rounded-xl border border-rose-300 bg-rose-50/50 px-3 py-2 text-sm font-mono font-bold text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-rose-700">
                Cấp cộng ngay khi mua Plus
              </span>
              <input
                type="number"
                min={0}
                max={40}
                value={draft.plusBonusLevels ?? BATTLE_PASS_DEFAULT_PLUS_BONUS_LEVELS}
                onChange={(e) =>
                  updateField('plusBonusLevels', Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">EXP mỗi cấp</span>
              <input
                type="number"
                min={10}
                value={draft.expPerLevel}
                onChange={(e) =>
                  updateField('expPerLevel', Math.max(10, Number(e.target.value) || 100))
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">Skin Chủ Đề (Lv.50)</span>
              <select
                value={draft.featuredSkinId}
                onChange={(e) => updateField('featuredSkinId', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
              >
                {skins.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.specialTag === 'battle_pass' ? '★ [BP] ' : ''}
                    {s.character} — {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">Ghi chú thời hạn</span>
              <input
                type="text"
                value={draft.durationNote}
                onChange={(e) => updateField('durationNote', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </label>

            <div className="sm:col-span-2 space-y-1.5">
              <span className="text-xs font-semibold text-slate-600">
                Ảnh nền / Splash tùy chỉnh (để trống sẽ lấy ảnh Skin chủ đề)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={draft.featuredHeroImageUrl || ''}
                  onChange={(e) => updateField('featuredHeroImageUrl', e.target.value)}
                  placeholder="https://... hoặc tải ảnh lên"
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
                <input
                  ref={heroFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleHeroUpload(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => heroFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Tải ảnh
                </button>
                {draft.featuredHeroImageUrl && (
                  <button
                    type="button"
                    onClick={() => updateField('featuredHeroImageUrl', '')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Xóa
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Effect Pack Card */}
        <section className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-3.5 self-start">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <h4 className="font-display text-base font-bold text-slate-900">
              Gói Hiệu Ứng Áp Dụng Skin (Lv.40)
            </h4>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">Tên gói hiệu ứng</span>
            <input
              type="text"
              value={draft.effectPack.name}
              onChange={(e) => updateEffectPack('name', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">Mô tả</span>
            <textarea
              rows={2}
              value={draft.effectPack.description}
              onChange={(e) => updateEffectPack('description', e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 resize-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">Kiểu hào quang</span>
              <select
                value={draft.effectPack.auraStyle}
                onChange={(e) => {
                  const nextStyle = e.target.value as BattlePassAuraStyle;
                  updateEffectPack('auraStyle', nextStyle);
                  updateEffectPack('accentHex', BP_AURA_PRESETS[nextStyle].defaultHex);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white"
              >
                {AURA_STYLES.map((style) => (
                  <option key={style} value={style}>
                    {BP_AURA_PRESETS[style].label}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-600">Màu điểm nhấn</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draft.effectPack.accentHex || '#F59E0B'}
                  onChange={(e) => updateEffectPack('accentHex', e.target.value)}
                  className="w-9 h-8 rounded border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={draft.effectPack.accentHex || '#F59E0B'}
                  onChange={(e) => updateEffectPack('accentHex', e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Weapon Chests (4★ & 5★ pick 1 of 4) + Character Chest */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[
          {
            rarity: 4 as const,
            title: 'Rương Vũ Khí 4★ (Chọn 1/4)',
            sub: 'Cấp 30 · Đã chọn',
            list: weapons4.length > 0 ? weapons4 : weapons,
            selected: draft.weaponChest4PoolIds || [],
            accent: 'border-violet-300 bg-violet-50/40',
            badge: 'text-violet-700 bg-violet-100',
          },
          {
            rarity: 5 as const,
            title: 'Rương Vũ Khí 5★ (Chọn 1/4)',
            sub: 'Cấp 70 · Đã chọn',
            list: weapons5.length > 0 ? weapons5 : weapons,
            selected: draft.weaponChest5PoolIds || [],
            accent: 'border-amber-300 bg-amber-50/40',
            badge: 'text-amber-800 bg-amber-100',
          },
        ].map((box) => (
          <section
            key={box.rarity}
            className={`rounded-2xl border shadow-sm p-5 space-y-3 bg-white ${box.accent}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img src={CHEST_WEAPON_ICON} alt="" className="w-9 h-9 object-contain shrink-0" />
                <div className="min-w-0">
                  <h4 className="font-display text-sm font-bold text-slate-900 truncate">
                    {box.title}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {box.sub}{' '}
                    <span className={`font-mono font-bold px-1.5 py-0.5 rounded ${box.badge}`}>
                      {box.selected.length}/4
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1 bg-white">
              {box.list.length === 0 ? (
                <p className="text-xs text-slate-400 px-2 py-2">
                  Chưa có vũ khí {box.rarity}★ nào.
                </p>
              ) : (
                box.list.map((w) => {
                  const checked = box.selected.includes(w.id);
                  const disabled = !checked && box.selected.length >= 4;
                  return (
                    <label
                      key={w.id}
                      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${
                        disabled
                          ? 'opacity-45 cursor-not-allowed'
                          : 'hover:bg-slate-50 cursor-pointer text-slate-800'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleWeaponChestPool(box.rarity, w.id)}
                        className="rounded border-slate-300"
                      />
                      <span className="truncate font-medium">{w.name}</span>
                      <span className="ml-auto font-mono text-[10px] text-slate-400">
                        {w.rarity}★
                      </span>
                    </label>
                  );
                })
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Chọn tối đa 4 vũ khí. Nếu bỏ trống, rương sẽ tự lấy 4 vũ khí {box.rarity}★ đầu tiên.
            </p>
          </section>
        ))}

        {/* Character Chest Pool */}
        <section className="rounded-2xl border border-sky-300 bg-white shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <img src={CHEST_CHARACTER_ICON} alt="" className="w-9 h-9 object-contain shrink-0" />
            <div>
              <h4 className="font-display text-sm font-bold text-slate-900">
                Rương Char Tự Chọn (Lv.60)
              </h4>
              <p className="text-[11px] text-slate-500">
                Bỏ trống = mở toàn bộ {characters.length} nhân vật
              </p>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-2 space-y-1 bg-slate-50/40">
            {characters.length === 0 ? (
              <p className="text-xs text-slate-400 px-2 py-2">Chưa có danh sách nhân vật.</p>
            ) : (
              characters.map((c) => {
                const checked = draft.characterChestPoolNames?.includes(c.name) ?? false;
                return (
                  <label
                    key={c.name}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white cursor-pointer text-xs text-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCharacterPool(c.name)}
                      className="rounded border-slate-300"
                    />
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="ml-auto font-mono text-[10px] text-slate-400">
                      {c.element}
                    </span>
                  </label>
                );
              })
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Đã giới hạn: <strong>{draft.characterChestPoolNames?.length || 0}</strong> nhân vật.
          </p>
        </section>
      </div>

      {/* 80-Level Reward Track Editor */}
      <section className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-base font-bold text-slate-900">
              Chỉnh Sửa 80 Cấp Phần Thưởng (Free & Trả Phí)
            </h4>
            <p className="text-xs text-slate-500">
              Mặc định: Skin Lv.50, Hiệu Ứng Lv.40, Rương VK 4★ Lv.30, Rương Char Lv.60, Rương VK 5★ Lv.70, Rương TN Lv.1 & Lv.80.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetLevels}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Khôi phục mẫu 80 cấp chuẩn
          </button>
        </div>

        {/* Tier Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {TIER_TABS.map((t) => {
            const active = tierIdx === t.index;
            return (
              <button
                key={t.index}
                type="button"
                onClick={() => setTierIdx(t.index)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold font-mono transition-colors ${
                  active
                    ? 'bg-zinc-900 text-[#F5EC2B]'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Editable Rows */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[780px] text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 text-left font-bold w-20">Cấp</th>
                <th className="py-2.5 px-3 text-left font-bold">Phần thưởng Free</th>
                <th className="py-2.5 px-3 text-left font-bold">Phần thưởng Trả Phí</th>
                <th className="py-2.5 px-3 text-center font-bold w-20">Nổi bật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleLevels.map((slot) => (
                <tr key={slot.level} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900 align-top">
                    Lv.{slot.level}
                  </td>
                  {(['free', 'paid'] as const).map((track) => {
                    const item = slot[track];
                    const iconUrl = resolveRewardIconUrl(item, draft, skins);
                    return (
                      <td key={track} className="py-2.5 px-3 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <img
                            src={iconUrl}
                            alt=""
                            className="w-8 h-8 rounded-lg object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                          />
                          <select
                            value={item.kind}
                            onChange={(e) =>
                              updateSlotReward(slot.level, track, {
                                kind: e.target.value as BattlePassRewardKind,
                              })
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 min-w-[148px]"
                          >
                            {REWARD_KINDS.map((k) => (
                              <option key={k} value={k}>
                                {BP_REWARD_META[k].label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={item.amount}
                            onChange={(e) =>
                              updateSlotReward(slot.level, track, {
                                amount: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono text-slate-900"
                            aria-label={`Số lượng ${track} cấp ${slot.level}`}
                          />
                          <input
                            type="text"
                            value={item.label || ''}
                            onChange={(e) =>
                              updateSlotReward(slot.level, track, { label: e.target.value })
                            }
                            placeholder="Nhãn hiển thị"
                            className="flex-1 min-w-[120px] rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-slate-800"
                          />
                          {item.kind === 'skin' && (
                            <select
                              value={item.refId || draft.featuredSkinId}
                              onChange={(e) =>
                                updateSlotReward(slot.level, track, { refId: e.target.value })
                              }
                              className="w-full mt-1 rounded-lg border border-amber-300 bg-amber-50/70 px-2 py-1 text-xs text-slate-900"
                            >
                              {skins.map((s) => (
                                <option key={s.id} value={s.id}>
                                  Skin: {s.character} — {s.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>
                    );
                  })}
                  <td className="py-2.5 px-3 text-center align-top">
                    <input
                      type="checkbox"
                      checked={Boolean(slot.isHighlight)}
                      onChange={() => toggleHighlight(slot.level)}
                      aria-label={`Đánh dấu nổi bật cấp ${slot.level}`}
                      className="mt-2 rounded border-slate-300"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </form>
  );
};
