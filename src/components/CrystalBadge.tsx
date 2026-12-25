import React from 'react';
import { CRYSTAL_TAG_BADGE_ICON } from '../data/seedData';
import { CutoutImage } from './CutoutImage';

interface CrystalBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  surface?: 'light' | 'dark';
  className?: string;
}

const HEIGHT_CLASSES: Record<NonNullable<CrystalBadgeProps['size']>, string> = {
  xs: 'h-6 w-auto max-w-[92px]',
  sm: 'h-7 w-auto max-w-[116px]',
  md: 'h-9 w-auto max-w-[148px]',
  lg: 'h-12 w-auto max-w-[192px]',
};

export const CrystalBadge: React.FC<CrystalBadgeProps> = ({
  size = 'sm',
  surface = 'light',
  className = '',
}) => {
  return (
    <span
      data-testid="crystal-tag-badge"
      className={`inline-flex items-center justify-center shrink-0 select-none ${
        surface === 'dark'
          ? 'drop-shadow-[0_3px_10px_rgba(129,140,248,0.45)]'
          : 'drop-shadow-[0_2px_6px_rgba(15,23,42,0.18)]'
      } ${className}`}
      title="Trang Phục Bậc Crystal"
    >
      <CutoutImage
        src={CRYSTAL_TAG_BADGE_ICON}
        alt="CRYSTAL"
        autoCrop
        maxDimension={520}
        className={`${HEIGHT_CLASSES[size]} object-contain select-none pointer-events-none`}
      />
    </span>
  );
};
