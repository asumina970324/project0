import React, { useEffect, useState } from 'react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import {
  CRYSTAL_CHEST_CHARACTER_NAMES,
  CRYSTAL_GEM_ICON,
} from '../data/seedData';
import { CharacterProfile } from '../types';
import {
  ELEMENT_META,
  resolveCharacterElementKey,
  resolveCharacterPrimaryPortrait,
} from '../utils/elementMeta';
import { CutoutImage } from './CutoutImage';

interface CrystalChestModalProps {
  open: boolean;
  chestCount: number;
  chestPicks: Record<string, number>;
  characters: CharacterProfile[];
  onPickCharacter: (characterName: string) => void;
  onClose: () => void;
}

export const CrystalChestModal: React.FC<CrystalChestModalProps> = ({
  open,
  chestCount,
  chestPicks,
  characters,
  onPickCharacter,
  onClose,
}) => {
  const [selectedName, setSelectedName] = useState<string>(
    CRYSTAL_CHEST_CHARACTER_NAMES[0]
  );

  useEffect(() => {
    if (open) {
      setSelectedName(CRYSTAL_CHEST_CHARACTER_NAMES[0]);
    }
  }, [open]);

  if (!open) return null;

  const rosterOptions = CRYSTAL_CHEST_CHARACTER_NAMES.map((name) => {
    const profile = characters.find(
      (c) => c.name.trim().toLowerCase() === name.toLowerCase()
    );
    const portrait = profile ? resolveCharacterPrimaryPortrait(profile) : '';
    const elKey = profile ? resolveCharacterElementKey(profile) : 'quantum';
    const elMeta = ELEMENT_META[elKey];
    const pickedCount = Math.max(0, chestPicks[name] ?? 0);
    return {
      name,
      profile,
      portrait,
      elMeta,
      pickedCount,
    };
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Rương Nhân Vật Tự Chọn"
      data-testid="crystal-chest-modal"
    >
      <div className="relative w-full max-w-3xl rounded-2xl border border-indigo-300/60 bg-gradient-to-b from-[#17142E] via-[#1C1A3A] to-[#0F172A] text-white shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-indigo-950/90 via-purple-950/80 to-slate-950/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-300/40 flex items-center justify-center shrink-0">
              <CutoutImage
                src={CRYSTAL_GEM_ICON}
                alt="Rương Đá Quý"
                autoCrop
                className="w-7 h-7 object-contain"
              />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Rương Nhân Vật Tự Chọn
              </h3>
              <p className="text-xs text-slate-300">
                Chọn 1 trong 4 nhân vật: Gris · Xaloben · Bertha · Sayuri
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              data-testid="crystal-chest-remaining"
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/25 border border-purple-300/50 px-3 py-1.5 text-xs font-mono font-bold text-purple-100 tabular-nums"
            >
              <Gift className="w-3.5 h-3.5 text-amber-300" />
              Đang có: {chestCount} rương
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng rương nhân vật tự chọn"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {rosterOptions.map((opt) => {
              const active = selectedName === opt.name;
              return (
                <button
                  key={opt.name}
                  type="button"
                  data-testid={`chest-option-${opt.name}`}
                  onClick={() => setSelectedName(opt.name)}
                  className={`group relative rounded-2xl border p-3 text-left transition-all flex flex-col justify-between gap-2.5 ${
                    active
                      ? 'border-amber-300 bg-gradient-to-b from-purple-500/30 to-indigo-950/90 ring-2 ring-amber-300/75 shadow-lg'
                      : 'border-white/15 bg-white/5 hover:bg-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-slate-900 border border-white/15 flex items-center justify-center">
                    {opt.portrait ? (
                      <img
                        src={opt.portrait}
                        alt={opt.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display text-3xl font-bold text-purple-200">
                        {opt.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    {opt.elMeta && (
                      <span className="absolute top-1.5 left-1.5 w-6 h-6 rounded-md bg-slate-950/75 border border-white/20 flex items-center justify-center">
                        <img
                          src={opt.elMeta.iconUrl}
                          alt={opt.elMeta.label}
                          className="w-4 h-4 object-contain"
                        />
                      </span>
                    )}
                    {active && (
                      <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-bold text-white truncate">
                        {opt.name}
                      </p>
                      <span className="text-[11px] font-mono font-bold text-amber-300 shrink-0">
                        {opt.profile?.rarity ?? 5}★
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 truncate mt-0.5">
                      {opt.profile?.title || 'Nhân vật tự chọn'}
                    </p>
                    <p className="text-[11px] font-mono text-purple-200 mt-1 tabular-nums">
                      Đã nhận: {opt.pickedCount} lần
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-300">
              {chestCount > 0
                ? `Đang chọn: ${selectedName} — Bấm mở rương để nhận nhân vật vào bộ sưu tập.`
                : 'Chưa có rương trống — quay Gacha Crystal để nhận thêm Rương Nhân Vật Tự Chọn.'}
            </p>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={chestCount < 1}
                data-testid="confirm-open-crystal-chest-btn"
                onClick={() => onPickCharacter(selectedName)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                  chestCount >= 1
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-yellow-200 text-slate-950 shadow-lg'
                    : 'bg-white/10 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {chestCount >= 1
                  ? `Mở Rương · Chọn ${selectedName}`
                  : 'Hết Rương'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
