import { Skin, SkinTier } from '../types';

export function isCrystalSkin(skin?: Pick<Skin, 'tier' | 'specialTag'> | null): boolean {
  if (!skin) return false;
  return skin.tier === 'crystal' || skin.specialTag === 'crystal';
}

export function normalizeSkinTier(raw: unknown): SkinTier {
  if (raw === 'crystal' || raw === 'CRYSTAL') return 'crystal';
  if (raw === 4 || raw === '4') return 4;
  return 5;
}

export function formatSkinTierLabel(tier: SkinTier): string {
  return tier === 'crystal' ? 'Crystal' : `${tier}★`;
}
