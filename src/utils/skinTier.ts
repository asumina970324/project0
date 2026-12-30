import { Skin, SkinTier } from '../types';

export function isCrystalSkin(skin?: Pick<Skin, 'tier' | 'specialTag'> | null): boolean {
  if (!skin) return false;
  return skin.tier === 'crystal' || skin.specialTag === 'crystal';
}

export function isBattlePassSkin(skin?: Pick<Skin, 'specialTag'> | null): boolean {
  if (!skin) return false;
  return skin.specialTag === 'battle_pass';
}

export function isLegacyOrCrystalSkin(raw: {
  id?: unknown;
  name?: unknown;
  tier?: unknown;
  specialTag?: unknown;
  priceCurrency?: unknown;
  bannerId?: unknown;
}): boolean {
  if (!raw) return false;
  if (raw.tier === 'crystal' || raw.tier === 'CRYSTAL' || raw.specialTag === 'crystal') {
    return true;
  }
  if (raw.priceCurrency === 'crystal_gem') return true;
  if (raw.bannerId === 'banner-crystal-permanent') return true;
  if (raw.id === 'skin-crystal-moonlit-reverie') return true;
  if (typeof raw.name === 'string' && /^\s*crystal\s*:/i.test(raw.name)) return true;
  return false;
}

export function normalizeSkinTier(raw: unknown): SkinTier {
  if (raw === 'crystal' || raw === 'CRYSTAL') return 'crystal';
  if (raw === 4 || raw === '4') return 4;
  return 5;
}

export function formatSkinTierLabel(tier: SkinTier): string {
  return tier === 'crystal' ? 'Crystal' : `${tier}★`;
}
