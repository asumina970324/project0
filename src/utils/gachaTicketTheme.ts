import { GachaBanner } from '../types';

export interface BannerTicketTheme {
  id: string;
  label: string;
  seal: string;
  fromHex: string;
  viaHex: string;
  toHex: string;
  glowRgba: string;
  skyTopHex: string;
  skyMidHex: string;
  skyBottomHex: string;
  accentTextHex: string;
  sealBgHex: string;
  sealTextHex: string;
  borderHex: string;
}

const DEFAULT_ACCENT_FROM = '#1E1B4B';
const DEFAULT_ACCENT_TO = '#9A3412';

export const BANNER_TICKET_PALETTES: BannerTicketTheme[] = [
  {
    id: 'rose-idol',
    label: 'Hồng Sân Khấu',
    seal: 'VÉ MỜI DEBUT',
    fromHex: '#F472B6',
    viaHex: '#F9A8D4',
    toHex: '#A855F7',
    glowRgba: 'rgba(244, 114, 182, 0.56)',
    skyTopHex: '#F9A8D4',
    skyMidHex: '#C084FC',
    skyBottomHex: '#818CF8',
    accentTextHex: '#9D174D',
    sealBgHex: '#DB2777',
    sealTextHex: '#FFFFFF',
    borderHex: '#FBCFE8',
  },
  {
    id: 'emerald-constellation',
    label: 'Lục Bảo Tinh Tú',
    seal: 'VÉ MỜI TINH TÚ',
    fromHex: '#10B981',
    viaHex: '#5EEAD4',
    toHex: '#0EA5E9',
    glowRgba: 'rgba(16, 185, 129, 0.52)',
    skyTopHex: '#6EE7B7',
    skyMidHex: '#38BDF8',
    skyBottomHex: '#0284C7',
    accentTextHex: '#065F46',
    sealBgHex: '#059669',
    sealTextHex: '#FFFFFF',
    borderHex: '#A7F3D0',
  },
  {
    id: 'sapphire-moonlight',
    label: 'Lam Ánh Trăng',
    seal: 'VÉ MỜI ÁNH TRĂNG',
    fromHex: '#3B82F6',
    viaHex: '#7DD3FC',
    toHex: '#6366F1',
    glowRgba: 'rgba(59, 130, 246, 0.55)',
    skyTopHex: '#7DD3FC',
    skyMidHex: '#60A5FA',
    skyBottomHex: '#4F46E5',
    accentTextHex: '#1E3A8A',
    sealBgHex: '#2563EB',
    sealTextHex: '#FFFFFF',
    borderHex: '#BFDBFE',
  },
  {
    id: 'sunset-amber',
    label: 'Hoàng Hôn Vàng',
    seal: 'VÉ MỜI HOÀNG HÔN',
    fromHex: '#F59E0B',
    viaHex: '#FDE047',
    toHex: '#FB7185',
    glowRgba: 'rgba(245, 158, 11, 0.55)',
    skyTopHex: '#FDE68A',
    skyMidHex: '#FDBA74',
    skyBottomHex: '#FB7185',
    accentTextHex: '#92400E',
    sealBgHex: '#D97706',
    sealTextHex: '#FFFFFF',
    borderHex: '#FEF08A',
  },
  {
    id: 'violet-dream',
    label: 'Tử Đinh Hương',
    seal: 'VÉ MỜI MỘNG MƠ',
    fromHex: '#8B5CF6',
    viaHex: '#DDD6FE',
    toHex: '#EC4899',
    glowRgba: 'rgba(139, 92, 246, 0.55)',
    skyTopHex: '#DDD6FE',
    skyMidHex: '#A78BFA',
    skyBottomHex: '#F472B6',
    accentTextHex: '#5B21B6',
    sealBgHex: '#7C3AED',
    sealTextHex: '#FFFFFF',
    borderHex: '#E9D5FF',
  },
  {
    id: 'crimson-opera',
    label: 'Hồng Ngọc Đại Hí Viện',
    seal: 'VÉ MỜI ĐẶC BIỆT',
    fromHex: '#E11D48',
    viaHex: '#FDA4AF',
    toHex: '#F59E0B',
    glowRgba: 'rgba(225, 29, 72, 0.55)',
    skyTopHex: '#FDA4AF',
    skyMidHex: '#F43F5E',
    skyBottomHex: '#FB923C',
    accentTextHex: '#881337',
    sealBgHex: '#BE123C',
    sealTextHex: '#FFFFFF',
    borderHex: '#FECDD3',
  },
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function isValidHexColor(hex?: string): hex is string {
  return Boolean(hex && /^#[0-9a-fA-F]{6}$/.test(hex.trim()));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveBannerTicketTheme(
  banner?: Partial<GachaBanner> | null,
  bannerIndex = -1
): BannerTicketTheme {
  const fromHex = banner?.accentFrom?.trim();
  const toHex = banner?.accentTo?.trim();
  const hasCustomAccent =
    isValidHexColor(fromHex) &&
    isValidHexColor(toHex) &&
    (fromHex.toUpperCase() !== DEFAULT_ACCENT_FROM ||
      toHex.toUpperCase() !== DEFAULT_ACCENT_TO);

  const fallbackIdx =
    bannerIndex >= 0
      ? bannerIndex % BANNER_TICKET_PALETTES.length
      : banner?.id
        ? hashString(banner.id) % BANNER_TICKET_PALETTES.length
        : 0;

  const basePalette = BANNER_TICKET_PALETTES[fallbackIdx];

  if (hasCustomAccent) {
    return {
      ...basePalette,
      id: `custom-${banner?.id || fallbackIdx}`,
      seal: banner?.kind === 'normal' ? 'VÉ MỜI THƯỜNG' : 'VÉ MỜI GIỚI HẠN',
      fromHex,
      viaHex: toHex,
      toHex,
      glowRgba: hexToRgba(toHex, 0.58),
      skyTopHex: fromHex,
      skyMidHex: toHex,
      skyBottomHex: '#1E293B',
      sealBgHex: fromHex,
      sealTextHex: '#FFFFFF',
      borderHex: '#FDE68A',
    };
  }

  return {
    ...basePalette,
    seal:
      banner?.kind === 'normal'
        ? 'VÉ MỜI THƯỜNG'
        : basePalette.seal,
  };
}
