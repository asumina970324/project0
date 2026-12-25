import React, { useEffect, useState } from 'react';
import { WeaponProfile } from '../types';
import { ELEMENT_META, isValidElementKey } from '../utils/elementMeta';

interface WeaponEmblemArtworkProps {
  weapon: Pick<
    WeaponProfile,
    'name' | 'weaponType' | 'rarity' | 'elementKey' | 'imageUrl'
  >;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function getRarityPalette(rarity: 3 | 4 | 5) {
  if (rarity === 5) {
    return {
      bg: 'from-slate-950 via-amber-950/60 to-slate-950',
      stroke: '#FBBF24',
      fill: 'rgba(251, 191, 36, 0.16)',
      glow: 'rgba(245, 158, 11, 0.28)',
    };
  }
  if (rarity === 4) {
    return {
      bg: 'from-slate-950 via-purple-950/60 to-slate-950',
      stroke: '#C084FC',
      fill: 'rgba(192, 132, 252, 0.16)',
      glow: 'rgba(147, 51, 234, 0.26)',
    };
  }
  return {
    bg: 'from-slate-900 via-slate-800 to-slate-950',
    stroke: '#94A3B8',
    fill: 'rgba(148, 163, 184, 0.14)',
    glow: 'rgba(100, 116, 139, 0.22)',
  };
}

function getLightImageBackdrop(rarity: 3 | 4 | 5) {
  if (rarity === 5) {
    return 'from-white via-amber-50/35 to-amber-100/45';
  }
  if (rarity === 4) {
    return 'from-white via-purple-50/35 to-purple-100/45';
  }
  return 'from-white via-slate-50 to-slate-100/70';
}

function renderWeaponGlyph(weaponType: string, stroke: string, fill: string) {
  const lower = (weaponType || '').toLowerCase();

  if (/odoramenta|tinh chất|hương|nước hoa|flacon|elixir|perfume|bottle/.test(lower)) {
    return (
      <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Crystal crown & gem stopper */}
        <polygon points="60,12 67,20 60,28 53,20" fill={stroke} opacity="0.9" />
        <path d="M51,26 L60,20 L69,26 L66,38 H54 Z" fill={fill} />
        {/* Neck & gold collar */}
        <rect x="52" y="38" width="16" height="6" rx="2" fill={fill} />
        {/* Curved handle */}
        <path d="M68,46 C86,44 92,58 84,70 C80,76 74,77 72,77" fill="none" />
        {/* Ornate flacon body */}
        <path
          d="M54,44 C38,48 28,63 30,80 C32,96 44,104 60,104 C76,104 88,96 90,80 C92,63 82,48 66,44 Z"
          fill={fill}
        />
        {/* Inner liquid swirl & shimmer */}
        <path d="M35,82 Q48,74 60,81 T85,80 C83,93 73,99 60,99 C47,99 37,93 35,82 Z" fill={stroke} opacity="0.22" />
        <path d="M47,50 C52,65 65,78 72,96" fill="none" opacity="0.7" />
        <circle cx="48" cy="64" r="2" fill={stroke} opacity="0.75" />
      </g>
    );
  }

  if (/trượng|pha lê|phép|staff|catalyst|orb/.test(lower)) {
    return (
      <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="60" cy="36" r="18" fill="none" opacity="0.45" strokeDasharray="4 4" />
        <polygon points="60,16 74,36 60,56 46,36" fill={fill} />
        <polygon points="60,24 67,36 60,48 53,36" fill="none" />
        <line x1="60" y1="56" x2="60" y2="104" />
        <path d="M50,62 Q60,68 70,62" fill="none" />
        <circle cx="60" cy="106" r="3" fill={stroke} />
      </g>
    );
  }

  if (/cung|bow/.test(lower)) {
    return (
      <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M40,22 Q86,60 40,98" fill="none" />
        <path d="M40,22 Q74,60 40,98" fill={fill} opacity="0.55" />
        <line x1="40" y1="22" x2="40" y2="98" opacity="0.65" />
        <line x1="30" y1="60" x2="88" y2="60" />
        <polygon points="88,60 77,54 79,60 77,66" fill={stroke} />
      </g>
    );
  }

  if (/khiên|shield|aegis/.test(lower)) {
    return (
      <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M60,18 L90,29 V58 C90,79 76,94 60,104 C44,94 30,79 30,58 V29 Z"
          fill={fill}
        />
        <path
          d="M60,28 L80,36 V57 C80,73 70,84 60,92 C50,84 40,73 40,57 V36 Z"
          fill="none"
          opacity="0.7"
        />
        <polygon points="60,44 68,56 60,68 52,56" fill={stroke} opacity="0.85" />
      </g>
    );
  }

  if (/trọng kiếm|đại kiếm|claymore|greatsword/.test(lower)) {
    return (
      <g
        transform="rotate(35 60 60)"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="60,12 70,26 68,78 52,78 50,26" fill={fill} />
        <line x1="60" y1="22" x2="60" y2="78" opacity="0.75" />
        <rect x="44" y="78" width="32" height="6" rx="2" fill={fill} />
        <line x1="60" y1="84" x2="60" y2="104" />
        <circle cx="60" cy="107" r="4" fill={stroke} />
      </g>
    );
  }

  if (/thương|kích|giáo|spear|polearm/.test(lower)) {
    return (
      <g
        transform="rotate(38 60 60)"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polygon points="60,10 69,34 60,44 51,34" fill={fill} />
        <line x1="60" y1="44" x2="60" y2="108" />
        <path d="M51,42 L60,36 L69,42" fill="none" />
      </g>
    );
  }

  if (/súng|pistol|gun/.test(lower)) {
    return (
      <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M26,46 H86 L92,54 H54 L46,84 H34 L40,56 H26 Z" fill={fill} />
        <line x1="56" y1="54" x2="54" y2="66" />
        <circle cx="78" cy="50" r="2" fill={stroke} />
      </g>
    );
  }

  // Default: Kiếm Đơn / Sleek Sword
  return (
    <g
      transform="rotate(38 60 60)"
      stroke={stroke}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="60,14 66,28 65,78 55,78 54,28" fill={fill} />
      <line x1="60" y1="24" x2="60" y2="78" opacity="0.7" />
      <path d="M46,78 Q60,84 74,78" fill="none" />
      <line x1="60" y1="81" x2="60" y2="102" />
      <polygon points="60,102 64,107 60,112 56,107" fill={stroke} />
    </g>
  );
}

export const WeaponEmblemArtwork: React.FC<WeaponEmblemArtworkProps> = ({
  weapon,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [weapon.imageUrl]);

  const hasImage = Boolean(weapon.imageUrl && weapon.imageUrl.trim() && !imgError);
  const palette = getRarityPalette(weapon.rarity);
  const elMeta =
    weapon.elementKey && isValidElementKey(weapon.elementKey)
      ? ELEMENT_META[weapon.elementKey]
      : null;

  if (hasImage) {
    const imgPadClass =
      size === 'sm' ? 'p-1' : size === 'lg' ? 'p-4 sm:p-6' : 'p-2.5 sm:p-3';
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center bg-white overflow-hidden ${className}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none bg-gradient-to-br ${getLightImageBackdrop(
            weapon.rarity
          )}`}
        />
        <img
          src={weapon.imageUrl}
          alt={weapon.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`relative z-10 w-full h-full object-contain ${imgPadClass} mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04]`}
        />
      </div>
    );
  }

  const svgSizeClass =
    size === 'sm' ? 'w-14 h-14' : size === 'lg' ? 'w-44 h-44' : 'w-28 h-28';

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${palette.bg} flex items-center justify-center overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${
            elMeta ? `${elMeta.accentHex}38` : palette.glow
          }, transparent 70%)`,
        }}
      />
      <svg
        viewBox="0 0 120 120"
        className={`${svgSizeClass} relative z-10 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105`}
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke={palette.stroke}
          strokeWidth="0.8"
          strokeOpacity="0.22"
        />
        {renderWeaponGlyph(weapon.weaponType, palette.stroke, palette.fill)}
      </svg>
    </div>
  );
};
