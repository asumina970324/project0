import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import {
  CRYSTAL_CHEST_CHARACTER_NAMES,
  CRYSTAL_GEM_ICON,
} from '../data/seedData';
import { CharacterProfile } from '../types';
import { resolveCrystalChestCharacters } from '../utils/elementKitTheme';
import {
  resolveCharacterElementKey,
  resolveCharacterPrimaryPortrait,
} from '../utils/elementMeta';
import { CrystalArchCard } from './CrystalArchCard';
import { CutoutImage } from './CutoutImage';

interface CrystalChestModalProps {
  open: boolean;
  chestCount: number;
  chestPicks: Record<string, number>;
  chestCharacterNames?: string[];
  characters: CharacterProfile[];
  onPickCharacter: (characterName: string) => void;
  onClose: () => void;
}

export const CrystalChestModal: React.FC<CrystalChestModalProps> = ({
  open,
  chestCount,
  chestPicks,
  chestCharacterNames,
  characters,
  onPickCharacter,
  onClose,
}) => {
  const allowedNames = resolveCrystalChestCharacters(
    chestCharacterNames,
    CRYSTAL_CHEST_CHARACTER_NAMES
  );
  const [selectedName, setSelectedName] = useState<string>(allowedNames[0] || 'Gris');

  useEffect(() => {
    if (open) {
      setSelectedName(allowedNames[0] || 'Gris');
    }
  }, [open, allowedNames.join('|')]);

  if (!open) return null;

  const rosterOptions = allowedNames.map((name) => {
    const profile = characters.find(
      (c) => c.name.trim().toLowerCase() === name.toLowerCase()
    );
    const portrait = profile ? resolveCharacterPrimaryPortrait(profile) : '';
    const elKey = profile ? resolveCharacterElementKey(profile) : 'quantum';
    const pickedCount = Math.max(0, chestPicks[name] ?? 0);
    return {
      name,
      profile,
      portrait,
      elKey,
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
      <div className="relative w-full max-w-3xl rounded-2xl border border-amber-200/60 bg-gradient-to-b from-[#FAF6EC] via-[#F7F2E6] to-[#EFE8D5] text-slate-900 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-amber-200/70 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#FFFDF7] via-[#FBF4E3] to-[#F3EAD3]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100/80 border border-amber-300/70 flex items-center justify-center shrink-0">
              <CutoutImage
                src={CRYSTAL_GEM_ICON}
                alt="Rương Đá Quý"
                autoCrop
                className="w-7 h-7 object-contain"
              />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                Rương Nhân Vật Tự Chọn
              </h3>
              <p className="text-xs text-slate-600">
                Chọn 1 trong {allowedNames.length} nhân vật: {allowedNames.join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              data-testid="crystal-chest-remaining"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-200/60 border border-amber-400/60 px-3 py-1.5 text-xs font-mono font-bold text-amber-950 tabular-nums"
            >
              <Gift className="w-3.5 h-3.5 text-amber-700" />
              Đang có: {chestCount} rương
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng rương nhân vật tự chọn"
              className="w-8 h-8 rounded-lg bg-white/80 hover:bg-white border border-amber-200 text-slate-700 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 px-1">
            {rosterOptions.map((opt) => {
              const active = selectedName === opt.name;
              return (
                <CrystalArchCard
                  key={opt.name}
                  title={opt.name}
                  subtitle={opt.profile?.title || 'Nhân vật tự chọn'}
                  imageUrl={opt.portrait}
                  elementKey={opt.elKey}
                  stars={opt.profile?.rarity === 4 ? 4 : 5}
                  imageMode="portrait"
                  selected={active}
                  countBadge={opt.pickedCount}
                  onClick={() => setSelectedName(opt.name)}
                  testId={`chest-option-${opt.name}`}
                  ariaLabel={`Chọn nhân vật ${opt.name}`}
                />
              );
            })}
          </div>

          <div className="pt-3 border-t border-amber-200/70 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-700 font-medium">
              {chestCount > 0
                ? `Đang chọn: ${selectedName} — Bấm mở rương để nhận nhân vật.`
                : 'Chưa có rương trống — quay Gacha Crystal để nhận thêm Rương Nhân Vật Tự Chọn.'}
            </p>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-amber-300/70 bg-white hover:bg-amber-50 px-4 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap"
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
                    ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 hover:from-amber-200 hover:to-yellow-100 border border-amber-400 text-slate-950 shadow-md'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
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
