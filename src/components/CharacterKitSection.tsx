import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Edit3,
  Flame,
  Plus,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import {
  CharacterProfile,
  CharacterTeamComp,
  WeaponProfile,
} from '../types';
import {
  hasAnyKitContent,
  resolveRecommendedWeaponsOrdered,
} from '../utils/characterKit';
import { getElementKitTheme } from '../utils/elementKitTheme';
import {
  resolveCharacterDisplay,
  resolveCharacterPrimaryPortrait,
} from '../utils/elementMeta';
import {
  getWeaponCombatRoleMeta,
  resolveTeamSlotsForDisplay,
} from '../utils/weaponMeta';
import { WeaponEmblemArtwork } from './WeaponEmblemArtwork';

interface CharacterKitSectionProps {
  character: CharacterProfile;
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  teams: CharacterTeamComp[];
  onSelectCharacter: (name: string) => void;
  onOpenWeaponInArmory?: (weaponId: string) => void;
  onOpenArmoryTab?: () => void;
  onEditInAdmin: (charName: string) => void;
}

type KitTabId = 'skills' | 'talents' | 'eidolons';

export const CharacterKitSection: React.FC<CharacterKitSectionProps> = ({
  character,
  characters,
  weapons,
  teams,
  onSelectCharacter,
  onOpenWeaponInArmory,
  onOpenArmoryTab,
  onEditInAdmin,
}) => {
  const kit = character.kit;
  const hasKit = hasAnyKitContent(kit);
  const skills = kit?.skills || [];
  const talents = kit?.talents || [];
  const eidolons = kit?.eidolons || [];
  const stats = kit?.stats || [];
  const bonusStats = kit?.bonusStats || [];

  const availableTabs = useMemo<Array<{ id: KitTabId; label: string; count: number }>>(() => {
    const list: Array<{ id: KitTabId; label: string; count: number }> = [];
    if (skills.length > 0) list.push({ id: 'skills', label: 'Bộ Kỹ Năng', count: skills.length });
    if (talents.length > 0) list.push({ id: 'talents', label: 'Thiên Phú', count: talents.length });
    if (eidolons.length > 0) list.push({ id: 'eidolons', label: 'Tinh Hồn', count: eidolons.length });
    return list;
  }, [skills.length, talents.length, eidolons.length]);

  const [activeKitTab, setActiveKitTab] = useState<KitTabId>('skills');

  const resolvedTab: KitTabId = useMemo(() => {
    if (availableTabs.some((t) => t.id === activeKitTab)) return activeKitTab;
    return availableTabs[0]?.id || 'skills';
  }, [availableTabs, activeKitTab]);

  const display = resolveCharacterDisplay(character);
  const kitTheme = getElementKitTheme(display.elementKey);

  const orderedWeapons = useMemo(
    () => resolveRecommendedWeaponsOrdered(character, weapons, teams).items,
    [character, weapons, teams]
  );

  const getStatAccentClass = (label: string) => {
    const l = label.toLowerCase();
    if (/bạo kích|crit/.test(l)) return kitTheme.accentTextClass;
    if (/tấn công|atk/.test(l)) return 'text-amber-700';
    if (/break/.test(l)) return 'text-cyan-700';
    return 'text-slate-900';
  };

  return (
    <div className="space-y-5">
      {/* Compact Nanoka-inspired Kit Panel — Bright Gallery White Theme */}
      <section
        data-testid="char-kit-section"
        data-element-theme={kitTheme.key}
        aria-label="Bộ Kỹ Năng và Thông Số Nhân Vật"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xs overflow-hidden"
      >
        {/* Top bar */}
        <div
          className={`px-5 sm:px-6 py-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r ${kitTheme.headerGradient}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${kitTheme.iconBoxClass}`}
            >
              <Sparkles className={`w-4 h-4 ${kitTheme.iconColorClass}`} />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-slate-900">
                Kit &amp; Thông Số · {character.name}
              </h4>
              <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
                <span className="text-amber-600 font-bold tabular-nums">{character.rarity}★</span>
                <span>·</span>
                <span className={`font-semibold ${kitTheme.accentTextClass}`}>
                  {display.elementMeta.label}
                </span>
                <span>·</span>
                <span>{display.combatRoleMeta.label}</span>
                {character.versionAdded && (
                  <>
                    <span>·</span>
                    <span className={`tabular-nums font-semibold ${kitTheme.accentStrongTextClass}`}>
                      v{character.versionAdded}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEditInAdmin(character.name)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Edit3 className={`w-3 h-3 ${kitTheme.iconColorClass}`} />
            <span>Chỉnh Kit ở Admin</span>
          </button>
        </div>

        {!hasKit ? (
          <div className="p-8 text-center space-y-2.5 bg-white" data-testid="char-kit-empty">
            <p className="text-sm font-semibold text-slate-700">
              Chưa có dữ liệu Kit cho {character.name}.
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Bạn có thể thêm thông số, kỹ năng, thiên phú và tinh hồn E1–E6 ngay trong mục Quản Trị Studio → Nhân vật &amp; Kit.
            </p>
            <button
              type="button"
              onClick={() => onEditInAdmin(character.name)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm Kit ngay
            </button>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-5">
            {/* Compact Base Stats Strip */}
            {stats.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                    Thông Số Cơ Bản
                  </span>
                  {bonusStats.length > 0 && (
                    <div
                      data-testid="char-kit-bonus-stats"
                      className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold"
                    >
                      <span className="text-[11px] uppercase tracking-wider text-slate-400">
                        Cộng thêm:
                      </span>
                      {bonusStats.map((bs, idx) => (
                        <React.Fragment key={`${bs.label}-${idx}`}>
                          {idx > 0 && <span className="text-slate-300">·</span>}
                          <span className={`${kitTheme.accentTextClass} tabular-nums font-bold`}>
                            {bs.value}{' '}
                            <span className="text-slate-700 font-medium">{bs.label}</span>
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  data-testid="char-kit-stats-grid"
                  className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-9 rounded-xl border border-slate-200 bg-slate-50/75 overflow-hidden divide-x divide-y divide-slate-200/80"
                >
                  {stats.map((st, idx) => (
                    <div
                      key={`${st.label}-${idx}`}
                      className="px-2.5 py-2.5 flex flex-col justify-between gap-1.5 min-w-0"
                    >
                      <span className="text-[10px] font-medium leading-tight text-slate-500">
                        {st.label}
                      </span>
                      <span
                        className={`text-sm font-bold tabular-nums tracking-tight ${getStatAccentClass(
                          st.label
                        )}`}
                      >
                        {st.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* If bonus stats exist without base stats */}
            {stats.length === 0 && bonusStats.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
                  Chỉ số cộng thêm:
                </span>
                {bonusStats.map((bs, idx) => (
                  <React.Fragment key={`${bs.label}-${idx}`}>
                    {idx > 0 && <span className="text-slate-300">·</span>}
                    <span className={`${kitTheme.accentTextClass} font-bold tabular-nums`}>
                      {bs.value}{' '}
                      <span className="text-slate-700 font-medium">{bs.label}</span>
                    </span>
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Segmented Tab Switcher for Skills / Talents / Eidolons */}
            {availableTabs.length > 0 && (
              <div className="space-y-4">
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100/90 p-1 border border-slate-200/80"
                  role="tablist"
                  aria-label="Phân mục Bộ Kỹ Năng"
                >
                  {availableTabs.map((tab) => {
                    const active = resolvedTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-testid={`char-kit-tab-${tab.id}`}
                        onClick={() => setActiveKitTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200'
                            : 'text-slate-500 hover:text-slate-900 hover:bg-white/60'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-[10px] tabular-nums font-bold ${
                            active ? kitTheme.accentStrongTextClass : 'text-slate-400'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panel: Skills */}
                {resolvedTab === 'skills' && (
                  <div
                    data-testid="char-kit-skills-panel"
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    {skills.map((skill, idx) => (
                      <div
                        key={skill.id || `${skill.name}-${idx}`}
                        className={`rounded-xl border border-slate-200/90 bg-slate-50/55 p-4 flex flex-col justify-between gap-3 hover:bg-white ${kitTheme.hoverBorderClass} transition-colors ${
                          idx === skills.length - 1 && skills.length % 2 === 1
                            ? 'md:col-span-2'
                            : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2">
                            <div className="min-w-0">
                              <span
                                className={`block text-[10px] font-bold uppercase tracking-[0.12em] ${kitTheme.accentTextClass}`}
                              >
                                {skill.slot}
                              </span>
                              <h5 className="text-sm font-bold text-slate-900 leading-snug">
                                {skill.name}
                              </h5>
                            </div>
                            {skill.tags && skill.tags.length > 0 && (
                              <span className="text-[11px] text-slate-500 font-medium text-right">
                                {skill.tags.join(' · ')}
                              </span>
                            )}
                          </div>

                          <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                            {skill.description}
                          </p>
                        </div>

                        {(skill.elementGain || skill.energyCost || skill.cooldown) && (
                          <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium tabular-nums text-slate-600">
                            {skill.elementGain && (
                              <span className="inline-flex items-center gap-1 text-cyan-700">
                                <Flame className="w-3 h-3 shrink-0" />
                                <span>{skill.elementGain}</span>
                              </span>
                            )}
                            {skill.energyCost && (
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <Zap className="w-3 h-3 shrink-0" />
                                <span>NL: {skill.energyCost}</span>
                              </span>
                            )}
                            {skill.cooldown && (
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>CD: {skill.cooldown}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Tab Panel: Talents / Passives */}
                {resolvedTab === 'talents' && (
                  <div
                    data-testid="char-kit-talents-panel"
                    className="grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    {talents.map((talent, idx) => (
                      <div
                        key={talent.id || `${talent.name}-${idx}`}
                        className={`rounded-xl border border-slate-200/90 bg-slate-50/55 hover:bg-white ${kitTheme.hoverBorderClass} transition-colors p-4 space-y-2`}
                      >
                        <div className="border-b border-slate-200/80 pb-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-[0.12em] ${kitTheme.accentTextClass}`}
                            >
                              {talent.slot}
                            </span>
                            {talent.tags && talent.tags.length > 0 && (
                              <span className="text-[10px] text-slate-500 font-medium">
                                {talent.tags.join(' · ')}
                              </span>
                            )}
                          </div>
                          <h5 className="text-sm font-bold text-slate-900 mt-0.5">
                            {talent.name}
                          </h5>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                          {talent.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tab Panel: Eidolons E1–E6 */}
                {resolvedTab === 'eidolons' && (
                  <div
                    data-testid="char-kit-eidolons-panel"
                    className="grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    {eidolons.map((eid) => (
                      <div
                        key={eid.level}
                        className={`rounded-xl border border-slate-200/90 bg-slate-50/55 hover:bg-white ${kitTheme.hoverBorderClass} transition-colors p-4 flex items-start gap-3.5`}
                      >
                        <span
                          className={`text-lg font-extrabold ${kitTheme.accentStrongTextClass} tabular-nums shrink-0 leading-none pt-0.5 w-8`}
                        >
                          E{eid.level}
                        </span>
                        <div className="min-w-0 space-y-1">
                          <h5 className="text-sm font-bold text-slate-900 leading-snug">
                            {eid.name}
                          </h5>
                          <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                            {eid.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Recommended Odoramenta — Bright Gallery White Tilted Cards */}
      {(orderedWeapons.length > 0 || onOpenArmoryTab) && (
        <section
          data-testid="char-weapons-section"
          className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white text-slate-900 p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-slate-900 flex items-center gap-2">
              <Swords className={`w-4 h-4 ${kitTheme.iconColorClass}`} />
              <span>Odoramenta Đề Xuất</span>
            </h4>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEditInAdmin(character.name)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0"
              >
                <Edit3 className={`w-3 h-3 ${kitTheme.iconColorClass}`} />
                Chọn ở Admin
              </button>
              {onOpenArmoryTab && (
                <button
                  type="button"
                  onClick={onOpenArmoryTab}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 whitespace-nowrap shrink-0"
                >
                  Kho Odoramenta
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {orderedWeapons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
              Chưa chọn Odoramenta đề xuất cho {character.name}. Vào Admin → Nhân vật &amp; Kit để chọn thứ hạng 1, 2, 3.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orderedWeapons.map(({ weapon, isSignature }, idx) => {
                const wpRoleMeta = getWeaponCombatRoleMeta(weapon, characters);
                return (
                  <button
                    key={weapon.id}
                    type="button"
                    data-testid={`char-weapon-card-${weapon.id}`}
                    onClick={() => onOpenWeaponInArmory?.(weapon.id)}
                    className={`group relative rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50/70 to-white ${kitTheme.hoverCardBgClass} px-6 py-6 flex flex-col items-center justify-center gap-4 text-center transition-all shadow-xs`}
                  >
                    {/* Tilted double-layer card silhouette inspired by Nanoka Light Cone showcase */}
                    <div className="relative w-28 h-36 sm:w-32 sm:h-40 flex items-center justify-center my-1">
                      <div
                        aria-hidden="true"
                        className="absolute inset-1 rounded-md border border-slate-300/90 bg-slate-100/80 -rotate-6 transition-transform duration-300 group-hover:-rotate-8"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-1 rounded-md border border-slate-200 bg-white rotate-3 transition-transform duration-300 group-hover:rotate-5 shadow-xs"
                      />
                      <div className="relative z-10 w-full h-full rounded-md overflow-hidden border border-slate-200 bg-white shadow-[0_12px_26px_rgba(15,23,42,0.14)] rotate-[4deg] transition-transform duration-300 group-hover:rotate-[2deg] group-hover:scale-[1.03]">
                        <WeaponEmblemArtwork weapon={weapon} size="md" />
                      </div>
                    </div>

                    <div className="space-y-1 max-w-full">
                      <p className="text-sm sm:text-[15px] font-semibold text-slate-900 truncate">
                        <span className={`${kitTheme.accentStrongTextClass} tabular-nums font-bold mr-1.5`}>
                          {idx + 1}.
                        </span>
                        <span className="group-hover:text-slate-950 transition-colors">
                          {weapon.name}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums flex items-center justify-center gap-1.5">
                        {isSignature && (
                          <span className="text-amber-700 font-semibold">
                            Trấn phái ·
                          </span>
                        )}
                        <span>{weapon.rarity}★</span>
                        <span>·</span>
                        <span>{wpRoleMeta.label}</span>
                        {weapon.stats[0] && (
                          <>
                            <span>·</span>
                            <span>{weapon.stats[0].value}</span>
                          </>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Recommended Teams — Bright Gallery White */}
      <section
        data-testid="char-teams-section"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white text-slate-900 p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-slate-900 flex items-center gap-2">
            <Users className={`w-4 h-4 ${kitTheme.iconColorClass}`} />
            <span>Đội Hình Đề Xuất{teams.length > 0 ? ` (${teams.length})` : ''}</span>
          </h4>
          <button
            type="button"
            onClick={() => onEditInAdmin(character.name)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
          >
            <Edit3 className={`w-3 h-3 ${kitTheme.iconColorClass}`} />
            Chỉnh sửa đội hình
          </button>
        </div>

        {teams.length === 0 ? (
          <div
            data-testid="char-teams-empty"
            className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-2.5"
          >
            <p className="text-xs font-semibold text-slate-500">
              Chưa có đội hình đề xuất cho {character.name}.
            </p>
            <button
              type="button"
              onClick={() => onEditInAdmin(character.name)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm Đội Hình ở Admin
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {teams.map((team) => {
              const resolvedSlots = resolveTeamSlotsForDisplay(
                team.slots,
                characters,
                weapons
              );
              return (
                <div
                  key={team.id}
                  data-testid={`char-team-card-${team.id}`}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/55 px-4 sm:px-6 py-5 space-y-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm sm:text-base font-bold text-slate-900">
                          {team.name}
                        </h5>
                        {team.archetype && (
                          <span className={`text-xs font-semibold ${kitTheme.accentTextClass}`}>
                            · {team.archetype}
                          </span>
                        )}
                      </div>
                      {team.strategyNote && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {team.strategyNote}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] tabular-nums font-medium text-slate-500">
                      {resolvedSlots.length}/4 vị trí
                    </span>
                  </div>

                  {/* Horizontal Avatar Chain with "+" and Flex Substitutes Underneath */}
                  <div className="flex flex-wrap sm:flex-nowrap items-start justify-center gap-y-5 gap-x-2 sm:gap-x-3 pt-1">
                    {resolvedSlots.map((slot, sIdx) => {
                      const isSelf =
                        slot.characterName.trim().toLowerCase() ===
                        character.name.trim().toLowerCase();
                      const portrait = slot.matchedCharacter
                        ? resolveCharacterPrimaryPortrait(slot.matchedCharacter)
                        : '';
                      return (
                        <React.Fragment key={`${team.id}-slot-${sIdx}`}>
                          {sIdx > 0 && (
                            <div
                              aria-hidden="true"
                              className={`hidden sm:flex items-center justify-center h-20 ${kitTheme.teamConnectorClass} shrink-0 px-1`}
                            >
                              <Plus className="w-5 h-5 stroke-[2.2]" />
                            </div>
                          )}

                          <div className="flex flex-col items-center gap-2 min-w-[100px] sm:flex-1 max-w-[180px]">
                            <button
                              type="button"
                              data-testid={`team-slot-char-${slot.characterName}`}
                              onClick={() =>
                                slot.matchedCharacter &&
                                onSelectCharacter(slot.matchedCharacter.name)
                              }
                              disabled={!slot.matchedCharacter}
                              title={`${slot.characterName} — ${slot.role}`}
                              className="group relative flex flex-col items-center gap-2 disabled:cursor-default focus:outline-none"
                            >
                              <div
                                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-white ring-2 transition-transform duration-200 group-hover:scale-105 shadow-sm ${
                                  isSelf
                                    ? 'ring-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                                    : `ring-slate-300 ${kitTheme.ringHoverClass}`
                                }`}
                              >
                                {portrait ? (
                                  <img
                                    src={portrait}
                                    alt={slot.characterName}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover object-top"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center font-display text-lg font-bold text-slate-600 bg-slate-100">
                                    {slot.characterName.slice(0, 1).toUpperCase()}
                                  </div>
                                )}
                                {slot.resolvedElement && (
                                  <span className="sr-only">
                                    Hệ {slot.resolvedElement.label}
                                  </span>
                                )}
                              </div>
                              {slot.resolvedElement && (
                                <span
                                  className="absolute top-12 right-1 sm:top-14 sm:right-0.5 w-5 h-5 rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center p-0.5"
                                  title={`Hệ ${slot.resolvedElement.label}`}
                                >
                                  <img
                                    src={slot.resolvedElement.iconUrl}
                                    alt={slot.resolvedElement.label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                </span>
                              )}

                              <div className="text-center space-y-0.5 max-w-[130px]">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {slot.characterName}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {slot.role}
                                </p>
                              </div>
                            </button>

                            {slot.weaponName && (
                              slot.matchedWeapon ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenWeaponInArmory?.(slot.matchedWeapon!.id)
                                  }
                                  className="max-w-[130px] text-[10px] font-semibold text-amber-700 hover:text-amber-800 hover:underline truncate"
                                >
                                  {slot.weaponName}
                                </button>
                              ) : (
                                <span className="max-w-[130px] text-[10px] text-slate-500 truncate">
                                  {slot.weaponName}
                                </span>
                              )
                            )}

                            {/* Flex / Substitute Mini Circular Avatars */}
                            {slot.altResolved.length > 0 && (
                              <div
                                data-testid={`team-slot-alts-${sIdx}`}
                                className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
                              >
                                {slot.altResolved.map((alt) => {
                                  const altPortrait = alt.matchedCharacter
                                    ? resolveCharacterPrimaryPortrait(alt.matchedCharacter)
                                    : '';
                                  return (
                                    <button
                                      key={alt.name}
                                      type="button"
                                      disabled={!alt.matchedCharacter}
                                      onClick={() =>
                                        alt.matchedCharacter &&
                                        onSelectCharacter(alt.matchedCharacter.name)
                                      }
                                      title={`Thay thế: ${alt.name}${
                                        alt.resolvedElement
                                          ? ` (${alt.resolvedElement.label})`
                                          : ''
                                      }`}
                                      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-white ring-1 ring-slate-300 ${kitTheme.ringHoverClass} hover:scale-110 transition-all disabled:cursor-default shrink-0 shadow-xs`}
                                    >
                                      {altPortrait ? (
                                        <img
                                          src={altPortrait}
                                          alt={alt.name}
                                          referrerPolicy="no-referrer"
                                          className="w-full h-full object-cover object-top"
                                        />
                                      ) : (
                                        <span className="w-full h-full flex items-center justify-center text-[10px] font-bold text-slate-600 bg-slate-100">
                                          {alt.name.slice(0, 2).toUpperCase()}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {slot.note && (
                              <p className="text-[10px] text-slate-500 text-center line-clamp-2 max-w-[140px]">
                                {slot.note}
                              </p>
                            )}
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
