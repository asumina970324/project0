import React, { useId } from 'react';
import { Check, Star } from 'lucide-react';
import { ElementKey } from '../types';
import { getElementKitTheme } from '../utils/elementKitTheme';
import { ELEMENT_META } from '../utils/elementMeta';

interface CrystalArchCardProps {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  fallbackText?: string;
  elementKey?: ElementKey | null;
  stars?: 4 | 5;
  imageMode?: 'portrait' | 'cutout';
  selected?: boolean;
  owned?: boolean;
  countBadge?: number;
  compact?: boolean;
  onClick?: () => void;
  testId?: string;
  ariaLabel?: string;
}

// Graceful pointed ogee / lantern vertical arch path in 100×200 coordinate space
const OGEE_OUTER_PATH =
  'M 50 3 C 58 14, 72 18, 86 20 C 93 21, 96 27, 96 36 L 96 164 C 96 173, 93 179, 86 180 C 72 182, 58 186, 50 197 C 42 186, 28 182, 14 180 C 7 179, 4 173, 4 164 L 4 36 C 4 27, 7 21, 14 20 C 28 18, 42 14, 50 3 Z';

const OGEE_INNER_PATH =
  'M 50 9 C 57 18, 70 22, 83 24 C 89 25, 91 29, 91 37 L 91 163 C 91 171, 89 175, 83 176 C 70 178, 57 182, 50 191 C 43 182, 30 178, 17 176 C 11 175, 9 171, 9 163 L 9 37 C 9 29, 11 25, 17 24 C 30 22, 43 18, 50 9 Z';

export const CrystalArchCard: React.FC<CrystalArchCardProps> = ({
  title,
  subtitle,
  imageUrl,
  fallbackText,
  elementKey,
  stars = 5,
  imageMode = 'portrait',
  selected = false,
  owned = false,
  countBadge,
  compact = false,
  onClick,
  testId,
  ariaLabel,
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `arch-clip-${uid}`;
  const gradId = `arch-grad-${uid}`;
  const rimGradId = `arch-rim-${uid}`;

  const theme = getElementKitTheme(elementKey);
  const elMeta = elementKey ? ELEMENT_META[elementKey] : ELEMENT_META.quantum;
  const initials = (fallbackText || title).slice(0, 2).toUpperCase();

  const washGradId = `arch-wash-${uid}`;
  const isIce = elementKey === 'ice';

  const innerContent = (
    <>
      <div
        className={`relative w-full aspect-[100/196] transition-transform duration-300 ${
          onClick ? 'group-hover:-translate-y-1 group-hover:scale-[1.02]' : ''
        } ${
          selected
            ? 'drop-shadow-[0_10px_22px_rgba(245,198,86,0.52)]'
            : 'drop-shadow-[0_6px_16px_rgba(15,23,42,0.18)]'
        }`}
      >
        {/* Outer SVG double-gold frame + clipped artwork + bottom wash */}
        <svg
          viewBox="0 0 100 200"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.archBgFrom} />
              <stop offset="48%" stopColor={theme.archBgMid} />
              <stop offset="100%" stopColor={theme.archBgTo} />
            </linearGradient>
            <linearGradient id={washGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={theme.archBgTo} stopOpacity="0" />
              <stop offset="72%" stopColor={theme.archBgTo} stopOpacity="0.82" />
              <stop offset="100%" stopColor={theme.archBgTo} stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={selected ? '#FEF08A' : '#F3DCA0'} />
              <stop offset="50%" stopColor={selected ? '#F59E0B' : theme.archOuterRim} />
              <stop offset="100%" stopColor={selected ? '#FDE68A' : theme.archInnerRim} />
            </linearGradient>
            <clipPath id={clipId}>
              <path d={OGEE_INNER_PATH} />
            </clipPath>
          </defs>

          {/* Outer warm ivory / champagne bevel */}
          <path
            d={OGEE_OUTER_PATH}
            fill="#FAF4E6"
            stroke={`url(#${rimGradId})`}
            strokeWidth={selected ? '3.4' : '2.2'}
          />

          {/* Inner tinted ogee backdrop */}
          <path d={OGEE_INNER_PATH} fill={`url(#${gradId})`} />

          {/* Artwork & bottom wash clipped inside the exact SVG ogee coordinate space */}
          <g clipPath={`url(#${clipId})`}>
            {imageUrl ? (
              imageMode === 'cutout' ? (
                <image
                  href={imageUrl}
                  x="10"
                  y="24"
                  width="80"
                  height="122"
                  preserveAspectRatio="xMidYMid meet"
                />
              ) : (
                <image
                  href={imageUrl}
                  x="4"
                  y="4"
                  width="92"
                  height="192"
                  preserveAspectRatio="xMidYMin slice"
                />
              )
            ) : (
              <text
                x="50"
                y="96"
                textAnchor="middle"
                dominantBaseline="middle"
                fill={theme.archAccentHex}
                fontSize="28"
                fontWeight="700"
                className="font-display"
              >
                {initials}
              </text>
            )}

            <rect x="0" y="112" width="100" height="88" fill={`url(#${washGradId})`} />
          </g>

          {/* Subtle inner metallic hairline over clipped artwork */}
          <path
            d={OGEE_INNER_PATH}
            fill="none"
            stroke={theme.archInnerRim}
            strokeWidth="1.3"
            strokeOpacity="0.88"
          />
        </svg>

        {/* Selected / Owned checkmark corner pill */}
        {(selected || owned) && (
          <span
            className={`absolute top-[11%] right-[11%] z-10 w-5 h-5 rounded-full flex items-center justify-center shadow ${
              selected
                ? 'bg-amber-400 text-slate-950 ring-2 ring-white'
                : 'bg-emerald-500 text-white ring-1 ring-white'
            }`}
            title={selected ? 'Đang chọn' : 'Đã sở hữu'}
          >
            <Check className="w-3 h-3 stroke-[3]" />
          </span>
        )}

        {/* Count badge (e.g. number of chest picks) */}
        {typeof countBadge === 'number' && countBadge > 0 && (
          <span className="absolute top-[11%] left-[11%] z-10 rounded-full bg-slate-950/80 border border-amber-300/70 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-200 tabular-nums leading-none">
            ×{countBadge}
          </span>
        )}

        {/* Bottom Circular Element Medallion + Gold Stars Row */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[13%] z-10 flex flex-col items-center gap-1">
          <div
            className={`${
              compact ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'
            } rounded-full shadow-md flex items-center justify-center p-1 border-2 ${
              isIce ? 'bg-sky-500/95' : 'bg-white/95'
            }`}
            style={{ borderColor: isIce ? '#E0F2FE' : theme.archBgMid }}
          >
            <img
              src={elMeta.iconUrl}
              alt={elMeta.label}
              className={`w-full h-full object-contain ${
                isIce ? 'drop-shadow-[0_1px_2px_rgba(12,74,110,0.45)]' : ''
              }`}
            />
          </div>

          <div
            className="flex items-center justify-center gap-[1px]"
            aria-label={`${stars} sao`}
          >
            {Array.from({ length: stars }).map((_, i) => (
              <Star
                key={i}
                className={`${
                  compact ? 'w-2 h-2' : 'w-2.5 h-2.5'
                } text-amber-300 fill-amber-300 drop-shadow-[0_1px_1px_rgba(15,23,42,0.55)]`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Subtle Label Underneath */}
      <div className="mt-1.5 text-center w-full px-0.5 min-w-0">
        <p
          className={`${
            compact ? 'text-[10px]' : 'text-xs'
          } font-bold truncate leading-tight ${
            onClick ? 'text-slate-900 group-hover:text-amber-700' : 'text-slate-900'
          }`}
          data-arch-title={title}
        >
          {title}
        </p>
        {subtitle && (
          <p className="text-[10px] text-slate-500 truncate leading-tight mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        aria-label={ariaLabel || title}
        aria-pressed={selected || undefined}
        className="group flex flex-col items-center w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-xl"
      >
        {innerContent}
      </button>
    );
  }

  return (
    <div
      data-testid={testId}
      className="flex flex-col items-center w-full"
    >
      {innerContent}
    </div>
  );
};
