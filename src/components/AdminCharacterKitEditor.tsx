import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  CharacterEidolonEntry,
  CharacterKit,
  CharacterSkillEntry,
  CharacterStatEntry,
  CharacterTalentEntry,
  WeaponProfile,
} from '../types';
import {
  buildGrisDefaultKit,
  KIT_SKILL_SLOT_PRESETS,
  KIT_STAT_PRESETS,
  MAX_KIT_BONUS_STATS,
  MAX_KIT_EIDOLONS,
  MAX_KIT_SKILLS,
  MAX_KIT_STATS,
  MAX_KIT_TALENTS,
  MAX_RECOMMENDED_WEAPONS,
} from '../utils/characterKit';

interface AdminCharacterKitEditorProps {
  characterName: string;
  kit?: CharacterKit;
  recommendedWeaponIds?: string[];
  weapons: WeaponProfile[];
  onChangeKit: (next: CharacterKit | undefined) => void;
  onChangeRecommendedWeaponIds: (next: string[]) => void;
}

type EditorSubTab = 'stats' | 'skills' | 'talents' | 'eidolons' | 'weapons';

export const AdminCharacterKitEditor: React.FC<AdminCharacterKitEditorProps> = ({
  characterName,
  kit,
  recommendedWeaponIds = [],
  weapons,
  onChangeKit,
  onChangeRecommendedWeaponIds,
}) => {
  const [subTab, setSubTab] = useState<EditorSubTab>('skills');
  const [weaponPickerId, setWeaponPickerId] = useState('');

  const stats = kit?.stats || [];
  const bonusStats = kit?.bonusStats || [];
  const skills = kit?.skills || [];
  const talents = kit?.talents || [];
  const eidolons = kit?.eidolons || [];

  const updateKit = (patch: Partial<CharacterKit>) => {
    const next: CharacterKit = {
      stats,
      bonusStats,
      skills,
      talents,
      eidolons,
      ...patch,
    };
    const hasAny =
      (next.stats?.length || 0) > 0 ||
      (next.bonusStats?.length || 0) > 0 ||
      (next.skills?.length || 0) > 0 ||
      (next.talents?.length || 0) > 0 ||
      (next.eidolons?.length || 0) > 0;
    onChangeKit(hasAny ? next : undefined);
  };

  const addStat = (isBonus: boolean) => {
    if (isBonus) {
      if (bonusStats.length >= MAX_KIT_BONUS_STATS) return;
      updateKit({ bonusStats: [...bonusStats, { label: '', value: '' }] });
    } else {
      if (stats.length >= MAX_KIT_STATS) return;
      const nextLabel = KIT_STAT_PRESETS[stats.length] || '';
      updateKit({ stats: [...stats, { label: nextLabel, value: '' }] });
    }
  };

  const updateStat = (
    isBonus: boolean,
    idx: number,
    patch: Partial<CharacterStatEntry>
  ) => {
    if (isBonus) {
      updateKit({
        bonusStats: bonusStats.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
      });
    } else {
      updateKit({
        stats: stats.map((row, i) => (i === idx ? { ...row, ...patch } : row)),
      });
    }
  };

  const removeStat = (isBonus: boolean, idx: number) => {
    if (isBonus) {
      updateKit({ bonusStats: bonusStats.filter((_, i) => i !== idx) });
    } else {
      updateKit({ stats: stats.filter((_, i) => i !== idx) });
    }
  };

  const addSkill = () => {
    if (skills.length >= MAX_KIT_SKILLS) return;
    const presetSlot = KIT_SKILL_SLOT_PRESETS[skills.length] || `Kỹ Năng ${skills.length + 1}`;
    const entry: CharacterSkillEntry = {
      id: `skill-${Date.now().toString(36)}`,
      slot: presetSlot,
      name: '',
      description: '',
    };
    updateKit({ skills: [...skills, entry] });
  };

  const updateSkill = (idx: number, patch: Partial<CharacterSkillEntry>) => {
    updateKit({
      skills: skills.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    });
  };

  const removeSkill = (idx: number) => {
    updateKit({ skills: skills.filter((_, i) => i !== idx) });
  };

  const addTalent = () => {
    if (talents.length >= MAX_KIT_TALENTS) return;
    const entry: CharacterTalentEntry = {
      id: `talent-${Date.now().toString(36)}`,
      slot: `Thiên Phú ${talents.length + 1}`,
      name: '',
      description: '',
    };
    updateKit({ talents: [...talents, entry] });
  };

  const updateTalent = (idx: number, patch: Partial<CharacterTalentEntry>) => {
    updateKit({
      talents: talents.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    });
  };

  const removeTalent = (idx: number) => {
    updateKit({ talents: talents.filter((_, i) => i !== idx) });
  };

  const addEidolon = () => {
    if (eidolons.length >= MAX_KIT_EIDOLONS) return;
    const used = new Set(eidolons.map((e) => e.level));
    const nextLevel = [1, 2, 3, 4, 5, 6].find((lv) => !used.has(lv)) || 1;
    const entry: CharacterEidolonEntry = {
      level: nextLevel,
      name: '',
      description: '',
    };
    updateKit({ eidolons: [...eidolons, entry].sort((a, b) => a.level - b.level) });
  };

  const updateEidolon = (idx: number, patch: Partial<CharacterEidolonEntry>) => {
    updateKit({
      eidolons: eidolons
        .map((e, i) => (i === idx ? { ...e, ...patch } : e))
        .sort((a, b) => a.level - b.level),
    });
  };

  const removeEidolon = (idx: number) => {
    updateKit({ eidolons: eidolons.filter((_, i) => i !== idx) });
  };

  const addRecommendedWeapon = (weaponId: string) => {
    if (!weaponId || recommendedWeaponIds.includes(weaponId)) return;
    if (recommendedWeaponIds.length >= MAX_RECOMMENDED_WEAPONS) return;
    onChangeRecommendedWeaponIds([...recommendedWeaponIds, weaponId]);
    setWeaponPickerId('');
  };

  const moveRecommendedWeapon = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= recommendedWeaponIds.length) return;
    const next = [...recommendedWeaponIds];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeRecommendedWeaponIds(next);
  };

  const removeRecommendedWeapon = (weaponId: string) => {
    onChangeRecommendedWeaponIds(recommendedWeaponIds.filter((id) => id !== weaponId));
  };

  const isGris = characterName.trim().toLowerCase() === 'gris';

  return (
    <div
      data-testid="admin-char-kit-editor"
      className="rounded-xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-violet-600" />
          Kit Kỹ Năng &amp; Odoramenta Đề Xuất ({characterName || 'Nhân vật'})
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {isGris && (
            <button
              type="button"
              data-testid="admin-fill-gris-kit-btn"
              onClick={() => onChangeKit(buildGrisDefaultKit())}
              className="rounded-md border border-violet-300 bg-violet-100 hover:bg-violet-200 px-2.5 py-1 text-[11px] font-semibold text-violet-900"
            >
              Nạp mẫu Kit Gris 1.0
            </button>
          )}
          <span className="text-[11px] text-slate-500">
            Bấm &ldquo;Lưu Hồ Sơ Nhân Vật&rdquo; bên dưới để áp dụng
          </span>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1 bg-white border border-slate-200 rounded-lg p-1">
        {(
          [
            { id: 'skills', label: `Kỹ Năng (${skills.length})` },
            { id: 'talents', label: `Thiên Phú (${talents.length})` },
            { id: 'eidolons', label: `Tinh Hồn (${eidolons.length})` },
            { id: 'stats', label: `Thông Số (${stats.length}+${bonusStats.length})` },
            { id: 'weapons', label: `Odoramenta Đề Xuất (${recommendedWeaponIds.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`admin-kit-subtab-${tab.id}`}
            onClick={() => setSubTab(tab.id)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stats & Bonus Stats */}
      {subTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800">
                Thông Số Cơ Bản ({stats.length}/{MAX_KIT_STATS})
              </span>
              <button
                type="button"
                onClick={() => addStat(false)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:text-violet-900"
              >
                <Plus className="w-3 h-3" /> Thêm chỉ số
              </button>
            </div>
            {stats.map((row, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => updateStat(false, idx, { label: e.target.value })}
                  placeholder="Tên (HP, Tấn Công...)"
                  className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateStat(false, idx, { value: e.target.value })}
                  placeholder="3.900"
                  className="w-24 rounded-md border border-slate-200 px-2 py-1 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeStat(false, idx)}
                  aria-label="Xóa thông số"
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {stats.length === 0 && (
              <p className="text-[11px] text-slate-400">Chưa có thông số cơ bản.</p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-800">
                Chỉ Số Cộng Thêm ({bonusStats.length}/{MAX_KIT_BONUS_STATS})
              </span>
              <button
                type="button"
                onClick={() => addStat(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 hover:text-violet-900"
              >
                <Plus className="w-3 h-3" /> Thêm cộng thêm
              </button>
            </div>
            {bonusStats.map((row, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.label}
                  onChange={(e) => updateStat(true, idx, { label: e.target.value })}
                  placeholder="Break / Tấn Công..."
                  className="flex-1 rounded-md border border-slate-200 px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateStat(true, idx, { value: e.target.value })}
                  placeholder="+26%"
                  className="w-24 rounded-md border border-slate-200 px-2 py-1 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => removeStat(true, idx)}
                  aria-label="Xóa chỉ số cộng thêm"
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {bonusStats.length === 0 && (
              <p className="text-[11px] text-slate-400">Chưa có chỉ số cộng thêm.</p>
            )}
          </div>
        </div>
      )}

      {/* Skills */}
      {subTab === 'skills' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700">
              Bộ Kỹ Năng ({skills.length}/{MAX_KIT_SKILLS})
            </span>
            <button
              type="button"
              data-testid="admin-kit-add-skill-btn"
              onClick={addSkill}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Plus className="w-3 h-3" /> Thêm kỹ năng
            </button>
          </div>
          {skills.map((skill, idx) => (
            <div
              key={skill.id || idx}
              className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={skill.slot}
                  onChange={(e) => updateSkill(idx, { slot: e.target.value })}
                  placeholder="Loại (Kỹ Năng 1...)"
                  className="sm:col-span-3 rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={skill.name}
                  onChange={(e) => updateSkill(idx, { name: e.target.value })}
                  placeholder="Tên kỹ năng..."
                  className="sm:col-span-4 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={(skill.tags || []).join(', ')}
                  onChange={(e) =>
                    updateSkill(idx, {
                      tags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .slice(0, 6),
                    })
                  }
                  placeholder="Nhãn (phẩy): Đánh Đơn, Khống Chế"
                  className="sm:col-span-4 rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeSkill(idx)}
                  aria-label="Xóa kỹ năng"
                  className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={4}
                value={skill.description}
                onChange={(e) => updateSkill(idx, { description: e.target.value })}
                placeholder="Mô tả chi tiết hiệu ứng kỹ năng..."
                className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs leading-relaxed resize-y"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={skill.elementGain || ''}
                  onChange={(e) => updateSkill(idx, { elementGain: e.target.value || undefined })}
                  placeholder="Element (VD: 15% Băng)"
                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={skill.energyCost || ''}
                  onChange={(e) => updateSkill(idx, { energyCost: e.target.value || undefined })}
                  placeholder="Năng lượng (VD: 240)"
                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs tabular-nums"
                />
                <input
                  type="text"
                  value={skill.cooldown || ''}
                  onChange={(e) => updateSkill(idx, { cooldown: e.target.value || undefined })}
                  placeholder="Hồi chiêu (VD: 12 giây)"
                  className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>
            </div>
          ))}
          {skills.length === 0 && (
            <p className="text-[11px] text-slate-500 py-2">
              Chưa có kỹ năng nào. Bấm &ldquo;Thêm kỹ năng&rdquo; để bắt đầu.
            </p>
          )}
        </div>
      )}

      {/* Talents */}
      {subTab === 'talents' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700">
              Thiên Phú ({talents.length}/{MAX_KIT_TALENTS})
            </span>
            <button
              type="button"
              onClick={addTalent}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              <Plus className="w-3 h-3" /> Thêm thiên phú
            </button>
          </div>
          {talents.map((t, idx) => (
            <div
              key={t.id || idx}
              className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={t.slot}
                  onChange={(e) => updateTalent(idx, { slot: e.target.value })}
                  placeholder="Thiên Phú 1"
                  className="sm:col-span-3 rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={t.name}
                  onChange={(e) => updateTalent(idx, { name: e.target.value })}
                  placeholder="Tên thiên phú..."
                  className="sm:col-span-4 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={(t.tags || []).join(', ')}
                  onChange={(e) =>
                    updateTalent(idx, {
                      tags: e.target.value
                        .split(',')
                        .map((x) => x.trim())
                        .filter(Boolean)
                        .slice(0, 6),
                    })
                  }
                  placeholder="Nhãn: Cường Hóa, Giảm Phòng Thủ"
                  className="sm:col-span-4 rounded-md border border-slate-200 px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeTalent(idx)}
                  aria-label="Xóa thiên phú"
                  className="sm:col-span-1 justify-self-end p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={3}
                value={t.description}
                onChange={(e) => updateTalent(idx, { description: e.target.value })}
                placeholder="Mô tả thiên phú..."
                className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs leading-relaxed resize-y"
              />
            </div>
          ))}
        </div>
      )}

      {/* Eidolons */}
      {subTab === 'eidolons' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-700">
              Tinh Hồn E1–E6 ({eidolons.length}/{MAX_KIT_EIDOLONS})
            </span>
            {eidolons.length < MAX_KIT_EIDOLONS && (
              <button
                type="button"
                onClick={addEidolon}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 hover:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                <Plus className="w-3 h-3" /> Thêm tinh hồn
              </button>
            )}
          </div>
          {eidolons.map((eid, idx) => (
            <div
              key={`${eid.level}-${idx}`}
              className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <select
                  aria-label={`Bậc tinh hồn ${idx + 1}`}
                  value={eid.level}
                  onChange={(e) =>
                    updateEidolon(idx, { level: Number(e.target.value) })
                  }
                  className="rounded-md border border-slate-200 px-2 py-1 text-xs font-mono font-bold"
                >
                  {[1, 2, 3, 4, 5, 6].map((lv) => (
                    <option key={lv} value={lv}>
                      E{lv}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={eid.name}
                  onChange={(e) => updateEidolon(idx, { name: e.target.value })}
                  placeholder="Tên tinh hồn..."
                  className="flex-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => removeEidolon(idx)}
                  aria-label="Xóa tinh hồn"
                  className="p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={3}
                value={eid.description}
                onChange={(e) => updateEidolon(idx, { description: e.target.value })}
                placeholder="Mô tả hiệu ứng tinh hồn..."
                className="w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs leading-relaxed resize-y"
              />
            </div>
          ))}
        </div>
      )}

      {/* Ranked Recommended Odoramenta Picker */}
      {subTab === 'weapons' && (
        <div
          data-testid="admin-recommended-weapons-editor"
          className="rounded-lg border border-slate-200 bg-white p-3 space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn Odoramenta đề xuất"
              value={weaponPickerId}
              onChange={(e) => setWeaponPickerId(e.target.value)}
              className="flex-1 min-w-[200px] rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
            >
              <option value="">-- Chọn Odoramenta để xếp hạng --</option>
              {weapons
                .filter((w) => !recommendedWeaponIds.includes(w.id))
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.rarity}★{w.signatureCharacter ? ` · Trấn ${w.signatureCharacter}` : ''})
                  </option>
                ))}
            </select>
            <button
              type="button"
              data-testid="admin-add-rec-weapon-btn"
              disabled={!weaponPickerId || recommendedWeaponIds.length >= MAX_RECOMMENDED_WEAPONS}
              onClick={() => addRecommendedWeapon(weaponPickerId)}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm
            </button>
          </div>

          {recommendedWeaponIds.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              Chưa xếp hạng riêng — hệ thống sẽ tự lấy Odoramenta Trấn phái / gợi ý trong đội hình nếu có.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recommendedWeaponIds.map((wid, idx) => {
                const wp = weapons.find((w) => w.id === wid);
                return (
                  <div
                    key={wid}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-violet-700 tabular-nums shrink-0">
                        {idx + 1}.
                      </span>
                      <Swords className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {wp ? `${wp.name} (${wp.rarity}★)` : wid}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveRecommendedWeapon(idx, -1)}
                        aria-label="Đưa lên"
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === recommendedWeaponIds.length - 1}
                        onClick={() => moveRecommendedWeapon(idx, 1)}
                        aria-label="Đưa xuống"
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRecommendedWeapon(wid)}
                        aria-label="Xóa khỏi đề xuất"
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
