import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Crown, FastForward, Gem, Gift, Sparkles, Star, Ticket, X } from 'lucide-react';
import { CRYSTAL_GEM_ICON, CRYSTAL_SHARDS_ICON, CURRENCY_META } from '../data/seedData';
import { GachaBanner, GachaPullItem, GachaRollSummary, Skin } from '../types';
import { resolveBannerTicketTheme } from '../utils/gachaTicketTheme';
import { CutoutImage } from './CutoutImage';
import {
  playCardFlip,
  playClockStrike,
  playSkinJackpotReveal,
  playTicketTear,
  playTierReveal,
} from '../utils/soundFx';

interface GachaRevealModalProps {
  summary: GachaRollSummary | null;
  banner?: GachaBanner | null;
  bannerIndex?: number;
  featuredSkins?: Skin[];
  bannerTitle?: string;
  onClose: () => void;
}

type RevealPhase = 'ticket' | 'flight' | 'crystal_meteor' | 'skin_spotlight' | 'revealed';

const RARITY_STYLES = {
  3: {
    name: 'Ánh Sao 3★ · Băng Lam',
    ticketOuter: 'from-sky-400 via-cyan-300 to-indigo-400',
    ticketAccent: '#38BDF8',
    ticketSeal: 'ÁNH SAO 3★',
    skyBg: 'from-sky-300 via-blue-400/90 to-indigo-500',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    particleColors: ['#FFFFFF', '#E0F2FE', '#38BDF8', '#7DD3FC'],
    cardBg: 'bg-gradient-to-b from-slate-50 via-sky-50 to-sky-100',
    cardBorder: 'border-sky-300 shadow-[0_0_24px_rgba(56,189,248,0.32)]',
    badgeBg: 'bg-sky-100 text-sky-900 border-sky-300',
    textAccent: 'text-sky-700',
  },
  4: {
    name: 'Hào Quang 4★ · Tử Tinh',
    ticketOuter: 'from-violet-500 via-purple-400 to-fuchsia-400',
    ticketAccent: '#A855F7',
    ticketSeal: 'NỔ TÍM 4★',
    skyBg: 'from-indigo-400 via-purple-400/90 to-fuchsia-500',
    glowColor: 'rgba(168, 85, 247, 0.65)',
    particleColors: ['#F3E8FF', '#D8B4FE', '#A855F7', '#C084FC', '#FDE68A'],
    cardBg: 'bg-gradient-to-b from-purple-50 via-fuchsia-50 to-purple-100',
    cardBorder: 'border-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.48)]',
    badgeBg: 'bg-purple-600 text-white border-purple-300',
    textAccent: 'text-purple-800',
  },
  5: {
    name: 'Hoàng Kim 5★ · Rực Rỡ',
    ticketOuter: 'from-amber-400 via-yellow-300 to-orange-500',
    ticketAccent: '#F59E0B',
    ticketSeal: 'NỔ VÀNG 5★',
    skyBg: 'from-amber-300 via-orange-300/90 to-rose-400',
    glowColor: 'rgba(245, 158, 11, 0.85)',
    particleColors: ['#FEF08A', '#F59E0B', '#F97316', '#FDE047', '#FFFFFF'],
    cardBg: 'bg-gradient-to-b from-amber-50 via-yellow-50 to-orange-100',
    cardBorder: 'border-amber-400 ring-2 ring-amber-400/70 shadow-[0_0_40px_rgba(245,158,11,0.6)]',
    badgeBg: 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-200',
    textAccent: 'text-amber-800',
  },
} as const;

const SKIN_JACKPOT_STYLE = {
  name: 'HUYỀN THOẠI · NỔ SKIN ĐẶC BIỆT!',
  ticketOuter: 'from-rose-400 via-amber-300 to-violet-500',
  ticketSeal: 'NỔ SKIN!',
  skyBg: 'from-rose-400 via-fuchsia-400/90 to-sky-400',
  glowColor: 'rgba(244, 114, 182, 0.88)',
  particleColors: ['#FDE047', '#FB7185', '#C084FC', '#38BDF8', '#34D399', '#FFFFFF'],
};

const DEFAULT_MEDALLIONS = [
  {
    name: 'Ánh Sao',
    imageUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
  },
  {
    name: 'Gương Đỏ',
    imageUrl: '/assets/aistudio/cyndi_mirror_house_clean_1795399788423_0012d088.jpg',
  },
  {
    name: 'Dạ Tiệc',
    imageUrl: '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg',
  },
  {
    name: 'Bóng Bay',
    imageUrl: '/assets/aistudio/ciel_castle_balloons_exact_1795403148440_1065afad.jpg',
  },
];

const CLOCK_TIER_THEMES = {
  3: {
    ringHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    numeralHex: '#F0F9FF',
    handHex: '#E0F2FE',
    glowRgba: 'rgba(56, 189, 248, 0.78)',
    dialGradient: 'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(125,211,252,0.72) 48%, rgba(30,64,175,0.85) 100%)',
    pillClass: 'bg-sky-950/75 border-sky-200/75 text-sky-50',
  },
  4: {
    ringHex: '#C084FC',
    secondaryHex: '#F0ABFC',
    numeralHex: '#FAF5FF',
    handHex: '#F5D0FE',
    glowRgba: 'rgba(168, 85, 247, 0.86)',
    dialGradient: 'radial-gradient(circle, rgba(255,255,255,0.96) 0%, rgba(216,180,254,0.78) 46%, rgba(107,33,168,0.88) 100%)',
    pillClass: 'bg-purple-950/75 border-purple-200/80 text-purple-50',
  },
  5: {
    ringHex: '#FACC15',
    secondaryHex: '#FDE68A',
    numeralHex: '#FFFBEB',
    handHex: '#FEF08A',
    glowRgba: 'rgba(245, 158, 11, 0.92)',
    dialGradient: 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(253,224,71,0.82) 44%, rgba(180,83,9,0.9) 100%)',
    pillClass: 'bg-amber-950/75 border-amber-200/90 text-amber-50',
  },
  skin: {
    ringHex: '#FB7185',
    secondaryHex: '#FDE047',
    numeralHex: '#FFFDF5',
    handHex: '#FEF08A',
    glowRgba: 'rgba(244, 114, 182, 0.94)',
    dialGradient: 'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(253,224,71,0.75) 36%, rgba(244,114,182,0.8) 70%, rgba(124,58,237,0.88) 100%)',
    pillClass: 'bg-gradient-to-r from-rose-950/85 via-amber-950/80 to-violet-950/85 border-amber-200/90 text-amber-50',
  },
} as const;

const ROMAN_NUMERALS = [
  'XII',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
] as const;

// Gentle arch angle & vertical curve per 5-card row for desktop fan layout
const ARCH_ROTATIONS = [-6, -3, 0, 3, 6] as const;
const ARCH_OFFSETS_Y = [14, 4, 0, 4, 14] as const;

export const GachaRevealModal: React.FC<GachaRevealModalProps> = ({
  summary,
  banner,
  bannerIndex = 0,
  featuredSkins = [],
  bannerTitle = 'Ước Nguyện Ánh Sao',
  onClose,
}) => {
  const [phase, setPhase] = useState<RevealPhase>('ticket');
  const [stubTorn, setStubTorn] = useState(false);
  const [flashBurst, setFlashBurst] = useState(false);
  const [skinSpotIdx, setSkinSpotIdx] = useState(0);
  const [revealedCount, setRevealedCount] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const bannerTheme = useMemo(
    () => resolveBannerTicketTheme(banner, bannerIndex),
    [banner, bannerIndex]
  );

  const skinPulls = useMemo(
    () => (summary ? summary.pulls.filter((p) => Boolean(p.skinUnlocked)) : []),
    [summary]
  );

  const ticketMedallions = useMemo(() => {
    if (featuredSkins.length === 0) return DEFAULT_MEDALLIONS;
    const list = featuredSkins.slice(0, 4).map((s) => ({
      name: s.character || s.name,
      imageUrl: s.imageUrl,
    }));
    while (list.length < 4) {
      list.push(DEFAULT_MEDALLIONS[list.length % DEFAULT_MEDALLIONS.length]);
    }
    return list;
  }, [featuredSkins]);

  // Reset stage progression whenever a new summary starts
  useEffect(() => {
    if (!summary) return;
    setPhase(summary.isCrystalMode ? 'crystal_meteor' : 'ticket');
    setStubTorn(false);
    setFlashBurst(false);
    setSkinSpotIdx(0);
    setRevealedCount(0);
  }, [summary]);

  // Stage 1 ('ticket') auto-tear into Stage 2 ('flight' -> Roman Clock)
  useEffect(() => {
    if (!summary || phase !== 'ticket') return;
    const tearTimer = window.setTimeout(() => {
      setStubTorn(true);
      playTicketTear();
    }, 1050);
    const flightTimer = window.setTimeout(() => {
      setPhase('flight');
      playClockStrike(summary.highestRarity, summary.hasSkinDrop);
    }, 1480);
    return () => {
      window.clearTimeout(tearTimer);
      window.clearTimeout(flightTimer);
    };
  }, [summary, phase]);

  // Stage 2 ('flight') Roman Clock sweep & starburst burst into Stage 3 ('skin_spotlight' or 'revealed')
  useEffect(() => {
    if (!summary || phase !== 'flight') return;
    const flashTimer = window.setTimeout(() => {
      setFlashBurst(true);
    }, 1000);
    const nextTimer = window.setTimeout(() => {
      if (skinPulls.length > 0) {
        setPhase('skin_spotlight');
        playSkinJackpotReveal();
      } else {
        setPhase('revealed');
        playTierReveal(summary.highestRarity, false);
      }
    }, 1520);
    return () => {
      window.clearTimeout(flashTimer);
      window.clearTimeout(nextTimer);
    };
  }, [summary, phase, skinPulls.length]);

  // Stage 1B ('crystal_meteor') wordless diagonal shooting-star color-shift animation
  useEffect(() => {
    if (!summary || phase !== 'crystal_meteor') return;
    playClockStrike(summary.highestRarity, summary.hasSkinDrop);
    const nextTimer = window.setTimeout(() => {
      if (skinPulls.length > 0) {
        setPhase('skin_spotlight');
        playSkinJackpotReveal();
      } else {
        setPhase('revealed');
        playTierReveal(summary.highestRarity, false);
      }
    }, 2250);
    return () => {
      window.clearTimeout(nextTimer);
    };
  }, [summary, phase, skinPulls.length]);

  // Staggered card flip once inside 'revealed'
  useEffect(() => {
    if (!summary || phase !== 'revealed') return;
    if (summary.pulls.length === 1 && revealedCount === 0) {
      setRevealedCount(1);
      return;
    }
    if (revealedCount >= summary.pulls.length) return;
    const t = window.setTimeout(() => {
      setRevealedCount((prev) => prev + 1);
      if (summary.pulls.length > 1) playCardFlip();
    }, 65);
    return () => window.clearTimeout(t);
  }, [summary, phase, revealedCount]);

  // Canvas particle sparkles & starburst VFX
  useEffect(() => {
    if (!summary || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    if (phase === 'crystal_meteor') {
      const startTime = performance.now();
      const durationMs = 2150;
      const hasGem = (summary.crystalGemsEarned ?? 0) > 0;
      const hasChest = (summary.characterChestsEarned ?? 0) > 0;
      const targetTier: 3 | 4 | 5 =
        hasGem || hasChest || summary.highestRarity === 5
          ? 5
          : summary.highestRarity === 4
            ? 4
            : 3;

      const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
      const mixHex = (
        c1: [number, number, number],
        c2: [number, number, number],
        t: number
      ) =>
        `rgb(${Math.round(lerp(c1[0], c2[0], t))}, ${Math.round(lerp(c1[1], c2[1], t))}, ${Math.round(lerp(c1[2], c2[2], t))})`;

      const rgbSky: [number, number, number] = [56, 189, 248];
      const rgbIce: [number, number, number] = [224, 242, 254];
      const rgbViolet: [number, number, number] = [168, 85, 247];
      const rgbMagenta: [number, number, number] = [232, 121, 249];
      const rgbGold: [number, number, number] = [253, 224, 71];
      const rgbCyan: [number, number, number] = [103, 232, 249];

      // Ambient twinkling night stars
      const bgStars = Array.from({ length: 68 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.random() * 1.8,
        twinkleOffset: Math.random() * Math.PI * 2,
      }));

      // 6 diagonal shooting stars descending top-right -> bottom-left
      const meteors = [
        { delay: 0.0, dur: 0.72, startX: 0.86, startY: -0.06, dx: -0.62, dy: 0.92, main: true, width: 5.5 },
        { delay: 0.08, dur: 0.62, startX: 0.62, startY: -0.08, dx: -0.56, dy: 0.88, main: false, width: 3.4 },
        { delay: 0.14, dur: 0.66, startX: 1.02, startY: 0.08, dx: -0.64, dy: 0.84, main: false, width: 3.8 },
        { delay: 0.22, dur: 0.56, startX: 0.75, startY: -0.1, dx: -0.58, dy: 0.86, main: false, width: 2.8 },
        { delay: 0.28, dur: 0.64, startX: 0.96, startY: 0.22, dx: -0.62, dy: 0.8, main: false, width: 3.0 },
        { delay: 0.36, dur: 0.55, startX: 0.52, startY: -0.06, dx: -0.54, dy: 0.85, main: false, width: 2.4 },
      ];

      interface Spark {
        x: number;
        y: number;
        vx: number;
        vy: number;
        life: number;
        maxLife: number;
        size: number;
        color: string;
      }
      const sparks: Spark[] = [];

      const getShiftColor = (p: number, meteorIdx: number): string => {
        if (targetTier === 3) {
          return mixHex(rgbIce, rgbSky, Math.min(1, p * 1.15));
        }
        if (targetTier === 4) {
          if (p < 0.38) return mixHex(rgbSky, rgbViolet, p / 0.38);
          return mixHex(rgbViolet, rgbMagenta, Math.min(1, (p - 0.38) / 0.62));
        }
        // 5★ / Gem / Chest: sky-violet -> blazing prismatic cyan-magenta-gold
        if (p < 0.3) return mixHex(rgbSky, rgbViolet, p / 0.3);
        if (p < 0.62) {
          const localT = (p - 0.3) / 0.32;
          return meteorIdx % 2 === 0
            ? mixHex(rgbViolet, rgbMagenta, localT)
            : mixHex(rgbViolet, rgbCyan, localT);
        }
        const localT = Math.min(1, (p - 0.62) / 0.38);
        return meteorIdx % 3 === 0
          ? mixHex(rgbMagenta, rgbGold, localT)
          : meteorIdx % 3 === 1
            ? mixHex(rgbCyan, rgbGold, localT)
            : mixHex(rgbMagenta, rgbCyan, localT);
      };

      const drawMeteorTick = (now: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const globalT = Math.min(1, (now - startTime) / durationMs);

        // Deep cosmic indigo-violet sky
        const sky = ctx.createLinearGradient(0, 0, w, h);
        sky.addColorStop(0, '#050816');
        sky.addColorStop(0.55, '#111033');
        sky.addColorStop(1, '#23164A');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Subtle drifting nebula wash keyed to color-shift progress
        const nebulaAlpha = Math.sin(globalT * Math.PI) * (targetTier === 5 ? 0.36 : 0.24);
        const nebColor =
          targetTier === 5 && globalT > 0.45
            ? `rgba(232, 121, 249, ${nebulaAlpha})`
            : targetTier === 4 && globalT > 0.35
              ? `rgba(168, 85, 247, ${nebulaAlpha})`
              : `rgba(56, 189, 248, ${nebulaAlpha})`;
        const neb = ctx.createRadialGradient(w * 0.46, h * 0.56, 10, w * 0.46, h * 0.56, Math.max(w, h) * 0.65);
        neb.addColorStop(0, nebColor);
        neb.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, w, h);

        // Twinkling starfield
        for (const s of bgStars) {
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.004 + s.twinkleOffset));
          ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Meteors
        meteors.forEach((m, idx) => {
          const local = (globalT - m.delay) / m.dur;
          if (local <= 0 || local > 1.25) return;
          const clamped = Math.min(1, local);
          const eased = 1 - Math.pow(1 - clamped, 1.35);

          const headX = (m.startX + m.dx * eased) * w;
          const headY = (m.startY + m.dy * eased) * h;
          const tailLen = m.main ? 0.36 : 0.26;
          const tailEased = Math.max(0, eased - tailLen);
          const tailX = (m.startX + m.dx * tailEased) * w;
          const tailY = (m.startY + m.dy * tailEased) * h;

          const headCol = getShiftColor(globalT, idx);
          const midCol = getShiftColor(Math.max(0, globalT - 0.18), idx);
          const fadeOut = local > 1 ? Math.max(0, 1 - (local - 1) / 0.25) : 1;

          // Tapered luminous trail
          ctx.save();
          ctx.globalAlpha = fadeOut;
          ctx.globalCompositeOperation = 'lighter';
          const grad = ctx.createLinearGradient(tailX, tailY, headX, headY);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(0.5, midCol);
          grad.addColorStop(0.92, headCol);
          grad.addColorStop(1, '#FFFFFF');

          ctx.strokeStyle = grad;
          ctx.lineCap = 'round';
          ctx.lineWidth = m.width * 3.1;
          ctx.globalAlpha = fadeOut * 0.28;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(headX, headY);
          ctx.stroke();

          ctx.lineWidth = m.width * 1.15;
          ctx.globalAlpha = fadeOut * 0.95;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(headX, headY);
          ctx.stroke();

          // Glowing meteor head + 4-point starflare
          const halo = ctx.createRadialGradient(headX, headY, 1, headX, headY, m.width * 7.5);
          halo.addColorStop(0, '#FFFFFF');
          halo.addColorStop(0.28, headCol);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(headX, headY, m.width * 7.5, 0, Math.PI * 2);
          ctx.fill();

          const flare = m.width * (m.main ? 4.2 : 2.8);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(headX, headY - flare);
          ctx.lineTo(headX + flare * 0.18, headY - flare * 0.18);
          ctx.lineTo(headX + flare, headY);
          ctx.lineTo(headX + flare * 0.18, headY + flare * 0.18);
          ctx.lineTo(headX, headY + flare);
          ctx.lineTo(headX - flare * 0.18, headY + flare * 0.18);
          ctx.lineTo(headX - flare, headY);
          ctx.lineTo(headX - flare * 0.18, headY - flare * 0.18);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Spawn trailing stardust sparks
          if (local < 0.98 && sparks.length < 180) {
            sparks.push({
              x: headX + (Math.random() - 0.5) * 10,
              y: headY + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.5) * 1.4,
              life: 0,
              maxLife: 24 + Math.random() * 20,
              size: 1.5 + Math.random() * 2.8,
              color: Math.random() > 0.4 ? headCol : '#FFFFFF',
            });
          }
        });

        // Update & draw sparks
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const sp = sparks[i];
          sp.life += 1;
          sp.x += sp.vx;
          sp.y += sp.vy;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          const a = 1 - sp.life / sp.maxLife;
          ctx.globalAlpha = a * 0.9;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Final radiant flash burst (wordless color climax)
        if (globalT > 0.68) {
          const flashT = (globalT - 0.68) / 0.32;
          const burstAlpha = Math.sin(flashT * Math.PI * 0.72) * (targetTier === 5 ? 0.92 : targetTier === 4 ? 0.68 : 0.48);
          const burstGrad = ctx.createRadialGradient(
            w * 0.28,
            h * 0.82,
            0,
            w * 0.28,
            h * 0.82,
            Math.max(w, h) * (0.25 + flashT * 0.95)
          );
          if (targetTier === 5) {
            burstGrad.addColorStop(0, `rgba(255,255,255,${burstAlpha})`);
            burstGrad.addColorStop(0.28, `rgba(253,224,71,${burstAlpha * 0.82})`);
            burstGrad.addColorStop(0.58, `rgba(232,121,249,${burstAlpha * 0.6})`);
            burstGrad.addColorStop(1, 'rgba(56,189,248,0)');
          } else if (targetTier === 4) {
            burstGrad.addColorStop(0, `rgba(255,255,255,${burstAlpha})`);
            burstGrad.addColorStop(0.35, `rgba(232,121,249,${burstAlpha * 0.72})`);
            burstGrad.addColorStop(0.7, `rgba(168,85,247,${burstAlpha * 0.45})`);
            burstGrad.addColorStop(1, 'rgba(15,23,42,0)');
          } else {
            burstGrad.addColorStop(0, `rgba(255,255,255,${burstAlpha})`);
            burstGrad.addColorStop(0.45, `rgba(125,211,252,${burstAlpha * 0.58})`);
            burstGrad.addColorStop(1, 'rgba(15,23,42,0)');
          }
          ctx.fillStyle = burstGrad;
          ctx.fillRect(0, 0, w, h);
        }

        if (globalT < 1) {
          animId = window.requestAnimationFrame(drawMeteorTick);
        }
      };

      animId = window.requestAnimationFrame(drawMeteorTick);
      return () => window.cancelAnimationFrame(animId);
    }

    const colors =
      phase === 'ticket'
        ? [bannerTheme.fromHex, bannerTheme.viaHex, bannerTheme.toHex, '#FFFFFF']
        : summary.hasSkinDrop
          ? SKIN_JACKPOT_STYLE.particleColors
          : RARITY_STYLES[summary.highestRarity].particleColors;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const count =
      phase === 'ticket'
        ? 44
        : summary.hasSkinDrop
          ? 125
          : summary.highestRarity === 5
            ? 95
            : summary.highestRarity === 4
              ? 60
              : 36;

    const particles = Array.from({ length: count }, (_, idx) => {
      const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.35;
      const speed =
        phase === 'ticket'
          ? 0.6 + Math.random() * 2.1
          : 1.5 + Math.random() * (summary.hasSkinDrop || summary.highestRarity === 5 ? 7.2 : 4.5);
      return {
        x: phase === 'ticket' ? Math.random() * window.innerWidth : cx,
        y: phase === 'ticket' ? Math.random() * window.innerHeight : cy,
        vx: phase === 'ticket' ? (Math.random() - 0.5) * 0.9 : Math.cos(angle) * speed,
        vy: phase === 'ticket' ? -0.4 - Math.random() * 1.1 : Math.sin(angle) * speed,
        size: 2 + Math.random() * (summary.hasSkinDrop || summary.highestRarity === 5 ? 5.2 : 3.5),
        alpha: 0.95,
        color: colors[idx % colors.length],
        isStar: idx % 3 === 0,
      };
    });

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (phase !== 'ticket') {
          p.vx *= 0.985;
          p.vy *= 0.985;
        }
        p.alpha *= phase === 'ticket' ? 0.992 : 0.979;
        if (p.alpha > 0.03) {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          if (p.isStar) {
            ctx.translate(p.x, p.y);
            ctx.beginPath();
            ctx.moveTo(0, -p.size * 1.6);
            ctx.lineTo(p.size * 0.45, -p.size * 0.45);
            ctx.lineTo(p.size * 1.6, 0);
            ctx.lineTo(p.size * 0.45, p.size * 0.45);
            ctx.lineTo(0, p.size * 1.6);
            ctx.lineTo(-p.size * 0.45, p.size * 0.45);
            ctx.lineTo(-p.size * 1.6, 0);
            ctx.lineTo(-p.size * 0.45, -p.size * 0.45);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, [summary, phase, bannerTheme]);

  if (!summary) return null;

  const isSkinDropSummary = summary.hasSkinDrop;
  const isSingle = summary.pulls.length === 1;
  const currentSkinSpot = skinPulls[skinSpotIdx];

  const handleTearNow = () => {
    if (phase !== 'ticket' || stubTorn) return;
    setStubTorn(true);
    playTicketTear();
    window.setTimeout(() => {
      setPhase('flight');
      playClockStrike(summary.highestRarity, summary.hasSkinDrop);
    }, 340);
  };

  const handleAdvanceSpotlight = () => {
    if (skinSpotIdx + 1 < skinPulls.length) {
      setSkinSpotIdx((i) => i + 1);
      playSkinJackpotReveal();
    } else {
      setPhase('revealed');
      playTierReveal(summary.highestRarity, isSkinDropSummary);
    }
  };

  const handleSkipAll = () => {
    if (phase !== 'revealed') {
      setPhase('revealed');
      playTierReveal(summary.highestRarity, isSkinDropSummary);
    }
    setRevealedCount(summary.pulls.length);
  };

  const clockTierTheme = isSkinDropSummary
    ? CLOCK_TIER_THEMES.skin
    : CLOCK_TIER_THEMES[summary.highestRarity];

  const skyBackdropGradient = isSkinDropSummary
    ? 'bg-gradient-to-b from-sky-400 via-fuchsia-400 to-rose-300'
    : summary.highestRarity === 5
      ? 'bg-gradient-to-b from-sky-400 via-amber-200 to-orange-300'
      : summary.highestRarity === 4
        ? 'bg-gradient-to-b from-sky-400 via-indigo-400 to-purple-500'
        : 'bg-gradient-to-b from-sky-300 via-sky-400 to-indigo-400';

  const modalBackgroundStyle =
    phase === 'ticket'
      ? {
          background: `linear-gradient(180deg, ${bannerTheme.skyTopHex} 0%, ${bannerTheme.skyMidHex} 52%, ${bannerTheme.skyBottomHex} 100%)`,
        }
      : undefined;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden p-3 sm:p-5 ${
        phase === 'crystal_meteor'
          ? 'bg-[#050816]'
          : phase === 'revealed'
            ? 'bg-gradient-to-b from-[#6FA6DF] via-[#92B9EC] to-[#D8C7F0]'
            : phase === 'ticket'
              ? ''
              : `${skyBackdropGradient}`
      }`}
      style={modalBackgroundStyle}
      role="dialog"
      aria-modal="true"
      aria-label="Hiệu ứng và Kết quả Gacha"
      data-testid="gacha-reveal-modal"
      data-gacha-phase={phase}
      data-banner-theme={bannerTheme.id}
      data-skin-drop={isSkinDropSummary ? 'true' : 'false'}
    >
      {/* Dreamy Sky Background Decor & Clouds (hidden during wordless Crystal meteor cutscene) */}
      {phase !== 'crystal_meteor' && (
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Pastel Rainbow Arch */}
        <svg
          viewBox="0 0 1200 600"
          className="absolute inset-x-0 top-0 w-full h-auto opacity-65"
          preserveAspectRatio="xMidYMin slice"
        >
          <defs>
            <linearGradient id="gachaRainbowArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.15" />
              <stop offset="25%" stopColor="#FB7185" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#C084FC" stopOpacity="0.48" />
              <stop offset="75%" stopColor="#38BDF8" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#A7F3D0" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            d="M 80 560 Q 600 -40 1120 560"
            fill="none"
            stroke="url(#gachaRainbowArc)"
            strokeWidth="58"
            strokeLinecap="round"
          />
          <path
            d="M 140 560 Q 600 35 1060 560"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.3"
            strokeWidth="18"
            strokeLinecap="round"
          />
        </svg>

        {/* Billowing Foreground Clouds at Bottom */}
        <div className="absolute -bottom-8 inset-x-0 h-44 flex items-end justify-center opacity-90 animate-gacha-cloud-drift">
          <svg viewBox="0 0 1440 220" className="w-full h-full" preserveAspectRatio="none">
            <path
              d="M0,180 C120,90 250,115 360,145 C470,65 620,85 720,130 C830,55 990,75 1100,135 C1210,85 1340,95 1440,150 L1440,220 L0,220 Z"
              fill="#F8FAFC"
              fillOpacity="0.72"
            />
            <path
              d="M0,200 C160,135 300,145 450,175 C600,115 760,135 900,170 C1060,115 1260,125 1440,180 L1440,220 L0,220 Z"
              fill="#FFFFFF"
              fillOpacity="0.9"
            />
          </svg>
        </div>
      </div>
      )}

      {/* Live Canvas Sparkle Particles & Crystal Meteor Shower */}
      <canvas
        ref={canvasRef}
        data-testid={phase === 'crystal_meteor' ? 'crystal-meteor-canvas' : 'gacha-fx-canvas'}
        className="pointer-events-none fixed inset-0 w-full h-full"
      />

      {/* Top-Right Always-Accessible Skip Button during Cutscene Stages */}
      {phase !== 'revealed' && (
        <button
          type="button"
          onClick={handleSkipAll}
          data-testid="gacha-skip-btn"
          className="fixed top-4 right-4 sm:top-6 sm:right-6 z-40 inline-flex items-center gap-1.5 rounded-full bg-slate-950/55 hover:bg-slate-950/80 backdrop-blur-md border border-white/40 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-lg transition-colors whitespace-nowrap"
        >
          <span>Bỏ qua</span>
          <FastForward className="w-4 h-4" />
        </button>
      )}

      {/* STAGE 1: BANNER-THEMED PERFORATED INVITATION TICKET */}
      {phase === 'ticket' && (
        <div className="relative z-20 flex flex-col items-center justify-center w-full max-w-2xl py-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-slate-950/60 backdrop-blur-md border border-white/40 px-4 py-1.5 text-xs font-bold text-white shadow-lg">
            <Ticket className="w-4 h-4 text-amber-300" />
            <span>Thiệp Mời Triệu Hồi · {bannerTitle}</span>
          </div>

          <button
            type="button"
            onClick={handleTearNow}
            aria-label="Chạm vào vé gacha để triệu hồi"
            data-testid="gacha-ticket-card"
            className="group relative w-[min(92vw,640px)] text-left cursor-pointer focus:outline-none animate-gacha-ticket-enter"
          >
            {/* Radiant Outer Halo keyed to Banner Color */}
            <div
              className="absolute -inset-4 rounded-3xl blur-2xl opacity-75 pointer-events-none"
              style={{
                background: bannerTheme.glowRgba,
              }}
            />

            {/* Main Ticket + Detachable Right Stub */}
            <div className="relative flex items-stretch drop-shadow-[0_24px_38px_rgba(15,23,42,0.45)]">
              {/* Left Scalloped Ticket Body */}
              <div
                className="relative flex-1 rounded-l-3xl p-2.5 sm:p-3.5 border-2 overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${bannerTheme.fromHex} 0%, ${bannerTheme.viaHex} 52%, ${bannerTheme.toHex} 100%)`,
                  borderColor: bannerTheme.borderHex,
                }}
              >
                {/* Sweeping Holographic Shimmer */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-gacha-shimmer" />

                {/* Inner Cream Scalloped Card Window */}
                <div className="relative rounded-2xl bg-[#FFFDF8] border-2 border-amber-300/90 px-3.5 py-4 sm:px-5 sm:py-5 shadow-inner">
                  {/* Top Banner Strip */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-amber-200/80">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Ticket className="w-4 h-4 shrink-0" style={{ color: bannerTheme.sealBgHex }} />
                      <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-800 truncate">
                        {bannerTitle}
                      </span>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide border"
                      style={{
                        backgroundColor: bannerTheme.sealBgHex,
                        color: bannerTheme.sealTextHex,
                        borderColor: bannerTheme.borderHex,
                      }}
                    >
                      {bannerTheme.seal}
                    </span>
                  </div>

                  {/* 4 Circular Character / Skin Medallions */}
                  <div className="grid grid-cols-4 gap-2 sm:gap-3.5 py-4">
                    {ticketMedallions.map((med, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-1">
                        <div
                          className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full p-0.5 shadow-md"
                          style={{
                            background: `linear-gradient(180deg, ${bannerTheme.fromHex} 0%, ${bannerTheme.toHex} 100%)`,
                          }}
                        >
                          <div className="w-full h-full rounded-full overflow-hidden bg-white border-2 border-white">
                            <img
                              src={med.imageUrl}
                              alt={med.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-600 truncate max-w-full">
                          {med.name}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    className="flex items-center justify-between text-[10px] font-mono pt-1 border-t border-amber-100"
                    style={{ color: bannerTheme.accentTextHex }}
                  >
                    <span>
                      NO. 00
                      {summary.pulls.length === 10
                        ? '10'
                        : summary.pulls.length === 5
                          ? '05'
                          : '01'}
                    </span>
                    <span>CHẠM ĐỂ XÉ VÉ ▸</span>
                  </div>
                </div>
              </div>

              {/* Perforated Vertical Tear Seam */}
              <div className="relative w-3 bg-amber-100/95 flex flex-col items-center justify-between py-1 border-y-2 border-amber-200">
                <div className="w-3 h-2 rounded-b-full bg-slate-900/35 -mt-1.5" />
                <div className="flex-1 border-l-2 border-dashed border-amber-500/75 my-1" />
                <div className="w-3 h-2 rounded-t-full bg-slate-900/35 -mb-1.5" />
              </div>

              {/* Right Detachable Filigree Stub */}
              <div
                className={`relative w-24 sm:w-32 rounded-r-3xl p-2 sm:p-2.5 border-2 border-l-0 flex flex-col items-center justify-center text-center overflow-hidden ${
                  stubTorn ? 'animate-gacha-stub-tear' : ''
                }`}
                style={{
                  background: `linear-gradient(180deg, ${bannerTheme.fromHex} 0%, ${bannerTheme.viaHex} 52%, ${bannerTheme.toHex} 100%)`,
                  borderColor: bannerTheme.borderHex,
                }}
              >
                <div className="w-full h-full rounded-xl bg-slate-950/20 backdrop-blur-xs border border-white/45 flex flex-col items-center justify-center p-2 gap-1.5">
                  <Clock className="w-7 h-7 text-white drop-shadow" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-white drop-shadow">
                    {summary.pulls.length === 10
                      ? '×10 ROLL'
                      : summary.pulls.length === 5
                        ? '×5 ROLL'
                        : '×1 ROLL'}
                  </span>
                  <span className="text-[9px] font-semibold text-white/95">
                    Mở Khóa
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* STAGE 2: SPINNING ROMAN NUMERAL CLOCK ILLUMINATED BY ITEM TIER */}
      {phase === 'flight' && (
        <div
          data-testid="gacha-roman-clock"
          className="relative z-20 flex flex-col items-center justify-center w-full max-w-3xl py-10 text-center select-none"
        >
          {/* Radiant Tier-Colored Backlight Aura */}
          <div
            className="pointer-events-none absolute w-[360px] h-[360px] sm:w-[440px] sm:h-[440px] rounded-full blur-3xl animate-gacha-clock-ignite"
            style={{ background: clockTierTheme.glowRgba }}
          />

          {/* Ornate Spinning Roman Clock Assembly */}
          <div
            className={`relative w-72 h-72 sm:w-[340px] sm:h-[340px] flex items-center justify-center animate-gacha-clock-ignite ${
              isSkinDropSummary ? 'animate-gacha-prism' : ''
            }`}
          >
            {/* Outer Spinning Astrolabe Filigree Ring (CW) */}
            <svg
              viewBox="0 0 280 280"
              className="absolute inset-0 w-full h-full animate-gacha-clock-cw drop-shadow-[0_0_24px_rgba(255,255,255,0.45)]"
            >
              <circle
                cx="140"
                cy="140"
                r="132"
                fill="none"
                stroke={clockTierTheme.ringHex}
                strokeWidth="2.5"
                strokeDasharray="10 6"
                strokeOpacity="0.85"
              />
              <circle
                cx="140"
                cy="140"
                r="122"
                fill="none"
                stroke={clockTierTheme.secondaryHex}
                strokeWidth="1.5"
                strokeOpacity="0.7"
              />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <g key={deg} transform={`rotate(${deg} 140 140)`}>
                  <polygon
                    points="140,4 143.5,12 140,17 136.5,12"
                    fill={clockTierTheme.numeralHex}
                    opacity="0.92"
                  />
                </g>
              ))}
            </svg>

            {/* Counter-Spinning Inner Gear Ring (CCW) */}
            <svg
              viewBox="0 0 280 280"
              className="absolute inset-0 w-full h-full animate-gacha-clock-ccw"
            >
              <circle
                cx="140"
                cy="140"
                r="76"
                fill="none"
                stroke={clockTierTheme.ringHex}
                strokeWidth="2.2"
                strokeDasharray="6 4"
                strokeOpacity="0.88"
              />
              <polygon
                points="140,68 158,122 212,140 158,158 140,212 122,158 68,140 122,122"
                fill="none"
                stroke={clockTierTheme.secondaryHex}
                strokeWidth="1.4"
                strokeOpacity="0.58"
              />
            </svg>

            {/* Main Luminous Roman Numeral Dial & Sweeping Hands */}
            <div
              className="relative w-56 h-56 sm:w-64 sm:h-64 rounded-full border-2 border-white/80 shadow-2xl flex items-center justify-center"
              style={{
                background: clockTierTheme.dialGradient,
                boxShadow: `0 0 48px ${clockTierTheme.glowRgba}, inset 0 0 28px rgba(255,255,255,0.65)`,
              }}
            >
              <svg viewBox="0 0 240 240" className="w-full h-full">
                {/* Dark Translucent Celestial Face Backing for Crisp Numeral Contrast */}
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  fill="rgba(15, 23, 42, 0.56)"
                  stroke={clockTierTheme.ringHex}
                  strokeWidth="2.5"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="76"
                  fill="none"
                  stroke={clockTierTheme.secondaryHex}
                  strokeWidth="1.2"
                  strokeOpacity="0.65"
                />

                {/* 12 Roman Numerals around the Clock Dial */}
                {ROMAN_NUMERALS.map((roman, idx) => {
                  const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x = 120 + Math.cos(angleRad) * 92;
                  const y = 120 + Math.sin(angleRad) * 92;
                  return (
                    <g key={roman}>
                      <text
                        x={x}
                        y={y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={clockTierTheme.numeralHex}
                        fontSize="13.5"
                        fontWeight="800"
                        letterSpacing="0.5"
                        style={{
                          fontFamily: 'Playfair Display, Georgia, serif',
                          filter: `drop-shadow(0 0 6px ${clockTierTheme.ringHex})`,
                        }}
                      >
                        {roman}
                      </text>
                    </g>
                  );
                })}

                {/* Sweeping Hour Hand */}
                <g
                  style={{ transformOrigin: '120px 120px' }}
                  className="animate-gacha-hand-hour"
                >
                  <polygon
                    points="120,64 125,120 120,130 115,120"
                    fill={clockTierTheme.handHex}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                </g>

                {/* Sweeping Minute Hand */}
                <g
                  style={{ transformOrigin: '120px 120px' }}
                  className="animate-gacha-hand-minute"
                >
                  <polygon
                    points="120,38 123.5,120 120,134 116.5,120"
                    fill="#FFFFFF"
                    stroke={clockTierTheme.ringHex}
                    strokeWidth="1.2"
                  />
                </g>

                {/* Glowing Center Gemstone Hub */}
                <circle
                  cx="120"
                  cy="120"
                  r="11"
                  fill={clockTierTheme.ringHex}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <circle cx="120" cy="120" r="4.5" fill="#FFFFFF" />
              </svg>
            </div>

            {/* Radiant Starburst Flash at End of Clock Sweep */}
            {flashBurst && (
              <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center">
                <div
                  className="w-80 h-80 rounded-full animate-gacha-starburst-flash"
                  style={{
                    background: isSkinDropSummary
                      ? 'radial-gradient(circle, #FFFFFF 12%, #FDE047 38%, #F472B6 65%, rgba(56,189,248,0) 85%)'
                      : summary.highestRarity === 5
                        ? 'radial-gradient(circle, #FFFFFF 16%, #FDE047 45%, #F59E0B 70%, rgba(245,158,11,0) 85%)'
                        : summary.highestRarity === 4
                          ? 'radial-gradient(circle, #FFFFFF 16%, #E879F9 48%, #9333EA 72%, rgba(147,51,234,0) 85%)'
                          : 'radial-gradient(circle, #FFFFFF 18%, #A5F3FC 50%, rgba(255,255,255,0) 80%)',
                  }}
                />
              </div>
            )}
          </div>

          <p
            className={`mt-6 inline-flex items-center gap-2 rounded-full backdrop-blur-md border px-5 py-1.5 font-display text-lg sm:text-xl font-bold shadow-xl ${clockTierTheme.pillClass}`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {isSkinDropSummary
                ? 'Ánh Sắc Đặc Biệt'
                : summary.highestRarity === 5
                  ? '5★ Hoàng Kim'
                  : summary.highestRarity === 4
                    ? '4★ Tử Tinh'
                    : '3★ Băng Lam'}
            </span>
          </p>
        </div>
      )}

      {/* STAGE 3A: DISTINCT NỔ SKIN SPOTLIGHT CREST SHOWCASE (Video 00:06 frame_26) */}
      {phase === 'skin_spotlight' && currentSkinSpot?.skinUnlocked && (
        <div
          data-testid="skin-jackpot-spotlight"
          className="relative z-30 flex flex-col items-center justify-center w-full max-w-xl py-4 animate-gacha-skin-crest"
        >
          {/* Behind-frame Spinning Radiant Halo */}
          <div className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-rose-300/40 via-amber-200/55 to-sky-300/45 blur-3xl animate-pulse" />

          {/* Ornate Gilded Scalloped Crest Card */}
          <div className="relative w-full max-w-md rounded-[2rem] bg-gradient-to-b from-amber-300 via-yellow-200 to-amber-400 p-2 sm:p-2.5 shadow-[0_24px_60px_rgba(15,23,42,0.5)] border-2 border-amber-100">
            {/* Top Crown Ornament */}
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600 border-2 border-amber-100 px-4 py-1 text-xs font-extrabold text-white shadow-lg whitespace-nowrap">
              <Crown className="w-3.5 h-3.5 text-amber-200" />
              <span>
                {currentSkinSpot.isDuplicateSkin
                  ? summary.isCrystalMode || currentSkinSpot.crystalShardsEarned
                    ? `TRÙNG SKIN · +${currentSkinSpot.crystalShardsEarned || 100} CRYSTAL SHARDS`
                    : `TRÙNG SKIN · +${currentSkinSpot.pointsEarned} HUY HIỆU`
                  : 'TRANG PHỤC MỚI'}
              </span>
            </div>

            <div className="rounded-[1.6rem] bg-[#FFFDF7] border-2 border-amber-300/90 px-5 pt-7 pb-5 text-center space-y-3.5">
              {/* Stars & Rarity Label */}
              <div className="flex items-center justify-center gap-1 text-amber-500">
                {Array.from({ length: currentSkinSpot.rarity }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>

              {/* Framed Skin Portrait */}
              <div className="relative mx-auto w-full aspect-[4/3] rounded-2xl overflow-hidden border-2 border-amber-300 bg-gradient-to-b from-amber-50 to-white shadow-inner">
                <img
                  src={
                    currentSkinSpot.skinUnlocked.splashUrl ||
                    currentSkinSpot.skinUnlocked.imageUrl
                  }
                  alt={currentSkinSpot.skinUnlocked.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-2"
                />
                {currentSkinSpot.isDuplicateSkin && (
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-slate-900/85 text-amber-200 border border-amber-300/60 px-2.5 py-0.5 text-[11px] font-bold">
                    ĐÃ SỞ HỮU
                  </span>
                )}
              </div>

              {/* Character & Skin Name */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                  {currentSkinSpot.skinUnlocked.character} · {currentSkinSpot.skinUnlocked.theme}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
                  {currentSkinSpot.skinUnlocked.name}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {currentSkinSpot.skinUnlocked.effectSummary || currentSkinSpot.sublabel}
                </p>
              </div>

              {/* Bonus Badge or Shards Conversion Pill */}
              {summary.isCrystalMode || currentSkinSpot.crystalShardsEarned ? (
                <div className="inline-flex items-center gap-2 rounded-xl bg-purple-100/90 border border-purple-300 px-3.5 py-1.5 text-xs font-bold text-purple-950">
                  <CutoutImage
                    src={CRYSTAL_SHARDS_ICON}
                    alt=""
                    autoCrop
                    maxDimension={120}
                    className="w-4 h-4 object-contain"
                  />
                  <span>
                    {currentSkinSpot.isDuplicateSkin
                      ? `Quy đổi +${currentSkinSpot.crystalShardsEarned || 100} Crystal Shards`
                      : 'Skin Pool Banner Crystal'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-amber-100/90 border border-amber-300 px-3.5 py-1.5 text-xs font-bold text-amber-950">
                  <img
                    src="/assets/icons/gacha_badge.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                  <span>Nhận +{currentSkinSpot.pointsEarned} Huy Hiệu Gacha</span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleAdvanceSpotlight}
                  data-testid="skin-spotlight-continue-btn"
                  className="w-full rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:from-amber-300 hover:to-yellow-200 border border-amber-500/40 py-2.5 px-4 text-sm font-extrabold text-slate-950 shadow-md transition-all cursor-pointer"
                >
                  {skinSpotIdx + 1 < skinPulls.length
                    ? `Xem Skin tiếp theo (${skinSpotIdx + 2}/${skinPulls.length}) ▸`
                    : 'Chạm để xem toàn bộ kết quả ▸'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3B: ARCHED FAN CARD GALLERY (Video 00:00 frame_02 inspiration) */}
      {phase === 'revealed' && (
        <div className="relative z-20 w-full max-w-5xl rounded-3xl bg-slate-950/78 backdrop-blur-xl border border-white/25 p-4 sm:p-6 md:p-7 text-white shadow-2xl my-auto">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {summary.isCrystalMode
                  ? [
                      (summary.crystalGemsEarned ?? 0) > 0
                        ? `+${summary.crystalGemsEarned} Đá Quý Crystal`
                        : null,
                      (summary.characterChestsEarned ?? 0) > 0
                        ? `+${summary.characterChestsEarned} Rương Nhân Vật Tự Chọn`
                        : null,
                      summary.newSkinsUnlocked.length > 0
                        ? `+${summary.newSkinsUnlocked.length} Skin 4★ Mới`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Kết Quả Gacha Trang Phục Crystal Vĩnh Viễn'
                  : `Tổng điểm nhận được: +${summary.totalPointsEarned} Huy Hiệu Gacha`}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                {summary.isCrystalMode && (summary.crystalGemsEarned ?? 0) > 0
                  ? 'Đá Quý Crystal'
                  : summary.isCrystalMode && (summary.characterChestsEarned ?? 0) > 0
                    ? 'Rương Nhân Vật Tự Chọn'
                    : isSkinDropSummary
                      ? 'Trang Phục Mới'
                      : summary.highestRarity === 5
                        ? 'Kết Quả 5★'
                        : summary.highestRarity === 4
                          ? 'Kết Quả 4★'
                          : 'Kết Quả Triệu Hồi'}
              </h3>
            </div>

            <div className="flex items-center gap-2.5">
              {revealedCount < summary.pulls.length && (
                <button
                  type="button"
                  onClick={handleSkipAll}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <FastForward className="w-4 h-4" />
                  Mở tất cả
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                data-testid="gacha-confirm-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-2 text-xs sm:text-sm font-bold text-slate-950 shadow-lg transition-colors whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                Xác nhận
              </button>
            </div>
          </div>

          {summary.newSkinsUnlocked.length > 0 && (
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-rose-500/35 via-amber-400/30 to-violet-500/35 border border-amber-300/60 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-100 text-xs sm:text-sm font-bold">
                <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Đã mở khóa trang phục mới:{' '}
                  {summary.newSkinsUnlocked.map((s) => s.name).join(', ')}
                </span>
              </div>
            </div>
          )}

          {/* Responsive Card Grid (Clean 2-col Mobile, Gently Arched 5-card Rows Desktop) */}
          {isSingle ? (
            <div className="mt-6 flex justify-center">
              <PullCard
                item={summary.pulls[0]}
                shown={revealedCount >= 1}
                isSingle
                archIndex={2}
              />
            </div>
          ) : (
            <div className="mt-6 space-y-4 md:space-y-6 pb-2">
              {[0, 5].map((rowStart) => {
                const rowItems = summary.pulls.slice(rowStart, rowStart + 5);
                if (rowItems.length === 0) return null;
                return (
                  <div
                    key={rowStart}
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-3.5 items-stretch"
                  >
                    {rowItems.map((item, localIdx) => {
                      const globalIdx = rowStart + localIdx;
                      return (
                        <PullCard
                          key={item.id}
                          item={item}
                          shown={globalIdx < revealedCount}
                          isSingle={false}
                          archIndex={localIdx}
                        />
                      );
                    })}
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

const PullCard: React.FC<{
  item: GachaPullItem;
  shown: boolean;
  isSingle: boolean;
  archIndex: number;
}> = ({ item, shown, isSingle, archIndex }) => {
  const st = RARITY_STYLES[item.rarity];
  const isGem = Boolean(item.isCrystalGem);
  const isChest = Boolean(item.isCharacterChest);
  const isSkin = Boolean(item.isSkinDrop || item.skinUnlocked);
  const isShards = Boolean(item.crystalShardsEarned);
  const isMaterial = Boolean(item.isMaterialDrop);
  const archDeg = ARCH_ROTATIONS[archIndex % ARCH_ROTATIONS.length];
  const archY = ARCH_OFFSETS_Y[archIndex % ARCH_OFFSETS_Y.length];

  const topRightRewardLabel = isGem
    ? '+1 Đá Quý'
    : isChest
      ? 'Rương NV'
      : isShards
        ? `+${item.crystalShardsEarned} Shard`
        : isMaterial
          ? `×${item.materialAmount ?? 1}`
          : item.rewardCurrency && item.rewardAmount
            ? `+${item.rewardAmount} ${CURRENCY_META[item.rewardCurrency].shortName}`
            : isSkin && item.pointsEarned === 0
              ? `Skin ${item.rarity}★`
              : `+${item.pointsEarned}đ`;

  const archWrapperStyle = !isSingle
    ? ({
        '--arch-deg': `${archDeg}deg`,
        '--arch-y': `${archY}px`,
      } as React.CSSProperties)
    : undefined;

  const archWrapperClass = !isSingle
    ? 'md:transition-transform md:duration-300 md:[transform:translateY(var(--arch-y))_rotate(var(--arch-deg))] md:hover:!-translate-y-2 md:hover:!rotate-0'
    : '';

  if (!shown) {
    return (
      <div style={archWrapperStyle} className={archWrapperClass}>
        <div
          className={`${
            isSingle ? 'w-72 h-[370px]' : 'h-[232px]'
          } rounded-2xl border border-white/20 bg-slate-900/70 flex items-center justify-center`}
        >
          <Sparkles className="w-6 h-6 text-slate-400 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div style={archWrapperStyle} className={archWrapperClass}>
      <div
        className={`relative overflow-hidden rounded-2xl border-2 p-2.5 sm:p-3 flex flex-col justify-between animate-gacha-card ${
          isGem
            ? 'bg-gradient-to-b from-sky-50 via-indigo-50 to-purple-100 border-sky-400 ring-2 ring-indigo-400/75 shadow-[0_0_40px_rgba(56,189,248,0.68)]'
            : isChest
              ? 'bg-gradient-to-b from-purple-50 via-amber-50 to-indigo-100 border-amber-400 ring-2 ring-purple-400/75 shadow-[0_0_38px_rgba(168,85,247,0.58)]'
              : isShards
                ? 'bg-gradient-to-b from-purple-50 via-fuchsia-50 to-indigo-100 border-purple-400 ring-2 ring-purple-300/70 shadow-[0_0_35px_rgba(168,85,247,0.5)]'
                : isSkin
                  ? 'bg-gradient-to-b from-rose-50 via-amber-50 to-violet-100 border-amber-300 ring-2 ring-rose-400/75 shadow-[0_0_38px_rgba(244,114,182,0.62)]'
                  : isMaterial
                    ? 'bg-gradient-to-b from-slate-50 via-indigo-50/60 to-slate-100 border-indigo-300 shadow-sm'
                    : `${st.cardBg} ${st.cardBorder}`
        } ${isSingle ? 'w-72 h-[370px]' : 'h-[232px]'}`}
      >
        {(item.rarity >= 4 || isSkin || isGem || isChest || isShards) && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-gacha-shimmer" />
        )}

        <div className="flex items-center justify-between gap-1 z-10">
          <span
            className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold border ${
              isGem
                ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-sky-200'
                : isChest
                  ? 'bg-gradient-to-r from-purple-600 to-amber-500 text-white border-amber-200'
                  : isShards
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-500 text-white border-purple-200'
                    : isSkin
                      ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-violet-500 text-white border-amber-200'
                      : isMaterial
                        ? 'bg-slate-900 text-indigo-100 border-indigo-400'
                        : st.badgeBg
            }`}
          >
            {isGem ? (
              <Gem className="w-3 h-3 mr-0.5" />
            ) : isChest ? (
              <Gift className="w-3 h-3 mr-0.5" />
            ) : isShards ? (
              <Sparkles className="w-3 h-3 mr-0.5" />
            ) : (
              isSkin && <Crown className="w-3 h-3 mr-0.5" />
            )}
            {Array.from({ length: item.rarity }).map((_, i) => (
              <Star key={i} className="w-2.5 h-2.5 fill-current" />
            ))}
          </span>
          <span
            className={`text-[11px] font-mono font-bold tabular-nums ${
              isGem
                ? 'text-indigo-800'
                : isChest
                  ? 'text-purple-800'
                  : isShards
                    ? 'text-purple-800'
                    : isSkin
                      ? 'text-rose-700'
                      : isMaterial
                        ? 'text-indigo-900'
                        : st.textAccent
            }`}
          >
            {topRightRewardLabel}
          </span>
        </div>

        <div
          className={`relative my-1.5 rounded-xl overflow-hidden flex items-center justify-center ${
            isSkin
              ? 'bg-white border border-amber-300/80'
              : isGem || isShards
                ? 'bg-slate-950/70 border border-purple-300/50'
                : item.rarity === 5
                  ? 'bg-gradient-to-br from-amber-200/80 via-yellow-100 to-orange-100 border border-amber-300/70'
                  : item.rarity === 4
                    ? 'bg-gradient-to-br from-purple-200/75 via-fuchsia-100 to-indigo-100 border border-purple-300/60'
                    : 'bg-slate-900/8'
          } ${isSingle ? 'h-52' : 'h-28'}`}
        >
          {!isSkin && item.rarity >= 4 && (
            <div
              className={`pointer-events-none absolute w-20 h-20 rounded-full blur-md ${
                item.rarity === 5 ? 'bg-amber-400/45' : 'bg-purple-400/40'
              }`}
            />
          )}
          {isGem ? (
            <CutoutImage
              src={CRYSTAL_GEM_ICON}
              alt={item.label}
              autoCrop
              maxDimension={260}
              className="relative z-10 w-full h-full object-contain p-2"
            />
          ) : isShards ? (
            <CutoutImage
              src={CRYSTAL_SHARDS_ICON}
              alt="Crystal Shards"
              autoCrop
              maxDimension={260}
              className="relative z-10 w-full h-full object-contain p-2"
            />
          ) : isMaterial && item.iconUrl ? (
            <CutoutImage
              src={item.iconUrl}
              alt={item.label}
              autoCrop
              maxDimension={260}
              className="relative z-10 w-full h-full object-contain p-2.5"
            />
          ) : (
            <img
              src={item.iconUrl || '/assets/icons/gacha_badge.png'}
              alt={item.label}
              referrerPolicy="no-referrer"
              className={`relative z-10 w-full h-full ${
                isSkin ? 'object-contain p-1' : 'object-contain p-2.5'
              }`}
            />
          )}
        </div>

        <div className="z-10">
          <p className="text-xs sm:text-sm font-bold text-slate-900 leading-tight line-clamp-1">
            {item.label}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
            {item.sublabel}
          </p>
        </div>
      </div>
    </div>
  );
};
