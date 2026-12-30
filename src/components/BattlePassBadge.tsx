import React from 'react';
import { BATTLE_PASS_BADGE_ICON } from '../data/seedData';

interface BattlePassBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const HEIGHT_CLASSES: Record<NonNullable<BattlePassBadgeProps['size']>, string> = {
  xs: 'h-5 w-auto max-w-[96px]',
  sm: 'h-6 w-auto max-w-[120px]',
  md: 'h-8 w-auto max-w-[160px]',
  lg: 'h-11 w-auto max-w-[216px]',
};

export const BattlePassBadge: React.FC<BattlePassBadgeProps> = ({
  size = 'sm',
  className = '',
}) => {
  return (
    <span
      data-testid="battle-pass-tag-badge"
      className={`inline-flex items-center justify-center shrink-0 select-none drop-shadow-[0_2px_6px_rgba(15,23,42,0.28)] ${className}`}
      title="Trang Phục Battle Pass (Mặc định 5★)"
    >
      <img
        src={BATTLE_PASS_BADGE_ICON}
        alt="BATTLE PASS"
        className={`${HEIGHT_CLASSES[size]} object-contain select-none pointer-events-none`}
      />
    </span>
  );
};
