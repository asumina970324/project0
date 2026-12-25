import {
  CharacterEidolonEntry,
  CharacterKit,
  CharacterProfile,
  CharacterSkillEntry,
  CharacterStatEntry,
  CharacterTalentEntry,
  CharacterTeamComp,
  WeaponProfile,
} from '../types';
import { resolveWeaponsForCharacter } from './weaponMeta';

export const MAX_KIT_STATS = 16;
export const MAX_KIT_BONUS_STATS = 10;
export const MAX_KIT_SKILLS = 10;
export const MAX_KIT_TALENTS = 8;
export const MAX_KIT_EIDOLONS = 6;
export const MAX_KIT_TAGS = 6;
export const MAX_RECOMMENDED_WEAPONS = 6;

export const KIT_STAT_PRESETS = [
  'HP',
  'Tấn Công',
  'Phòng Thủ',
  'Break',
  'Element',
  'Tỉ Lệ Bạo Kích',
  'Sát Thương Bạo Kích',
  'Chính Xác Hiệu Ứng',
  'Kháng Hiệu Ứng',
] as const;

export const KIT_SKILL_SLOT_PRESETS = [
  'Đòn Đánh Thường',
  'Trọng Kích',
  'Kỹ Năng 1',
  'Kỹ Năng 2',
  'Kỹ Năng 3',
  'Tuyệt Kỹ',
] as const;

export function sanitizeCharacterStatList(
  raw: unknown,
  maxItems = MAX_KIT_STATS
): CharacterStatEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CharacterStatEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterStatEntry>;
    const label = typeof rec.label === 'string' ? rec.label.trim().slice(0, 60) : '';
    const value = typeof rec.value === 'string' ? rec.value.trim().slice(0, 40) : '';
    if (!label && !value) continue;
    out.push({ label: label || 'Chỉ số', value: value || '—' });
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 40);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= MAX_KIT_TAGS) break;
  }
  return out;
}

export function sanitizeCharacterSkills(raw: unknown): CharacterSkillEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CharacterSkillEntry[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterSkillEntry>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 120) : '';
    const description =
      typeof rec.description === 'string' ? rec.description.trim().slice(0, 2400) : '';
    if (!name && !description) continue;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 80)
        : `skill-${i + 1}`;
    const slot =
      typeof rec.slot === 'string' && rec.slot.trim()
        ? rec.slot.trim().slice(0, 50)
        : `Kỹ Năng ${i + 1}`;
    const tags = sanitizeTags(rec.tags);
    const elementGain =
      typeof rec.elementGain === 'string' && rec.elementGain.trim()
        ? rec.elementGain.trim().slice(0, 200)
        : undefined;
    const energyCost =
      typeof rec.energyCost === 'string' && rec.energyCost.trim()
        ? rec.energyCost.trim().slice(0, 60)
        : undefined;
    const cooldown =
      typeof rec.cooldown === 'string' && rec.cooldown.trim()
        ? rec.cooldown.trim().slice(0, 60)
        : undefined;

    out.push({
      id,
      slot,
      name: name || slot,
      ...(tags.length > 0 ? { tags } : {}),
      description,
      ...(elementGain ? { elementGain } : {}),
      ...(energyCost ? { energyCost } : {}),
      ...(cooldown ? { cooldown } : {}),
    });
    if (out.length >= MAX_KIT_SKILLS) break;
  }
  return out;
}

export function sanitizeCharacterTalents(raw: unknown): CharacterTalentEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CharacterTalentEntry[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterTalentEntry>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 120) : '';
    const description =
      typeof rec.description === 'string' ? rec.description.trim().slice(0, 1600) : '';
    if (!name && !description) continue;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 80)
        : `talent-${i + 1}`;
    const slot =
      typeof rec.slot === 'string' && rec.slot.trim()
        ? rec.slot.trim().slice(0, 50)
        : `Thiên Phú ${i + 1}`;
    const tags = sanitizeTags(rec.tags);
    out.push({
      id,
      slot,
      name: name || slot,
      ...(tags.length > 0 ? { tags } : {}),
      description,
    });
    if (out.length >= MAX_KIT_TALENTS) break;
  }
  return out;
}

export function sanitizeCharacterEidolons(raw: unknown): CharacterEidolonEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: CharacterEidolonEntry[] = [];
  const seenLevels = new Set<number>();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<CharacterEidolonEntry>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 120) : '';
    const description =
      typeof rec.description === 'string' ? rec.description.trim().slice(0, 1200) : '';
    if (!name && !description) continue;
    const rawLevel = Number(rec.level);
    const level =
      Number.isInteger(rawLevel) && rawLevel >= 1 && rawLevel <= 6
        ? rawLevel
        : Math.min(6, Math.max(1, i + 1));
    if (seenLevels.has(level)) continue;
    seenLevels.add(level);
    out.push({
      level,
      name: name || `Tinh Hồn ${level}`,
      description,
    });
    if (out.length >= MAX_KIT_EIDOLONS) break;
  }
  return out.sort((a, b) => a.level - b.level);
}

export function sanitizeCharacterKit(raw: unknown): CharacterKit | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Partial<CharacterKit>;
  const stats = sanitizeCharacterStatList(src.stats, MAX_KIT_STATS);
  const bonusStats = sanitizeCharacterStatList(src.bonusStats, MAX_KIT_BONUS_STATS);
  const skills = sanitizeCharacterSkills(src.skills);
  const talents = sanitizeCharacterTalents(src.talents);
  const eidolons = sanitizeCharacterEidolons(src.eidolons);

  if (
    stats.length === 0 &&
    bonusStats.length === 0 &&
    skills.length === 0 &&
    talents.length === 0 &&
    eidolons.length === 0
  ) {
    return undefined;
  }

  return {
    ...(stats.length > 0 ? { stats } : {}),
    ...(bonusStats.length > 0 ? { bonusStats } : {}),
    ...(skills.length > 0 ? { skills } : {}),
    ...(talents.length > 0 ? { talents } : {}),
    ...(eidolons.length > 0 ? { eidolons } : {}),
  };
}

export function hasAnyKitContent(kit?: CharacterKit | null): boolean {
  if (!kit) return false;
  return Boolean(
    (kit.stats && kit.stats.length > 0) ||
      (kit.bonusStats && kit.bonusStats.length > 0) ||
      (kit.skills && kit.skills.length > 0) ||
      (kit.talents && kit.talents.length > 0) ||
      (kit.eidolons && kit.eidolons.length > 0)
  );
}

export function sanitizeRecommendedWeaponIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, 128);
    if (!clean) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= MAX_RECOMMENDED_WEAPONS) break;
  }
  return out;
}

export function resolveRecommendedWeaponsOrdered(
  character: Pick<CharacterProfile, 'name' | 'recommendedWeaponIds'>,
  weapons: WeaponProfile[],
  teams: CharacterTeamComp[] = []
): { items: Array<{ weapon: WeaponProfile; isExplicit: boolean; isSignature: boolean }> } {
  const cleanChar = character.name.trim().toLowerCase();
  const byId = new Map<string, WeaponProfile>();
  for (const wp of weapons) {
    byId.set(wp.id, wp);
  }

  const explicitIds = sanitizeRecommendedWeaponIds(character.recommendedWeaponIds);
  const picked = new Set<string>();
  const items: Array<{ weapon: WeaponProfile; isExplicit: boolean; isSignature: boolean }> = [];

  for (const id of explicitIds) {
    const wp = byId.get(id);
    if (!wp || picked.has(wp.id)) continue;
    picked.add(wp.id);
    items.push({
      weapon: wp,
      isExplicit: true,
      isSignature: wp.signatureCharacter?.trim().toLowerCase() === cleanChar,
    });
  }

  // Fill in linked signature & team weapons if not already listed
  const linked = resolveWeaponsForCharacter(character.name, weapons, teams);
  for (const wp of linked.signature) {
    if (picked.has(wp.id)) continue;
    picked.add(wp.id);
    items.push({
      weapon: wp,
      isExplicit: false,
      isSignature: true,
    });
  }
  for (const wp of linked.recommended) {
    if (picked.has(wp.id)) continue;
    picked.add(wp.id);
    items.push({
      weapon: wp,
      isExplicit: false,
      isSignature: false,
    });
  }

  return { items: items.slice(0, MAX_RECOMMENDED_WEAPONS) };
}

export function buildGrisDefaultKit(): CharacterKit {
  return {
    stats: [
      { label: 'HP', value: '3.900' },
      { label: 'Tấn Công', value: '390' },
      { label: 'Phòng Thủ', value: '168' },
      { label: 'Break', value: '100%' },
      { label: 'Element', value: '100' },
      { label: 'Tỉ Lệ Bạo Kích', value: '5%' },
      { label: 'Sát Thương Bạo Kích', value: '50%' },
      { label: 'Chính Xác Hiệu Ứng', value: '0%' },
      { label: 'Kháng Hiệu Ứng', value: '20%' },
    ],
    bonusStats: [
      { label: 'Tấn Công', value: '+8%' },
      { label: 'Break', value: '+26%' },
      { label: 'Sát Thương Bạo Kích', value: '+20%' },
    ],
    skills: [
      {
        id: 'gris-basic',
        slot: 'Đòn Đánh Thường',
        name: 'Ice Bullet',
        tags: ['Đánh Đơn', 'Sát Thương Băng'],
        description:
          'Bắn một viên đạn Băng về phía 1 kẻ địch chỉ định, gây Sát Thương Băng bằng 100% Tấn Công của Gris.',
        elementGain: '2,5% Băng (tối đa 1 lần / 0,5 giây trên cùng mục tiêu)',
      },
      {
        id: 'gris-charged',
        slot: 'Trọng Kích',
        name: 'Ice Barrage',
        tags: ['Đánh Đơn', 'Sát Thương Liên Tục'],
        description:
          'Sau khi thực hiện 3 lần Đòn Đánh Thường hoặc nhấn giữ Đòn Đánh Thường, Gris liên tục bắn 6 viên đạn Băng về phía kẻ địch, gây tổng Sát Thương Băng bằng 175% Tấn Công của Gris.\nTrong thời gian thi triển, Gris không thể di chuyển. Có thể hủy Trọng Kích bằng cách né tránh.\nKhi tấn công kẻ địch đang trong trạng thái Phá Vỡ Điểm Yếu, tốc độ bắn của Trọng Kích tăng 15%.',
        elementGain: '10% Băng nếu trúng đủ 6 viên (~1,67% / viên)',
        cooldown: 'Không có',
      },
      {
        id: 'gris-skill-1',
        slot: 'Kỹ Năng 1',
        name: 'Freeze Shoot',
        tags: ['Đánh Đơn', 'Khống Chế'],
        description:
          'Bắn một viên đạn Băng về phía 1 kẻ địch chỉ định, gây Sát Thương Băng bằng 110% Tấn Công của Gris, đồng thời khiến mục tiêu rơi vào trạng thái 「Đóng Băng」.\n「Đóng Băng」:\n• Kẻ địch thông thường không thể hành động trong 6 giây.\n• Kẻ địch tinh anh không thể hành động trong 3 giây.\n• Boss không bị Đóng Băng, thay vào đó giảm 20% Tốc Độ Di Chuyển trong 3 giây.\nHiệu ứng Đóng Băng không cộng dồn thời gian duy trì.',
        elementGain: '15% Băng',
        cooldown: '12 giây',
      },
      {
        id: 'gris-skill-2',
        slot: 'Kỹ Năng 2',
        name: 'Freeze Shock',
        tags: ['Đánh Lan', 'Gắn Điểm Yếu'],
        description:
          'Gris bắn một chùm tia Băng về phía trước, gây Sát Thương Băng bằng 175% Tấn Công của Gris cho tất cả kẻ địch trúng đòn.\nNếu mục tiêu chưa có 「Điểm Yếu Băng」, gắn 「Điểm Yếu Băng」 trong 4 giây.\nNếu mục tiêu đã có 「Điểm Yếu Băng」, giảm 8% Kháng Băng của mục tiêu trong 6 giây. Hiệu ứng này không thể cộng dồn.\n「Điểm Yếu Băng」 do kỹ năng tạo ra có thể tồn tại đồng thời với các Điểm Yếu thuộc tính khác và không được tính là trạng thái gắn nguyên tố Băng.',
        elementGain: '20% Băng',
        cooldown: '10 giây',
      },
      {
        id: 'gris-skill-3',
        slot: 'Kỹ Năng 3',
        name: 'Ice-Make: Cliff',
        tags: ['Đánh Lan', 'Khống Chế', 'Tiêu Hao Năng Lượng'],
        description:
          'Gris tạo ra một dãy núi Băng liên tiếp theo đường thẳng phía trước, gây Sát Thương Băng bằng 300% Tấn Công của Gris lên tất cả kẻ địch trúng đòn.\nHất tung kẻ địch thông thường và giảm 20% Tốc Độ Di Chuyển của mục tiêu trong 5 giây. Kẻ địch có kích thước lớn không bị hất tung.\nNếu mục tiêu đang trong trạng thái 「Phá Vỡ Điểm Yếu」, sát thương của Ice-Make: Cliff tăng thêm 20%.',
        elementGain: '30% Băng',
        energyCost: '240',
        cooldown: '24 giây',
      },
    ],
    talents: [
      {
        id: 'gris-talent-1',
        slot: 'Thiên Phú 1',
        name: 'Ice Breaker',
        tags: ['Cường Hóa'],
        description:
          'Khi Gris gây sát thương lên kẻ địch đang trong trạng thái 「Phá Vỡ Điểm Yếu」, sát thương do bản thân gây ra tăng 15%. Hiệu ứng này không thể cộng dồn.',
      },
      {
        id: 'gris-talent-2',
        slot: 'Thiên Phú 2',
        name: 'Absolute Zero',
        tags: ['Cường Hóa'],
        description:
          'Khi trong đội có ít nhất 4 nhân vật thuộc tính Băng, sát thương Băng do Gris trực tiếp gây ra luôn được tính là Sát Thương Bạo Kích.\nHiệu ứng này không áp dụng cho Sát Thương Break và các loại Sát Thương Phản Ứng Nguyên Tố không thể bạo kích.',
      },
      {
        id: 'gris-talent-3',
        slot: 'Thiên Phú 3',
        name: 'Frozen Weakness',
        tags: ['Giảm Phòng Thủ'],
        description:
          'Khi Gris tấn công kẻ địch đang trong trạng thái 「Phá Vỡ Điểm Yếu」, giảm 8% Phòng Thủ của mục tiêu trong 6 giây.\nKhi Gris tiếp tục tấn công mục tiêu, thời gian duy trì được làm mới. Hiệu ứng này không thể cộng dồn.',
      },
    ],
    eidolons: [
      {
        level: 1,
        name: 'Frozen Precision',
        description: 'Sát Thương Bạo Kích của Gris tăng 45%.',
      },
      {
        level: 2,
        name: 'Shattered Defence',
        description:
          'Kẻ địch đang trong trạng thái 「Phá Vỡ Điểm Yếu Băng」 bị giảm thêm 8% Phòng Thủ. Hiệu ứng này có thể cộng dồn với hiệu ứng giảm Phòng Thủ từ Thiên Phú 「Frozen Weakness」.',
      },
      {
        level: 3,
        name: 'Ice-Make Mastery',
        description: 'Tăng 1 cấp tất cả Kỹ Năng của Gris.',
      },
      {
        level: 4,
        name: 'Frozen Alliance',
        description:
          'Số nhân vật thuộc tính Băng cần thiết để kích hoạt Thiên Phú 「Absolute Zero」 giảm 1. Khi sở hữu Tinh Hồn này, chỉ cần 3 nhân vật Băng trong đội để kích hoạt hiệu ứng.',
      },
      {
        level: 5,
        name: 'Absolute Ice',
        description: 'Tăng 1 cấp tất cả Kỹ Năng của Gris.',
      },
      {
        level: 6,
        name: 'Eternal Winter',
        description:
          'Số nhân vật thuộc tính Băng cần thiết để kích hoạt Thiên Phú 「Absolute Zero」 giảm thêm 1. Khi sở hữu Tinh Hồn này, chỉ cần 2 nhân vật Băng trong đội để kích hoạt hiệu ứng.\nNgoài ra, Kháng Hiệu Ứng của Gris tăng 50%.',
      },
    ],
  };
}
