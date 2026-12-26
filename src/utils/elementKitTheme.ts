import { ElementKey } from '../types';

export interface ElementKitTheme {
  key: ElementKey;
  headerGradient: string;
  dossierHeaderGradient: string;
  dossierBorderClass: string;
  dossierBadgeClass: string;
  dossierAccentBadgeClass: string;
  iconBoxClass: string;
  iconColorClass: string;
  accentTextClass: string;
  accentStrongTextClass: string;
  hoverBorderClass: string;
  hoverCardBgClass: string;
  teamConnectorClass: string;
  ringHoverClass: string;
  // Soft vertical arch card palette (matching vertical pointed-arch cards)
  archBgFrom: string;
  archBgMid: string;
  archBgTo: string;
  archOuterRim: string;
  archInnerRim: string;
  archAccentHex: string;
}

export const ELEMENT_KIT_THEME: Record<ElementKey, ElementKitTheme> = {
  fire: {
    key: 'fire',
    headerGradient: 'from-rose-50/75 via-white to-orange-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-rose-50/65 to-orange-200/85',
    dossierBorderClass: 'border-rose-200/80',
    dossierBadgeClass: 'border-rose-200/80 bg-white/80 text-rose-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-rose-50 border-rose-200/80',
    iconColorClass: 'text-rose-600',
    accentTextClass: 'text-rose-700',
    accentStrongTextClass: 'text-rose-600',
    hoverBorderClass: 'hover:border-rose-200',
    hoverCardBgClass: 'hover:from-rose-50/45 hover:to-white hover:border-rose-300',
    teamConnectorClass: 'text-rose-500',
    ringHoverClass: 'group-hover:ring-rose-400',
    archBgFrom: '#FFF4ED',
    archBgMid: '#FDBA94',
    archBgTo: '#DC6B3C',
    archOuterRim: '#E8C97F',
    archInnerRim: '#C49A48',
    archAccentHex: '#C2410C',
  },
  water: {
    key: 'water',
    headerGradient: 'from-sky-50/70 via-white to-blue-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-sky-50/65 to-blue-200/85',
    dossierBorderClass: 'border-blue-200/80',
    dossierBadgeClass: 'border-blue-200/80 bg-white/80 text-blue-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-blue-50 border-blue-200/80',
    iconColorClass: 'text-blue-600',
    accentTextClass: 'text-blue-700',
    accentStrongTextClass: 'text-blue-600',
    hoverBorderClass: 'hover:border-blue-200',
    hoverCardBgClass: 'hover:from-blue-50/45 hover:to-white hover:border-blue-300',
    teamConnectorClass: 'text-blue-500',
    ringHoverClass: 'group-hover:ring-blue-400',
    archBgFrom: '#EFF6FF',
    archBgMid: '#93C5FD',
    archBgTo: '#3B82F6',
    archOuterRim: '#E8C97F',
    archInnerRim: '#BFA054',
    archAccentHex: '#1D4ED8',
  },
  nature: {
    key: 'nature',
    headerGradient: 'from-emerald-50/75 via-white to-lime-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-emerald-50/60 to-emerald-200/80',
    dossierBorderClass: 'border-emerald-200/80',
    dossierBadgeClass: 'border-emerald-200/80 bg-white/80 text-emerald-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-emerald-50 border-emerald-200/80',
    iconColorClass: 'text-emerald-600',
    accentTextClass: 'text-emerald-700',
    accentStrongTextClass: 'text-emerald-600',
    hoverBorderClass: 'hover:border-emerald-200',
    hoverCardBgClass: 'hover:from-emerald-50/45 hover:to-white hover:border-emerald-300',
    teamConnectorClass: 'text-emerald-500',
    ringHoverClass: 'group-hover:ring-emerald-400',
    archBgFrom: '#F7FEE7',
    archBgMid: '#BEF264',
    archBgTo: '#65A30D',
    archOuterRim: '#E8C97F',
    archInnerRim: '#BDA255',
    archAccentHex: '#15803D',
  },
  ice: {
    key: 'ice',
    headerGradient: 'from-cyan-50/75 via-white to-sky-50/50',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-cyan-50/65 to-sky-200/85',
    dossierBorderClass: 'border-sky-200/80',
    dossierBadgeClass: 'border-sky-200/80 bg-white/80 text-sky-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-sky-50 border-sky-200/80',
    iconColorClass: 'text-sky-600',
    accentTextClass: 'text-sky-700',
    accentStrongTextClass: 'text-sky-600',
    hoverBorderClass: 'hover:border-sky-200',
    hoverCardBgClass: 'hover:from-sky-50/50 hover:to-white hover:border-sky-300',
    teamConnectorClass: 'text-sky-500',
    ringHoverClass: 'group-hover:ring-sky-400',
    archBgFrom: '#F0F9FF',
    archBgMid: '#BAE6FD',
    archBgTo: '#38BDF8',
    archOuterRim: '#E8C97F',
    archInnerRim: '#BFA054',
    archAccentHex: '#0284C7',
  },
  quantum: {
    key: 'quantum',
    headerGradient: 'from-slate-50/90 via-white to-violet-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-violet-50/65 to-purple-200/85',
    dossierBorderClass: 'border-violet-200/80',
    dossierBadgeClass: 'border-violet-200/80 bg-white/80 text-violet-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-violet-50 border-violet-200/80',
    iconColorClass: 'text-violet-600',
    accentTextClass: 'text-violet-700',
    accentStrongTextClass: 'text-violet-600',
    hoverBorderClass: 'hover:border-violet-200',
    hoverCardBgClass: 'hover:from-violet-50/50 hover:to-white hover:border-violet-300',
    teamConnectorClass: 'text-violet-500',
    ringHoverClass: 'group-hover:ring-violet-400',
    archBgFrom: '#F5F3FF',
    archBgMid: '#C4B5FD',
    archBgTo: '#8B5CF6',
    archOuterRim: '#E8C97F',
    archInnerRim: '#BDA255',
    archAccentHex: '#6D28D9',
  },
  earth: {
    key: 'earth',
    headerGradient: 'from-stone-50/90 via-white to-amber-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-amber-50/65 to-amber-200/80',
    dossierBorderClass: 'border-amber-200/85',
    dossierBadgeClass: 'border-amber-200/90 bg-white/80 text-amber-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-amber-50/80 border-stone-200/90',
    iconColorClass: 'text-amber-800',
    accentTextClass: 'text-amber-800',
    accentStrongTextClass: 'text-amber-700',
    hoverBorderClass: 'hover:border-amber-300/80',
    hoverCardBgClass: 'hover:from-amber-50/45 hover:to-white hover:border-amber-300',
    teamConnectorClass: 'text-amber-700',
    ringHoverClass: 'group-hover:ring-amber-500',
    archBgFrom: '#FFFBEB',
    archBgMid: '#E7CBA9',
    archBgTo: '#A16207',
    archOuterRim: '#E8C97F',
    archInnerRim: '#B08D42',
    archAccentHex: '#78350F',
  },
  lightning: {
    key: 'lightning',
    headerGradient: 'from-amber-50/75 via-white to-yellow-50/45',
    dossierHeaderGradient: 'bg-gradient-to-br from-white via-yellow-50/70 to-amber-200/85',
    dossierBorderClass: 'border-amber-200/85',
    dossierBadgeClass: 'border-amber-200/90 bg-white/80 text-amber-950',
    dossierAccentBadgeClass: 'border-amber-300/80 bg-amber-50/90 text-amber-900',
    iconBoxClass: 'bg-amber-50 border-amber-200/80',
    iconColorClass: 'text-amber-600',
    accentTextClass: 'text-amber-700',
    accentStrongTextClass: 'text-amber-600',
    hoverBorderClass: 'hover:border-amber-200',
    hoverCardBgClass: 'hover:from-amber-50/50 hover:to-white hover:border-amber-300',
    teamConnectorClass: 'text-amber-500',
    ringHoverClass: 'group-hover:ring-amber-400',
    archBgFrom: '#FEFCE8',
    archBgMid: '#FDE68A',
    archBgTo: '#D97706',
    archOuterRim: '#E8C97F',
    archInnerRim: '#C49A48',
    archAccentHex: '#B45309',
  },
};

export function getElementKitTheme(elementKey?: ElementKey | null): ElementKitTheme {
  if (elementKey && ELEMENT_KIT_THEME[elementKey]) {
    return ELEMENT_KIT_THEME[elementKey];
  }
  return ELEMENT_KIT_THEME.quantum;
}

/**
 * Picks the next random Crystal skin index, ensuring it changes to a different
 * skin whenever at least 2 Crystal-tagged skins exist.
 */
export function pickNextRandomCrystalSkinIndex(
  count: number,
  currentIndex: number,
  rng: () => number = Math.random
): number {
  if (count <= 1) return 0;
  const safeCurrent =
    Number.isInteger(currentIndex) && currentIndex >= 0 && currentIndex < count
      ? currentIndex
      : 0;
  const offset = 1 + Math.floor(Math.max(0, Math.min(0.999999, rng())) * (count - 1));
  return (safeCurrent + offset) % count;
}

/**
 * Resolves the 4 character names inside the Crystal Selector Chest.
 * Falls back to default 4 characters if fewer than 4 are configured.
 */
export function resolveCrystalChestCharacters(
  configuredNames: readonly string[] | undefined,
  defaults: readonly string[]
): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const addUnique = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };
  for (const name of configuredNames ?? []) {
    if (typeof name === 'string') addUnique(name);
    if (result.length === 4) return result;
  }
  for (const fallback of defaults) {
    addUnique(fallback);
    if (result.length === 4) break;
  }
  return result;
}
