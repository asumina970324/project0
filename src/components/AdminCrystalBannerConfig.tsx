import React, { useEffect, useMemo, useState } from 'react';
import { Check, Gem, Gift, Save, Search, Sparkles } from 'lucide-react';
import { CRYSTAL_CHEST_CHARACTER_NAMES } from '../data/seedData';
import { CharacterProfile, Skin } from '../types';
import { resolveCrystalChestCharacters } from '../utils/elementKitTheme';
import {
  resolveCharacterElementKey,
  resolveCharacterPrimaryPortrait,
} from '../utils/elementMeta';
import { resolveCrystalFourStarPoolSkins } from '../utils/gachaEngine';
import { isCrystalSkin } from '../utils/skinTier';
import { CrystalArchCard } from './CrystalArchCard';
import { CrystalBadge } from './CrystalBadge';

interface AdminCrystalBannerConfigProps {
  skins: Skin[];
  characters: CharacterProfile[];
  crystalPoolSkinIds?: string[];
  crystalChestCharacters?: string[];
  onUpdateCrystalPool?: (skinIds: string[]) => void;
  onUpdateCrystalChestCharacters?: (names: string[]) => void;
}

export const AdminCrystalBannerConfig: React.FC<AdminCrystalBannerConfigProps> = ({
  skins,
  characters,
  crystalPoolSkinIds = [],
  crystalChestCharacters,
  onUpdateCrystalPool,
  onUpdateCrystalChestCharacters,
}) => {
  const fourStarCandidates = useMemo(
    () => skins.filter((s) => s.tier === 4 && !isCrystalSkin(s)),
    [skins]
  );

  const crystalFeaturedSkins = useMemo(
    () => skins.filter((s) => isCrystalSkin(s)),
    [skins]
  );

  const resolvedPoolSkins = useMemo(
    () => resolveCrystalFourStarPoolSkins(skins, crystalPoolSkinIds),
    [skins, crystalPoolSkinIds]
  );

  const resolvedChestNames = useMemo(
    () =>
      resolveCrystalChestCharacters(
        crystalChestCharacters,
        CRYSTAL_CHEST_CHARACTER_NAMES
      ),
    [crystalChestCharacters]
  );

  const [draftPoolIds, setDraftPoolIds] = useState<string[]>(() =>
    resolvedPoolSkins.map((s) => s.id)
  );
  const [draftChestChars, setDraftChestChars] = useState<string[]>(() => [
    ...resolvedChestNames,
  ]);
  const [poolSearch, setPoolSearch] = useState('');
  const [charSearch, setCharSearch] = useState('');
  const [poolDirty, setPoolDirty] = useState(false);
  const [chestDirty, setChestDirty] = useState(false);
  const [poolSavedMsg, setPoolSavedMsg] = useState('');
  const [chestSavedMsg, setChestSavedMsg] = useState('');

  useEffect(() => {
    if (!poolDirty) {
      setDraftPoolIds(resolvedPoolSkins.map((s) => s.id));
    }
  }, [resolvedPoolSkins, poolDirty]);

  useEffect(() => {
    if (!chestDirty) {
      setDraftChestChars([...resolvedChestNames]);
    }
  }, [resolvedChestNames, chestDirty]);

  const charByLower = useMemo(() => {
    const map = new Map<string, CharacterProfile>();
    for (const c of characters) {
      map.set(c.name.toLowerCase(), c);
    }
    return map;
  }, [characters]);

  const findCharacter = (name: string): CharacterProfile | undefined =>
    charByLower.get(name.trim().toLowerCase());

  const skinById = useMemo(() => {
    const map = new Map<string, Skin>();
    for (const s of skins) {
      map.set(s.id, s);
    }
    return map;
  }, [skins]);

  const filteredFourStarSkins = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    if (!q) return fourStarCandidates;
    return fourStarCandidates.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.character.toLowerCase().includes(q) ||
        (s.theme || '').toLowerCase().includes(q)
    );
  }, [fourStarCandidates, poolSearch]);

  const allCharOptions = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();
    const add = (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(clean);
    };
    for (const c of characters) add(c.name);
    for (const def of CRYSTAL_CHEST_CHARACTER_NAMES) add(def);
    for (const picked of draftChestChars) add(picked);
    const q = charSearch.trim().toLowerCase();
    return q ? list.filter((n) => n.toLowerCase().includes(q)) : list;
  }, [characters, draftChestChars, charSearch]);

  const togglePoolSkin = (skinId: string) => {
    setPoolSavedMsg('');
    setPoolDirty(true);
    setDraftPoolIds((prev) => {
      if (prev.includes(skinId)) {
        return prev.filter((id) => id !== skinId);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, skinId];
    });
  };

  const toggleChestChar = (name: string) => {
    setChestSavedMsg('');
    setChestDirty(true);
    setDraftChestChars((prev) => {
      const lower = name.toLowerCase();
      if (prev.some((n) => n.toLowerCase() === lower)) {
        return prev.filter((n) => n.toLowerCase() !== lower);
      }
      if (prev.length >= 4) {
        return prev;
      }
      return [...prev, name];
    });
  };

  const handleSavePool = () => {
    if (!onUpdateCrystalPool || draftPoolIds.length !== 4) return;
    onUpdateCrystalPool(draftPoolIds.slice(0, 4));
    setPoolDirty(false);
    setPoolSavedMsg('Đã lưu 4 Skin 4★ cho Banner Crystal.');
  };

  const handleSaveChest = () => {
    if (!onUpdateCrystalChestCharacters || draftChestChars.length !== 4) return;
    onUpdateCrystalChestCharacters(draftChestChars.slice(0, 4));
    setChestDirty(false);
    setChestSavedMsg('Đã lưu 4 Nhân Vật Rương Tự Chọn.');
  };

  const targetPoolCount = Math.min(4, fourStarCandidates.length);

  return (
    <section
      data-testid="admin-crystal-banner-config"
      className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-[#FFFBF0] via-white to-[#F7F3FF] p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-200/70 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Gem className="w-5 h-5 text-violet-600" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              Cấu Hình Banner Crystal (Vĩnh Viễn)
            </h3>
            <CrystalBadge size="xs" surface="light" />
          </div>
          <p className="text-xs text-slate-600 max-w-2xl">
            Quản trị riêng 4 Skin 4★ trong Pool và 4 Nhân Vật Rương Tự Chọn. Người chơi không tự đổi được danh sách này trên trang Banner Crystal.
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200/80 bg-white/90 px-3 py-2 text-right shrink-0">
          <p className="text-[11px] font-semibold text-indigo-900 flex items-center justify-end gap-1">
            <Sparkles className="w-3.5 h-3.5 text-violet-500" />
            Skin Tag Crystal xoay ngẫu nhiên
          </p>
          <p className="text-xs font-mono font-bold text-slate-900 mt-0.5">
            {crystalFeaturedSkins.length} skin (~90 giây/lần)
          </p>
        </div>
      </div>

      {/* 1. 4 Skin 4★ Pool Config */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900">
              1. Pool 4 Skin 4★ ({draftPoolIds.length}/4 đã chọn)
            </h4>
            <p className="text-[11px] text-slate-500">
              Chỉ hiển thị skin bậc 4★ thông thường (tự động loại trừ skin Tag Crystal).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!poolDirty && poolSavedMsg && (
              <span className="text-xs font-semibold text-emerald-700">
                {poolSavedMsg}
              </span>
            )}
            <button
              type="button"
              data-testid="admin-crystal-pool-save-btn"
              disabled={!onUpdateCrystalPool || draftPoolIds.length !== targetPoolCount}
              onClick={handleSavePool}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Lưu 4 Skin 4★
            </button>
          </div>
        </div>

        {/* Ornate Arch Preview of the 4 Selected Skins */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 rounded-2xl border border-amber-200/70 bg-[#FAF5E8]/80 p-3.5">
          {[0, 1, 2, 3].map((slotIdx) => {
            const skinId = draftPoolIds[slotIdx];
            const skin = skinId ? skinById.get(skinId) : undefined;
            if (!skin) {
              return (
                <div
                  key={`empty-skin-${slotIdx}`}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300/80 bg-white/60 py-8 px-2 text-center"
                >
                  <span className="text-[11px] font-semibold text-amber-800/70">
                    Ô {slotIdx + 1} trống
                  </span>
                </div>
              );
            }
            const charObj = findCharacter(skin.character);
            return (
              <CrystalArchCard
                key={skin.id}
                compact
                stars={4}
                imageMode="portrait"
                imageUrl={skin.imageUrl}
                title={skin.name}
                subtitle={skin.character}
                elementKey={charObj ? resolveCharacterElementKey(charObj) : undefined}
                selected
                onClick={() => togglePoolSkin(skin.id)}
                ariaLabel={`Bỏ chọn ${skin.name} khỏi Pool 4★`}
              />
            );
          })}
        </div>

        {/* Search & Skin Selector */}
        <div className="space-y-2.5">
          <div className="relative max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={poolSearch}
              onChange={(e) => setPoolSearch(e.target.value)}
              placeholder="Tìm skin 4★ hoặc nhân vật..."
              aria-label="Tìm skin 4 sao cho Banner Crystal"
              className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
            {filteredFourStarSkins.map((sk) => {
              const selected = draftPoolIds.includes(sk.id);
              const disabled = !selected && draftPoolIds.length >= 4;
              return (
                <button
                  key={sk.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => togglePoolSkin(sk.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-50'
                      : disabled
                        ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-amber-400 border-amber-500 text-slate-950'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <img
                    src={sk.imageUrl}
                    alt={sk.name}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-lg border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {sk.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {sk.character} · 4★
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-amber-200/70" />

      {/* 2. 4 Character Selector Chest Config */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-amber-600" />
              2. Rương 4 Nhân Vật Tự Chọn ({draftChestChars.length}/4 đã chọn)
            </h4>
            <p className="text-[11px] text-slate-500">
              Chọn đúng 4 nhân vật xuất hiện trong Rương Nhân Vật của Banner Crystal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!chestDirty && chestSavedMsg && (
              <span className="text-xs font-semibold text-emerald-700">
                {chestSavedMsg}
              </span>
            )}
            <button
              type="button"
              data-testid="admin-crystal-chest-save-btn"
              disabled={!onUpdateCrystalChestCharacters || draftChestChars.length !== 4}
              onClick={handleSaveChest}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Lưu 4 Nhân Vật Rương
            </button>
          </div>
        </div>

        {/* Ornate Arch Preview of the 4 Chest Characters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 rounded-2xl border border-amber-200/70 bg-[#FAF5E8]/80 p-3.5">
          {[0, 1, 2, 3].map((slotIdx) => {
            const name = draftChestChars[slotIdx];
            if (!name) {
              return (
                <div
                  key={`empty-char-${slotIdx}`}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300/80 bg-white/60 py-8 px-2 text-center"
                >
                  <span className="text-[11px] font-semibold text-amber-800/70">
                    Ô {slotIdx + 1} trống
                  </span>
                </div>
              );
            }
            const charObj = findCharacter(name);
            return (
              <CrystalArchCard
                key={name}
                compact
                stars={5}
                imageMode="portrait"
                imageUrl={charObj ? resolveCharacterPrimaryPortrait(charObj) : undefined}
                title={name}
                fallbackText={name}
                elementKey={charObj ? resolveCharacterElementKey(charObj) : undefined}
                selected
                onClick={() => toggleChestChar(name)}
                ariaLabel={`Bỏ chọn nhân vật ${name} khỏi Rương`}
              />
            );
          })}
        </div>

        {/* Search & Character Picker */}
        <div className="space-y-2.5">
          <div className="relative max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={charSearch}
              onChange={(e) => setCharSearch(e.target.value)}
              placeholder="Tìm nhân vật..."
              aria-label="Tìm nhân vật cho Rương Crystal"
              className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
            {allCharOptions.map((name) => {
              const selected = draftChestChars.some(
                (n) => n.toLowerCase() === name.toLowerCase()
              );
              const disabled = !selected && draftChestChars.length >= 4;
              const charObj = findCharacter(name);
              const portrait = charObj ? resolveCharacterPrimaryPortrait(charObj) : undefined;
              return (
                <button
                  key={name}
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleChestChar(name)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-50 text-slate-900'
                      : disabled
                        ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300'
                  }`}
                >
                  {portrait && (
                    <img
                      src={portrait}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full object-cover object-top"
                    />
                  )}
                  <span>{name}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-amber-600 stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
