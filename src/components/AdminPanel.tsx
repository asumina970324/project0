import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Cloud,
  Crown,
  GripVertical,
  HeartHandshake,
  ImagePlus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Share2,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  Users,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import {
  CRYSTAL_GEM_ICON,
  CRYSTAL_SHARDS_ICON,
  CRYSTAL_STONE_PURPLE_ICON,
  CURRENCY_META,
} from '../data/seedData';
import { CrystalBadge } from './CrystalBadge';
import {
  BattlePassSeason,
  CharacterBond,
  CharacterElementForm,
  CharacterProfile,
  CharacterSpecialKind,
  CharacterTeamComp,
  CombatRoleKey,
  CurrencyKind,
  ElementKey,
  GachaBanner,
  NewsSlide,
  Skin,
  SkinAcquisitionType,
  SkinCombo,
  SkinTier,
  TeamCompSlot,
  Wallet,
  WeaponProfile,
  WeaponRarity,
  WeaponStatEntry,
  WorkspaceSubmission,
} from '../types';
import { UnsubmittedLocalDiffs } from '../utils/cloudMerge';
import {
  BOND_RELATION_PRESETS,
  COMBAT_ROLE_LIST,
  COMBAT_ROLE_META,
  ELEMENT_LIST,
  ELEMENT_META,
  createDefaultMainProfile,
  isValidElementKey,
  resolveCharacterCombatRoleKey,
  resolveCharacterElementKey,
  resolveCharacterElementKeys,
  resolveCharacterKind,
  resolveCharacterPrimaryPortrait,
  resolveMainFormCombatRoleKey,
  sanitizeCharacterBonds,
  sanitizeCharacterDuoPartners,
  sanitizeCharacterElementForms,
} from '../utils/elementMeta';
import {
  extractImageFromClipboard,
  extractImageFromDrop,
  readFileAsOptimizedDataUrl,
} from '../utils/imageInput';
import { paginateItems } from '../utils/pagination';
import { moveSkinByStep, reorderSkinsById } from '../utils/persistence';
import {
  collectSortedVersions,
  UNSPECIFIED_VERSION_LABEL,
} from '../utils/skinGrouping';
import {
  DEFAULT_WEAPON_TYPES,
  getWeaponCombatRoleMeta,
  normalizeWeaponRarity,
  resolveWeaponCombatRoleKey,
  sanitizeRecommendedTeams,
  sanitizeWeaponStats,
  TEAM_ARCHETYPE_PRESETS,
  TEAM_ROLE_PRESETS,
  VERSION_SUGGESTIONS,
  WEAPON_STAT_PRESETS,
} from '../utils/weaponMeta';
import {
  sanitizeCharacterKit,
  sanitizeRecommendedWeaponIds,
} from '../utils/characterKit';
import { formatSkinTierLabel, isCrystalSkin } from '../utils/skinTier';
import { AdminBattlePassEditor } from './AdminBattlePassEditor';
import { BattlePassBadge } from './BattlePassBadge';
import { AdminCrystalBannerConfig } from './AdminCrystalBannerConfig';
import { AdminCharacterKitEditor } from './AdminCharacterKitEditor';
import { ApprovalQueueSection } from './ApprovalQueueSection';
import { CloudSyncStatus } from './CloudShareModal';
import { PaginationBar } from './PaginationBar';
import { WeaponEmblemArtwork } from './WeaponEmblemArtwork';

interface AdminPanelProps {
  skins: Skin[];
  combos: SkinCombo[];
  characters: CharacterProfile[];
  weapons: WeaponProfile[];
  newsSlides: NewsSlide[];
  banners: GachaBanner[];
  wallet: Wallet;
  onAddSkin: (skin: Skin) => void;
  onUpdateSkin: (skin: Skin) => void;
  onDeleteSkin: (skinId: string) => void;
  onReorderSkins: (nextSkins: Skin[]) => void;
  onAddCombo: (combo: SkinCombo) => void;
  onUpdateCombo: (combo: SkinCombo) => void;
  onDeleteCombo: (comboId: string) => void;
  onSaveCharacter: (profile: CharacterProfile, previousName?: string) => void;
  onDeleteCharacter: (charName: string) => void;
  onSaveWeapon: (weapon: WeaponProfile) => void;
  onDeleteWeapon: (weaponId: string) => void;
  onAddNewsSlide: (slide: NewsSlide) => void;
  onUpdateNewsSlide: (slide: NewsSlide) => void;
  onDeleteNewsSlide: (slideId: string) => void;
  onAddBanner: (banner: GachaBanner) => void;
  onUpdateBanner: (banner: GachaBanner) => void;
  onDeleteBanner: (bannerId: string) => void;
  onAdjustWallet: (patch: Partial<Wallet>) => void;
  onResetAllData: () => void;
  cloudSynced?: boolean;
  cloudStatus?: CloudSyncStatus;
  cloudErrorMessage?: string | null;
  cloudUserEmail?: string | null;
  isOwnerOrAdmin?: boolean;
  requireApproval?: boolean;
  cloudBusy?: boolean;
  cloudPushProgress?: { done: number; total: number } | null;
  workspaceId?: string;
  isApprovalContributor?: boolean;
  submissions?: WorkspaceSubmission[];
  localPendingDiffs?: UnsubmittedLocalDiffs | null;
  onOpenCloudShare?: () => void;
  onRetryCloudAccess?: () => void;
  onForceRefreshQueue?: () => Promise<void>;
  onApproveSubmission?: (sub: WorkspaceSubmission) => Promise<void>;
  onApproveAllSubmissions?: () => Promise<void>;
  onRejectSubmission?: (sub: WorkspaceSubmission, note: string) => Promise<void>;
  onDeleteSubmission?: (subId: string) => Promise<void>;
  onSubmitLocalDiffs?: () => Promise<void>;
  onDismissLocalDiffs?: () => void;
  externalEditCharName?: string | null;
  onConsumeExternalEditChar?: () => void;
  externalEditWeaponId?: string | null;
  onConsumeExternalEditWeapon?: () => void;
  crystalPoolSkinIds?: string[];
  crystalChestCharacters?: string[];
  onUpdateCrystalPool?: (skinIds: string[]) => void;
  onUpdateCrystalChestCharacters?: (names: string[]) => void;
  battlePassSeasons?: BattlePassSeason[];
  activeBattlePassId?: string;
  onSaveBattlePassSeason?: (season: BattlePassSeason) => void;
  onDeleteBattlePassSeason?: (seasonId: string) => void;
  onSetActiveBattlePassSeason?: (seasonId: string) => void;
  externalAdminTab?: 'characters' | 'skins' | 'weapons' | 'banners' | 'combos' | 'battlepass' | null;
  onConsumeExternalAdminTab?: () => void;
}

// Image drag-drop, clipboard paste, and Canvas compression helpers live in ../utils/imageInput

export const AdminPanel: React.FC<AdminPanelProps> = ({
  skins,
  combos,
  characters,
  weapons,
  newsSlides,
  banners,
  wallet,
  onAddSkin,
  onUpdateSkin,
  onDeleteSkin,
  onReorderSkins,
  onAddCombo,
  onUpdateCombo,
  onDeleteCombo,
  onSaveCharacter,
  onDeleteCharacter,
  onSaveWeapon,
  onDeleteWeapon,
  onAddNewsSlide,
  onUpdateNewsSlide,
  onDeleteNewsSlide,
  onAddBanner,
  onUpdateBanner,
  onDeleteBanner,
  onAdjustWallet,
  onResetAllData,
  cloudSynced = false,
  cloudStatus = 'signed_out',
  cloudErrorMessage = null,
  cloudUserEmail = null,
  isOwnerOrAdmin = false,
  requireApproval = true,
  cloudBusy = false,
  cloudPushProgress = null,
  workspaceId,
  isApprovalContributor = false,
  submissions = [],
  localPendingDiffs = null,
  onOpenCloudShare,
  onRetryCloudAccess,
  onForceRefreshQueue,
  onApproveSubmission,
  onApproveAllSubmissions,
  onRejectSubmission,
  onDeleteSubmission,
  onSubmitLocalDiffs,
  onDismissLocalDiffs,
  externalEditCharName,
  onConsumeExternalEditChar,
  externalEditWeaponId,
  onConsumeExternalEditWeapon,
  crystalPoolSkinIds,
  crystalChestCharacters,
  onUpdateCrystalPool,
  onUpdateCrystalChestCharacters,
  battlePassSeasons = [],
  activeBattlePassId = '',
  onSaveBattlePassSeason,
  onDeleteBattlePassSeason,
  onSetActiveBattlePassSeason,
  externalAdminTab,
  onConsumeExternalAdminTab,
}) => {
  const [adminTab, setAdminTab] = useState<
    'characters' | 'skins' | 'weapons' | 'banners' | 'combos' | 'battlepass'
  >('characters');

  useEffect(() => {
    if (externalAdminTab) {
      setAdminTab(externalAdminTab);
      onConsumeExternalAdminTab?.();
    }
  }, [externalAdminTab, onConsumeExternalAdminTab]);
  const [editingSkinId, setEditingSkinId] = useState<string | null>(null);
  const [draggingSkinId, setDraggingSkinId] = useState<string | null>(null);
  const [dragOverSkinId, setDragOverSkinId] = useState<string | null>(null);
  const [adminSkinQuery, setAdminSkinQuery] = useState('');
  const [adminSkinTypeFilter, setAdminSkinTypeFilter] = useState<'all' | SkinAcquisitionType>('all');
  const [adminSkinPage, setAdminSkinPage] = useState(1);
  const [adminSkinPageSize, setAdminSkinPageSize] = useState(8);
  const [bannerGachaPage, setBannerGachaPage] = useState(1);
  const skinTableSectionRef = useRef<HTMLElement | null>(null);
  const lastDragPageFlipRef = useRef<number>(0);
  const [skinName, setSkinName] = useState('');
  const [character, setCharacter] = useState('Genevieve');
  const [theme, setTheme] = useState('Lễ Hội Ánh Sao');
  const [tier, setTier] = useState<SkinTier>(5);
  const [acqType, setAcqType] = useState<SkinAcquisitionType>('gacha');
  const [priceAmount, setPriceAmount] = useState('999');
  const [originalPrice, setOriginalPrice] = useState('');
  const [priceCurrency, setPriceCurrency] = useState<CurrencyKind>('gacha_points');
  const [bannerId, setBannerId] = useState(banners[0]?.id || 'banner-heartful-limit');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [effectSummary, setEffectSummary] = useState('');
  const [versionAdded, setVersionAdded] = useState('Ver 2.4');
  const [specialTagCrystal, setSpecialTagCrystal] = useState(false);
  const [specialTagBattlePass, setSpecialTagBattlePass] = useState(false);
  const [crystalGemCost, setCrystalGemCost] = useState('1');
  const isCrystalForm = (tier === 'crystal' || specialTagCrystal) && !specialTagBattlePass;
  const [imageUrl, setImageUrl] = useState('');
  const [isDraggingSkin, setIsDraggingSkin] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Skin Banner Editor state (supports multiple gacha banners)
  const fallbackBannerHero =
    '/assets/aistudio/aurelle_vesdinagg_swapped_hd_1796441025491_6e91fd3d.jpg';
  const defaultBanner: GachaBanner = {
    id: 'banner-heartful-limit',
    title: 'Ước Nguyện Ánh Sao · Banner Skin',
    subtitle: 'Mỗi lượt quay nhận Huy Hiệu (+5, +10, +20, +50) và cơ hội nổ thẳng Skin 5★ hiếm',
    period: '29 ngày 19 giờ',
    kind: 'limit',
    featuredSkinIds: [],
    heroImageUrl: fallbackBannerHero,
    accentFrom: '#1E1B4B',
    accentTo: '#9A3412',
  };
  const [selectedBannerId, setSelectedBannerId] = useState<string>(
    banners[0]?.id || defaultBanner.id
  );
  const [isCreatingBanner, setIsCreatingBanner] = useState(false);
  const activeBannerTarget =
    banners.find((b) => b.id === selectedBannerId) || banners[0] || defaultBanner;
  const [bannerDraft, setBannerDraft] = useState<GachaBanner>(activeBannerTarget);
  const [bannerDirty, setBannerDirty] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [bannerPreviewDims, setBannerPreviewDims] = useState<{ w: number; h: number } | null>(null);
  const [isDraggingBanner, setIsDraggingBanner] = useState(false);
  const bannerFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isCreatingBanner) return;
    const synced = banners.find((b) => b.id === selectedBannerId) || banners[0];
    if (!synced) return;
    if (synced.id !== selectedBannerId) {
      setSelectedBannerId(synced.id);
    }
    if (!bannerDirty) {
      setBannerDraft(synced);
    } else {
      setBannerDraft((prev) => ({
        ...prev,
        featuredSkinIds: synced.featuredSkinIds,
      }));
    }
  }, [banners, bannerDirty, selectedBannerId, isCreatingBanner]);

  // Character editor state
  const initialChar = characters[0] || {
    name: 'Genevieve',
    title: 'Nàng Thơ Vòng Ngựa Sao',
    rarity: 5 as SkinTier,
    element: 'Gió · Tinh Tú',
    elementKey: 'quantum' as ElementKey,
    role: 'Hòa Hợp · Hỗ Trợ',
    combatRoleKey: 'supporter' as CombatRoleKey,
    faction: 'Đoàn Vũ Hội Aurelle',
    nation: 'Đế Quốc Pha Lê Aurelle',
    species: 'Tinh Linh Ánh Sao',
    versionAdded: '1.0',
    cv: 'Hanazawa Kana',
    birthday: '18/04',
    avatarUrl: '/assets/aistudio/genevieve_ref2_mounted_1795395500037_fcf225cb.jpg',
    e6ImageUrl: '',
    bio: '',
    bonds: [],
    recommendedTeams: [],
  };
  const [charDraft, setCharDraft] = useState<CharacterProfile>(initialChar);
  const [editingCharOriginalName, setEditingCharOriginalName] = useState<string | null>(
    characters[0]?.name || null
  );
  const [charDirty, setCharDirty] = useState(false);
  const [charError, setCharError] = useState('');
  const [charSuccess, setCharSuccess] = useState('');
  const [isDraggingChar, setIsDraggingChar] = useState(false);
  const [isDraggingCharE6, setIsDraggingCharE6] = useState(false);
  const [bondTargetSelect, setBondTargetSelect] = useState('');
  const [bondCustomTarget, setBondCustomTarget] = useState('');
  const [bondRelation, setBondRelation] = useState('');
  const [bondNote, setBondNote] = useState('');

  // Recommended Team Comp Builder state (sub-editor inside Character form)
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamNameDraft, setTeamNameDraft] = useState('');
  const [teamArchetypeDraft, setTeamArchetypeDraft] = useState('');
  const [teamNoteDraft, setTeamNoteDraft] = useState('');
  const [teamSlotsDraft, setTeamSlotsDraft] = useState<TeamCompSlot[]>([
    { characterName: characters[0]?.name || 'Genevieve', role: 'DPS Chính', weaponName: '' },
    { characterName: characters[1]?.name || '', role: 'Hỗ Trợ / Buff', weaponName: '' },
  ]);

  // Weapon Arsenal Editor state
  const [editingWeaponId, setEditingWeaponId] = useState<string | null>(null);
  const [weaponName, setWeaponName] = useState('');
  const [weaponRarity, setWeaponRarity] = useState<WeaponRarity>(5);
  const [weaponCombatRoleKey, setWeaponCombatRoleKey] = useState<CombatRoleKey>('attacker');
  const [weaponType, setWeaponType] = useState<string>(DEFAULT_WEAPON_TYPES[0]);
  const [weaponElementKey, setWeaponElementKey] = useState<'' | ElementKey>('');
  const [weaponSignatureChar, setWeaponSignatureChar] = useState('');
  const [weaponVersionAdded, setWeaponVersionAdded] = useState('1.0');
  const [weaponImageUrl, setWeaponImageUrl] = useState('');
  const [weaponStats, setWeaponStats] = useState<WeaponStatEntry[]>([
    { label: 'ATK Cơ Bản', value: '608' },
    { label: 'ST Bạo Kích', value: '+66.2%' },
  ]);
  const [weaponPassiveName, setWeaponPassiveName] = useState('');
  const [weaponPassiveDesc, setWeaponPassiveDesc] = useState('');
  const [weaponDescription, setWeaponDescription] = useState('');
  const [isDraggingWeapon, setIsDraggingWeapon] = useState(false);
  const [weaponError, setWeaponError] = useState('');
  const [weaponSuccess, setWeaponSuccess] = useState('');
  const [adminWeaponQuery, setAdminWeaponQuery] = useState('');
  const [adminWeaponRoleFilter, setAdminWeaponRoleFilter] = useState<'all' | CombatRoleKey>('all');
  const [adminWeaponTypeFilter, setAdminWeaponTypeFilter] = useState<string>('all');
  const [adminWeaponPage, setAdminWeaponPage] = useState(1);

  useEffect(() => {
    if (charDirty || !editingCharOriginalName) return;
    const synced = characters.find(
      (c) => c.name.toLowerCase() === editingCharOriginalName.toLowerCase()
    );
    if (synced) {
      setCharDraft(synced);
    }
  }, [characters, charDirty, editingCharOriginalName]);

  // Combo 2-Skin Discount Builder state
  const [editingComboId, setEditingComboId] = useState<string | null>(null);
  const [comboTitle, setComboTitle] = useState('');
  const [comboDesc, setComboDesc] = useState('');
  const [comboSkin1Id, setComboSkin1Id] = useState(skins[0]?.id || '');
  const [comboSkin2Id, setComboSkin2Id] = useState(skins[1]?.id || skins[0]?.id || '');
  const [comboCurrency, setComboCurrency] = useState<'stone_normal' | 'stone_star'>(
    'stone_normal'
  );
  const [comboOriginalPrice, setComboOriginalPrice] = useState('2260');
  const [comboPrice, setComboPrice] = useState('1580');
  const [comboBadgeLabel, setComboBadgeLabel] = useState('Giảm 30%');
  const [comboEndLabel, setComboEndLabel] = useState('14 ngày');
  const [comboError, setComboError] = useState('');
  const [comboSuccess, setComboSuccess] = useState('');

  // News slide form
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsKicker, setNewsKicker] = useState('Cập Nhật Trang Phục');
  const [newsSubtitle, setNewsSubtitle] = useState('');
  const [newsImageUrl, setNewsImageUrl] = useState('');
  const [newsTargetTab, setNewsTargetTab] = useState<NewsSlide['targetTab']>('gacha');
  const [newsTargetBannerId, setNewsTargetBannerId] = useState<string>(
    banners[0]?.id || 'banner-heartful-limit'
  );
  const [newsError, setNewsError] = useState('');
  const [newsSuccess, setNewsSuccess] = useState('');
  const [isDraggingNews, setIsDraggingNews] = useState(false);

  const existingVersions = collectSortedVersions(skins).filter(
    (v) => v !== UNSPECIFIED_VERSION_LABEL
  );

  const skinFormRef = useRef<HTMLFormElement | null>(null);
  const skinFileRef = useRef<HTMLInputElement | null>(null);
  const charSectionRef = useRef<HTMLElement | null>(null);
  const charFileRef = useRef<HTMLInputElement | null>(null);
  const charE6FileRef = useRef<HTMLInputElement | null>(null);
  const weaponSectionRef = useRef<HTMLElement | null>(null);
  const weaponFileRef = useRef<HTMLInputElement | null>(null);
  const newsFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!externalEditCharName) return;
    setAdminTab('characters');
    if (externalEditCharName === '__new_main__') {
      const existingMain = characters.find(
        (c) => resolveCharacterKind(c) === 'protagonist' || c.name.trim().toLowerCase() === 'main'
      );
      if (existingMain) {
        setCharDraft(existingMain);
        setEditingCharOriginalName(existingMain.name);
        setCharDirty(false);
        setCharError('');
        setCharSuccess('Đang mở hồ sơ Main (Đa Hệ) để chỉnh sửa hoặc thêm Form hệ mới.');
        resetTeamBuilder(existingMain.name);
      } else {
        const mainDraft = createDefaultMainProfile();
        setCharDraft(mainDraft);
        setEditingCharOriginalName(null);
        setCharDirty(true);
        setCharError('');
        setCharSuccess(
          'Đã tạo mẫu Nhân Vật Chính (Main · Đa Hệ). Hãy chọn ảnh, thêm Form hệ và bấm Lưu Hồ Sơ.'
        );
        resetTeamBuilder(mainDraft.name);
      }
      window.setTimeout(() => {
        charSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      onConsumeExternalEditChar?.();
      return;
    }
    const found = characters.find(
      (c) => c.name.toLowerCase() === externalEditCharName.toLowerCase()
    );
    if (found) {
      setCharDraft(found);
      setEditingCharOriginalName(found.name);
      setCharDirty(false);
      setCharError('');
      setCharSuccess('');
      resetTeamBuilder(found.name);
    }
    window.setTimeout(() => {
      charSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    onConsumeExternalEditChar?.();
  }, [externalEditCharName, characters, onConsumeExternalEditChar]);

  useEffect(() => {
    if (!externalEditWeaponId) return;
    setAdminTab('weapons');
    const found = weapons.find((w) => w.id === externalEditWeaponId);
    if (found) {
      setEditingWeaponId(found.id);
      setWeaponName(found.name);
      setWeaponRarity(found.rarity);
      setWeaponCombatRoleKey(resolveWeaponCombatRoleKey(found, characters));
      setWeaponType(found.weaponType || DEFAULT_WEAPON_TYPES[0]);
      setWeaponElementKey(found.elementKey && isValidElementKey(found.elementKey) ? found.elementKey : '');
      setWeaponSignatureChar(found.signatureCharacter || '');
      setWeaponVersionAdded(found.versionAdded || '1.0');
      setWeaponImageUrl(found.imageUrl || '');
      setWeaponStats(
        found.stats.length > 0
          ? found.stats
          : [{ label: 'ATK Cơ Bản', value: '510' }]
      );
      setWeaponPassiveName(found.passiveName || '');
      setWeaponPassiveDesc(found.passiveDescription || '');
      setWeaponDescription(found.description || '');
      setWeaponError('');
      setWeaponSuccess('');
    }
    window.setTimeout(() => {
      weaponSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    onConsumeExternalEditWeapon?.();
  }, [externalEditWeaponId, weapons, characters, onConsumeExternalEditWeapon]);

  const resetSkinForm = () => {
    setEditingSkinId(null);
    setSkinName('');
    setCharacter('Genevieve');
    setTheme('Lễ Hội Ánh Sao');
    setTier(5);
    setAcqType('gacha');
    setPriceAmount('999');
    setOriginalPrice('');
    setPriceCurrency('gacha_points');
    setBannerId(banners[0]?.id || 'banner-heartful-limit');
    setTagline('');
    setDescription('');
    setEffectSummary('');
    setVersionAdded('Ver 2.4');
    setSpecialTagCrystal(false);
    setSpecialTagBattlePass(false);
    setCrystalGemCost('1');
    setImageUrl('');
    setFormError('');
  };

  const startEditSkin = (skin: Skin) => {
    setAdminTab('skins');
    setEditingSkinId(skin.id);
    setSkinName(skin.name);
    setCharacter(skin.character);
    setTheme(skin.theme || 'Lễ Hội Ánh Sao');
    setTier(skin.tier);
    setAcqType(skin.acquisitionType);
    setPriceAmount(
      String(
        skin.acquisitionType === 'gacha'
          ? skin.gachaPointCost ?? skin.priceAmount
          : skin.priceAmount
      )
    );
    setOriginalPrice(skin.originalPrice ? String(skin.originalPrice) : '');
    setPriceCurrency(skin.priceCurrency);
    setBannerId(skin.bannerId || banners[0]?.id || 'banner-heartful-limit');
    setTagline(skin.tagline || '');
    setDescription(skin.description || '');
    setEffectSummary(skin.effectSummary || '');
    setVersionAdded(skin.versionAdded || 'Ver 2.4');
    setSpecialTagCrystal(skin.specialTag === 'crystal' || skin.tier === 'crystal');
    setSpecialTagBattlePass(skin.specialTag === 'battle_pass');
    setCrystalGemCost(
      skin.crystalGemCost && skin.crystalGemCost > 0
        ? String(skin.crystalGemCost)
        : '1'
    );
    setImageUrl(skin.imageUrl);
    setFormError('');
    setFormSuccess('');
    skinFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTypeChange = (nextType: SkinAcquisitionType) => {
    setAcqType(nextType);
    if (nextType === 'gacha') {
      setPriceCurrency('gacha_points');
      if (!editingSkinId) setPriceAmount('999');
    } else if (nextType === 'free') {
      setPriceCurrency('stone_normal');
      setPriceAmount('0');
    } else if (nextType === 'special') {
      setPriceCurrency('stone_star');
      if (!editingSkinId) {
        setPriceAmount('360');
      }
    } else {
      setPriceCurrency('stone_normal');
      if (!editingSkinId) {
        setPriceAmount('980');
      }
    }
  };

  const handleSkinDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingSkin(false);
    const extracted = await extractImageFromDrop(e.dataTransfer);
    if (extracted) {
      setImageUrl(extracted);
      setFormError('');
    } else {
      setFormError('Không nhận diện được ảnh kéo thả. Hãy kéo file ảnh hoặc ảnh từ tab khác.');
    }
  };

  const handleSkinFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file);
    setImageUrl(dataUrl);
    setFormError('');
  };

  const handleSkinPaste = async (e: React.ClipboardEvent, allowText = false) => {
    const extracted = await extractImageFromClipboard(e, allowText);
    if (extracted) {
      setImageUrl(extracted);
      setFormError('');
    }
  };

  const submitSkin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSuccess('');
    if (!skinName.trim()) {
      setFormError('Vui lòng nhập tên trang phục.');
      return;
    }
    if (!character.trim()) {
      setFormError('Vui lòng nhập tên nhân vật.');
      return;
    }
    if (!imageUrl.trim()) {
      setFormError('Vui lòng kéo thả hoặc chọn ảnh trang phục.');
      return;
    }
    const rawNum = Number(priceAmount);
    const parsedPrice =
      acqType === 'free'
        ? 0
        : acqType === 'gacha'
          ? Math.max(1, Number.isFinite(rawNum) && rawNum > 0 ? rawNum : 999)
          : Math.max(0, Number.isFinite(rawNum) && priceAmount.trim() !== '' ? rawNum : 980);
    const parsedGachaCost =
      !isCrystalForm && acqType === 'gacha' ? parsedPrice : undefined;
    const resolvedBannerId = isCrystalForm
      ? 'banner-crystal-permanent'
      : acqType === 'gacha'
        ? bannerId
        : undefined;
    const parsedOrig = originalPrice.trim() ? Number(originalPrice) : undefined;
    const cleanTheme = theme.trim() || 'Lễ Hội Ánh Sao';
    const parsedGemCost = isCrystalForm
      ? Math.max(1, Math.round(Number(crystalGemCost) || 1))
      : undefined;
    const resolvedCurrency: CurrencyKind = isCrystalForm
      ? 'crystal_gem'
      : acqType === 'gacha'
        ? 'gacha_points'
        : acqType === 'special'
          ? 'stone_star'
          : 'stone_normal';
    const defaultTypeLabel =
      isCrystalForm
        ? 'Skin Tag Crystal'
        : acqType === 'gacha'
          ? 'Skin Gacha'
          : acqType === 'free' || parsedPrice === 0
            ? 'Skin Miễn Phí'
            : acqType === 'special'
              ? 'Skin Đặc Biệt'
              : 'Skin Thường';

    if (editingSkinId) {
      const existing = skins.find((s) => s.id === editingSkinId);
      const updatedSkin: Skin = {
        ...(existing || {
          id: editingSkinId,
          releaseDate: new Date().toISOString().slice(0, 10),
        }),
        name: skinName.trim(),
        character: character.trim(),
        theme: cleanTheme,
        tier: specialTagBattlePass ? 5 : tier,
        acquisitionType: isCrystalForm ? 'gacha' : specialTagBattlePass ? 'special' : acqType,
        priceAmount: isCrystalForm ? parsedGemCost ?? 1 : parsedPrice,
        originalPrice:
          !isCrystalForm && acqType !== 'gacha' && parsedOrig && parsedOrig > parsedPrice
            ? parsedOrig
            : undefined,
        priceCurrency: resolvedCurrency,
        gachaPointCost: parsedGachaCost,
        bannerId: resolvedBannerId,
        specialTag: isCrystalForm ? 'crystal' : specialTagBattlePass ? 'battle_pass' : undefined,
        crystalGemCost: parsedGemCost,
        imageUrl: imageUrl.trim(),
        tagline:
          tagline.trim() ||
          `Chủ đề ${cleanTheme} · ${defaultTypeLabel} ${formatSkinTierLabel(tier)}`,
        description:
          description.trim() ||
          tagline.trim() ||
          `Trang phục ${formatSkinTierLabel(tier)} của ${character.trim()} thuộc chủ đề ${cleanTheme}.`,
        effectSummary: effectSummary.trim() || existing?.effectSummary,
        versionAdded: versionAdded.trim() || existing?.versionAdded || 'Ver 2.4',
      };
      onUpdateSkin(updatedSkin);
      resetSkinForm();
      setFormSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất sửa "${updatedSkin.name}" lên hàng chờ QTV duyệt!`
          : `Đã cập nhật trang phục "${updatedSkin.name}"!`
      );
      return;
    }

    const newSkin: Skin = {
      id: `skin-custom-${Date.now()}`,
      name: skinName.trim(),
      character: character.trim(),
      theme: cleanTheme,
      tier: specialTagBattlePass ? 5 : tier,
      acquisitionType: isCrystalForm ? 'gacha' : specialTagBattlePass ? 'special' : acqType,
      priceAmount: isCrystalForm ? parsedGemCost ?? 1 : parsedPrice,
      originalPrice:
        !isCrystalForm && acqType !== 'gacha' && parsedOrig && parsedOrig > parsedPrice
          ? parsedOrig
          : undefined,
      priceCurrency: resolvedCurrency,
      gachaPointCost: parsedGachaCost,
      bannerId: resolvedBannerId,
      specialTag: isCrystalForm ? 'crystal' : specialTagBattlePass ? 'battle_pass' : undefined,
      crystalGemCost: parsedGemCost,
      imageUrl: imageUrl.trim(),
      tagline:
        tagline.trim() ||
        `Chủ đề ${cleanTheme} · ${defaultTypeLabel} ${formatSkinTierLabel(tier)}`,
      description:
        description.trim() ||
        tagline.trim() ||
        `Trang phục ${formatSkinTierLabel(tier)} của ${character.trim()} thuộc chủ đề ${cleanTheme}.`,
      effectSummary:
        effectSummary.trim() || 'Kèm Avatar nhân vật & Hiệu ứng sảnh chờ',
      versionAdded: versionAdded.trim() || 'Ver 2.4',
      releaseDate: new Date().toISOString().slice(0, 10),
    };

    onAddSkin(newSkin);
    setAdminSkinPage(1);
    resetSkinForm();
    setFormSuccess(
      isApprovalContributor
        ? `Đã gửi đề xuất "${newSkin.name}" lên hàng chờ QTV duyệt!`
        : `Đã thêm trang phục "${newSkin.name}" vào danh sách!`
    );
  };

  const handleCharDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingChar(false);
    const extracted = await extractImageFromDrop(e.dataTransfer);
    if (extracted) {
      setCharDraft((prev) => ({ ...prev, avatarUrl: extracted }));
      setCharDirty(true);
      setCharError('');
    }
  };

  const handleCharFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file);
    setCharDraft((prev) => ({ ...prev, avatarUrl: dataUrl }));
    setCharDirty(true);
    setCharError('');
  };

  const handleCharPaste = async (e: React.ClipboardEvent, allowText = false) => {
    const extracted = await extractImageFromClipboard(e, allowText);
    if (extracted) {
      setCharDraft((prev) => ({ ...prev, avatarUrl: extracted }));
      setCharDirty(true);
      setCharError('');
    }
  };

  const handleCharE6Drop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingCharE6(false);
    const extracted = await extractImageFromDrop(e.dataTransfer, 1400, 0.88, 'image/webp');
    if (extracted) {
      setCharDraft((prev) => ({ ...prev, e6ImageUrl: extracted }));
      setCharDirty(true);
      setCharError('');
    }
  };

  const handleCharE6FilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file, 1400, 0.88, 'image/webp');
    setCharDraft((prev) => ({ ...prev, e6ImageUrl: dataUrl }));
    setCharDirty(true);
    setCharError('');
  };

  const handleCharE6Paste = async (e: React.ClipboardEvent, allowText = false) => {
    const extracted = await extractImageFromClipboard(
      e,
      allowText,
      1400,
      0.88,
      'image/webp'
    );
    if (extracted) {
      setCharDraft((prev) => ({ ...prev, e6ImageUrl: extracted }));
      setCharDirty(true);
      setCharError('');
    }
  };

  const handleDeleteCurrentChar = () => {
    const lookup = (editingCharOriginalName || charDraft.name.trim()).toLowerCase();
    const existing = characters.find((c) => c.name.toLowerCase() === lookup);
    if (!existing) return;
    onDeleteCharacter(existing.name);
    const remaining = characters.filter(
      (c) => c.name.toLowerCase() !== existing.name.toLowerCase()
    );
    const nextChar = remaining[0] || {
      name: '',
      title: '',
      rarity: 5 as SkinTier,
      element: 'Gió · Tinh Tú',
      elementKey: 'quantum' as ElementKey,
      role: 'Chủ Lực',
      combatRoleKey: 'attacker' as CombatRoleKey,
      faction: 'Aurelle Studio',
      nation: '',
      species: '',
      versionAdded: '1.0',
      cv: '',
      birthday: '',
      avatarUrl: '',
      e6ImageUrl: '',
      bio: '',
      bonds: [],
      recommendedTeams: [],
    };
    setCharDraft(nextChar);
    setEditingCharOriginalName(remaining[0]?.name || null);
    setCharDirty(false);
    setCharError('');
    setCharSuccess(`Đã xóa nhân vật "${existing.name}".`);
  };

  const resetTeamBuilder = (primaryCharName?: string) => {
    setEditingTeamId(null);
    setTeamNameDraft('');
    setTeamArchetypeDraft('');
    setTeamNoteDraft('');
    setTeamSlotsDraft([
      {
        characterName: (primaryCharName ?? charDraft.name).trim() || characters[0]?.name || '',
        role: 'DPS Chính',
        weaponName: '',
      },
      { characterName: '', role: 'Hỗ Trợ / Buff', weaponName: '' },
    ]);
  };

  const startEditCharTeam = (team: CharacterTeamComp) => {
    setEditingTeamId(team.id);
    setTeamNameDraft(team.name);
    setTeamArchetypeDraft(team.archetype || '');
    setTeamNoteDraft(team.strategyNote || '');
    setTeamSlotsDraft(
      team.slots.length > 0
        ? team.slots.map((s) => ({ ...s }))
        : [{ characterName: charDraft.name.trim(), role: 'DPS Chính', weaponName: '' }]
    );
    setCharError('');
  };

  const handleSaveCharTeam = () => {
    const cleanName = teamNameDraft.trim();
    const validSlots = teamSlotsDraft
      .filter((s) => s.characterName.trim())
      .slice(0, 4)
      .map((s) => {
        const cleanAlts = Array.from(
          new Set(
            (s.altCharacters || [])
              .map((a) => a.trim().slice(0, 80))
              .filter(
                (a) =>
                  a.length > 0 &&
                  a.toLowerCase() !== s.characterName.trim().toLowerCase()
              )
          )
        ).slice(0, 4);
        return {
          characterName: s.characterName.trim().slice(0, 80),
          role: s.role.trim().slice(0, 50) || 'Thành viên',
          ...(s.weaponName?.trim() ? { weaponName: s.weaponName.trim().slice(0, 120) } : {}),
          ...(s.note?.trim() ? { note: s.note.trim().slice(0, 160) } : {}),
          ...(cleanAlts.length > 0 ? { altCharacters: cleanAlts } : {}),
        };
      });

    if (!cleanName) {
      setCharError('Vui lòng nhập tên đội hình đề xuất.');
      return;
    }
    if (validSlots.length === 0) {
      setCharError('Đội hình cần ít nhất 1 thành viên hợp lệ.');
      return;
    }

    const nextTeam: CharacterTeamComp = {
      id: editingTeamId || `team-${Date.now()}`,
      name: cleanName.slice(0, 120),
      ...(teamArchetypeDraft.trim() ? { archetype: teamArchetypeDraft.trim().slice(0, 60) } : {}),
      ...(teamNoteDraft.trim() ? { strategyNote: teamNoteDraft.trim().slice(0, 500) } : {}),
      slots: validSlots,
    };

    const existingTeams = charDraft.recommendedTeams || [];
    const nextTeams = editingTeamId
      ? existingTeams.map((t) => (t.id === editingTeamId ? nextTeam : t))
      : [...existingTeams, nextTeam];

    setCharDraft((p) => ({
      ...p,
      recommendedTeams: sanitizeRecommendedTeams(nextTeams),
    }));
    setCharDirty(true);
    setCharError('');
    resetTeamBuilder();
  };

  const handleRemoveCharTeam = (teamId: string) => {
    setCharDraft((p) => ({
      ...p,
      recommendedTeams: (p.recommendedTeams || []).filter((t) => t.id !== teamId),
    }));
    if (editingTeamId === teamId) resetTeamBuilder();
    setCharDirty(true);
  };

  const handleAddCharBond = () => {
    const resolvedTarget =
      bondTargetSelect === '__custom__'
        ? bondCustomTarget.trim()
        : (bondTargetSelect || bondCustomTarget).trim();
    const resolvedRelation = bondRelation.trim();
    if (!resolvedTarget) {
      setCharError('Vui lòng chọn hoặc nhập tên nhân vật liên kết cho Bond.');
      return;
    }
    if (!resolvedRelation) {
      setCharError('Vui lòng nhập hoặc chọn vai trò mối quan hệ (VD: Tri kỷ, Đối thủ, Đồng đội).');
      return;
    }
    if (resolvedTarget.toLowerCase() === charDraft.name.trim().toLowerCase()) {
      setCharError('Không thể tự tạo Bond với chính nhân vật đang chỉnh sửa.');
      return;
    }
    const nextBond: CharacterBond = {
      targetName: resolvedTarget.slice(0, 80),
      relation: resolvedRelation.slice(0, 60),
      ...(bondNote.trim() ? { note: bondNote.trim().slice(0, 300) } : {}),
    };
    const merged = sanitizeCharacterBonds([...(charDraft.bonds || []), nextBond]);
    setCharDraft((p) => ({ ...p, bonds: merged }));
    setCharDirty(true);
    setCharError('');
    setBondTargetSelect('');
    setBondCustomTarget('');
    setBondRelation('');
    setBondNote('');
  };

  const handleRemoveCharBond = (idx: number) => {
    setCharDraft((p) => ({
      ...p,
      bonds: (p.bonds || []).filter((_, i) => i !== idx),
    }));
    setCharDirty(true);
  };

  const openOrCreateMainDraft = () => {
    const existingMain = characters.find(
      (c) => resolveCharacterKind(c) === 'protagonist' || c.name.trim().toLowerCase() === 'main'
    );
    if (existingMain) {
      const normalizedForms =
        existingMain.elementForms && existingMain.elementForms.length > 0
          ? existingMain.elementForms
          : createDefaultMainProfile().elementForms;
      setCharDraft({
        ...existingMain,
        characterKind: 'protagonist',
        elementForms: normalizedForms,
      });
      setEditingCharOriginalName(existingMain.name);
      setCharDirty(false);
      setCharError('');
      setCharSuccess('Đang mở hồ sơ Main (Đa Hệ). Bạn có thể thêm hoặc sửa các Form Hệ bên dưới.');
      resetTeamBuilder(existingMain.name);
      return;
    }
    const mainDraft = createDefaultMainProfile();
    setEditingCharOriginalName(null);
    setCharDraft(mainDraft);
    setCharDirty(true);
    setCharError('');
    setCharSuccess(
      'Đã tạo mẫu Main (Đa Hệ). Hãy tải ảnh, chỉnh các Form Hệ và bấm Lưu Hồ Sơ Nhân Vật.'
    );
    resetTeamBuilder(mainDraft.name);
  };

  const handleSwitchCharKind = (nextKind: CharacterSpecialKind) => {
    setCharDraft((prev) => {
      if (nextKind === 'protagonist') {
        const existingForms = sanitizeCharacterElementForms(prev.elementForms);
        if (existingForms.length > 0) {
          return {
            ...prev,
            characterKind: 'protagonist',
            avatarUrl: '',
            e6ImageUrl: undefined,
            elementForms: existingForms,
          };
        }
        const firstElKey = resolveCharacterElementKey(prev);
        const secondElKey: ElementKey = firstElKey === 'fire' ? 'quantum' : 'fire';
        const baseName = prev.name.trim() || 'Main';
        return {
          ...prev,
          name: baseName,
          characterKind: 'protagonist',
          avatarUrl: '',
          e6ImageUrl: undefined,
          elementForms: [
            {
              id: `form-${firstElKey}-1`,
              formName: `${baseName} · ${ELEMENT_META[firstElKey].label}`,
              elementKey: firstElKey,
              elementLabel: ELEMENT_META[firstElKey].label,
              combatRoleKey: resolveCharacterCombatRoleKey(prev),
              roleLabel: prev.role.trim() || undefined,
              versionAdded: prev.versionAdded?.trim() || '1.0',
              avatarUrl: prev.avatarUrl.trim() || undefined,
              e6ImageUrl: prev.e6ImageUrl?.trim() || undefined,
            },
            {
              id: `form-${secondElKey}-2`,
              formName: `${baseName} · ${ELEMENT_META[secondElKey].label}`,
              elementKey: secondElKey,
              elementLabel: ELEMENT_META[secondElKey].label,
              combatRoleKey: 'attacker',
              versionAdded: prev.versionAdded?.trim() || '1.1',
            },
          ],
        };
      }
      return {
        ...prev,
        characterKind: 'standard',
      };
    });
    setCharDirty(true);
    setCharError('');
  };

  const handleAddMainElementForm = () => {
    setCharDraft((prev) => {
      const current = sanitizeCharacterElementForms(prev.elementForms);
      if (current.length >= 7) return prev;
      const usedKeys = new Set(current.map((f) => f.elementKey));
      const nextEl = ELEMENT_LIST.find((e) => !usedKeys.has(e.key)) || ELEMENT_LIST[0];
      const baseName = prev.name.trim() || 'Main';
      const newForm: CharacterElementForm = {
        id: `form-${nextEl.key}-${Date.now().toString().slice(-4)}`,
        formName: `${baseName} · Hệ ${nextEl.label}`,
        elementKey: nextEl.key,
        elementLabel: nextEl.label,
        combatRoleKey: resolveCharacterCombatRoleKey(prev),
        versionAdded: prev.versionAdded?.trim() || '1.0',
      };
      return {
        ...prev,
        characterKind: 'protagonist',
        elementForms: [...current, newForm],
      };
    });
    setCharDirty(true);
  };

  const handleUpdateMainElementForm = (
    idx: number,
    patch: Partial<CharacterElementForm>
  ) => {
    setCharDraft((prev) => {
      const current = [...(prev.elementForms || [])];
      if (!current[idx]) return prev;
      current[idx] = { ...current[idx], ...patch };
      return {
        ...prev,
        elementForms: current,
      };
    });
    setCharDirty(true);
  };

  const handleRemoveMainElementForm = (idx: number) => {
    setCharDraft((prev) => {
      const current = [...(prev.elementForms || [])];
      if (current.length <= 1) return prev;
      return {
        ...prev,
        elementForms: current.filter((_, i) => i !== idx),
      };
    });
    setCharDirty(true);
  };

  const handleMainFormFilePick = async (
    idx: number,
    field: 'avatarUrl' | 'e6ImageUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isE6 = field === 'e6ImageUrl';
    const dataUrl = await readFileAsOptimizedDataUrl(
      file,
      isE6 ? 1200 : 900,
      isE6 ? 0.86 : 0.84,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    handleUpdateMainElementForm(idx, { [field]: dataUrl });
    e.target.value = '';
  };

  const handleMainFormDrop = async (
    idx: number,
    field: 'avatarUrl' | 'e6ImageUrl',
    e: React.DragEvent
  ) => {
    e.preventDefault();
    const isE6 = field === 'e6ImageUrl';
    const extracted = await extractImageFromDrop(
      e.dataTransfer,
      isE6 ? 1200 : 900,
      isE6 ? 0.86 : 0.84,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    if (extracted) {
      handleUpdateMainElementForm(idx, { [field]: extracted });
    }
  };

  const handleMainFormPaste = async (
    idx: number,
    field: 'avatarUrl' | 'e6ImageUrl',
    e: React.ClipboardEvent
  ) => {
    const isE6 = field === 'e6ImageUrl';
    const extracted = await extractImageFromClipboard(
      e,
      true,
      isE6 ? 1200 : 900,
      isE6 ? 0.86 : 0.84,
      isE6 ? 'image/webp' : 'image/jpeg'
    );
    if (extracted) {
      handleUpdateMainElementForm(idx, { [field]: extracted });
    }
  };

  const submitCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    setCharSuccess('');
    if (!charDraft.name.trim()) {
      setCharError('Vui lòng nhập tên nhân vật.');
      return;
    }
    const resolvedKind = resolveCharacterKind(charDraft);
    const cleanForms =
      resolvedKind === 'protagonist'
        ? sanitizeCharacterElementForms(charDraft.elementForms)
        : undefined;
    const cleanPartners =
      resolvedKind === 'duo'
        ? sanitizeCharacterDuoPartners(charDraft.duoPartners)
        : undefined;

    if (
      resolvedKind === 'protagonist' &&
      (!cleanForms || cleanForms.length === 0)
    ) {
      setCharError('Vui lòng thêm ít nhất 1 Form Hệ cho Main.');
      return;
    }

    if (
      resolvedKind === 'standard' &&
      !charDraft.avatarUrl.trim()
    ) {
      setCharError('Vui lòng chọn, kéo thả hoặc dán ảnh nhân vật.');
      return;
    }
    setCharError('');
    const isProtagonist =
      resolvedKind === 'protagonist' && Boolean(cleanForms && cleanForms.length > 0);
    const resolvedElKey = isProtagonist
      ? cleanForms![0].elementKey
      : resolveCharacterElementKey(charDraft);
    const resolvedRoleKey =
      resolvedKind === 'duo'
        ? 'summoner'
        : isProtagonist
          ? resolveMainFormCombatRoleKey(cleanForms![0], charDraft)
          : resolveCharacterCombatRoleKey(charDraft);
    const cleanE6 = isProtagonist ? undefined : charDraft.e6ImageUrl?.trim();
    const cleanNation = charDraft.nation?.trim();
    const cleanSpecies = charDraft.species?.trim();
    const cleanVersion = isProtagonist
      ? cleanForms![0].versionAdded?.trim()
      : charDraft.versionAdded?.trim();
    const cleanBonds = sanitizeCharacterBonds(charDraft.bonds);
    const cleanTeams = sanitizeRecommendedTeams(charDraft.recommendedTeams);
    const cleanRecWeapons = sanitizeRecommendedWeaponIds(charDraft.recommendedWeaponIds);
    const cleanKit = sanitizeCharacterKit(charDraft.kit);
    const derivedElementText = isProtagonist
      ? `Đa Hệ (${Array.from(new Set(cleanForms!.map((f) => ELEMENT_META[f.elementKey].label))).join(' · ')})`
      : charDraft.element.trim() || ELEMENT_META[resolvedElKey].label;
    const derivedRoleText = isProtagonist
      ? cleanForms![0].roleLabel || COMBAT_ROLE_META[resolvedRoleKey].sublabel
      : charDraft.role.trim() || 'Chủ Lực';
    const savedProfile: CharacterProfile = {
      ...charDraft,
      name: charDraft.name.trim(),
      title: charDraft.title.trim() || 'Thành Viên Atelier',
      characterKind: resolvedKind,
      element: derivedElementText,
      elementKey: resolvedElKey,
      role: derivedRoleText,
      combatRoleKey: resolvedRoleKey,
      faction: charDraft.faction.trim() || 'Aurelle Studio',
      nation: cleanNation || undefined,
      species: cleanSpecies || undefined,
      versionAdded: cleanVersion || undefined,
      cv: charDraft.cv.trim() || 'Đang cập nhật',
      birthday: charDraft.birthday.trim() || '—',
      avatarUrl: isProtagonist ? '' : charDraft.avatarUrl.trim(),
      e6ImageUrl: cleanE6 || undefined,
      bio: charDraft.bio.trim() || `Hồ sơ nhân vật ${charDraft.name.trim()}.`,
      bonds: cleanBonds.length > 0 ? cleanBonds : undefined,
      recommendedTeams: cleanTeams.length > 0 ? cleanTeams : undefined,
      recommendedWeaponIds: cleanRecWeapons.length > 0 ? cleanRecWeapons : undefined,
      kit: cleanKit,
      elementForms: cleanForms && cleanForms.length > 0 ? cleanForms : undefined,
      duoPartners: cleanPartners && cleanPartners.length > 0 ? cleanPartners : undefined,
    };
    onSaveCharacter(savedProfile, editingCharOriginalName || undefined);
    setEditingCharOriginalName(savedProfile.name);
    setCharDraft(savedProfile);
    setCharDirty(false);
    setCharSuccess(
      isApprovalContributor
        ? `Đã gửi đề xuất hồ sơ "${savedProfile.name}" (gồm Phiên bản, Đội hình, Bond/E6) lên hàng chờ QTV duyệt!`
        : `Đã lưu hồ sơ nhân vật "${savedProfile.name}"!`
    );
  };

  // Weapon Arsenal handlers
  const resetWeaponForm = () => {
    setEditingWeaponId(null);
    setWeaponName('');
    setWeaponRarity(5);
    setWeaponCombatRoleKey('attacker');
    setWeaponType(DEFAULT_WEAPON_TYPES[0]);
    setWeaponElementKey('');
    setWeaponSignatureChar('');
    setWeaponVersionAdded('1.0');
    setWeaponImageUrl('');
    setWeaponStats([
      { label: 'ATK Cơ Bản', value: '608' },
      { label: 'ST Bạo Kích', value: '+66.2%' },
    ]);
    setWeaponPassiveName('');
    setWeaponPassiveDesc('');
    setWeaponDescription('');
    setWeaponError('');
  };

  const startEditWeapon = (wp: WeaponProfile) => {
    setEditingWeaponId(wp.id);
    setWeaponName(wp.name);
    setWeaponRarity(normalizeWeaponRarity(wp.rarity));
    setWeaponCombatRoleKey(resolveWeaponCombatRoleKey(wp, characters));
    setWeaponType(wp.weaponType || DEFAULT_WEAPON_TYPES[0]);
    setWeaponElementKey(wp.elementKey && isValidElementKey(wp.elementKey) ? wp.elementKey : '');
    setWeaponSignatureChar(wp.signatureCharacter || '');
    setWeaponVersionAdded(wp.versionAdded || '1.0');
    setWeaponImageUrl(wp.imageUrl || '');
    setWeaponStats(
      wp.stats.length > 0
        ? wp.stats.map((s) => ({ ...s }))
        : [{ label: 'ATK Cơ Bản', value: '510' }]
    );
    setWeaponPassiveName(wp.passiveName || '');
    setWeaponPassiveDesc(wp.passiveDescription || '');
    setWeaponDescription(wp.description || '');
    setWeaponError('');
    setWeaponSuccess('');
    weaponSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleWeaponDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingWeapon(false);
    const extracted = await extractImageFromDrop(e.dataTransfer, 900, 0.88, 'image/webp');
    if (extracted) {
      setWeaponImageUrl(extracted);
      setWeaponError('');
    }
  };

  const handleWeaponFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file, 900, 0.88, 'image/webp');
    setWeaponImageUrl(dataUrl);
    setWeaponError('');
  };

  const handleWeaponPaste = async (e: React.ClipboardEvent, allowText = false) => {
    const extracted = await extractImageFromClipboard(e, allowText, 900, 0.88, 'image/webp');
    if (extracted) {
      setWeaponImageUrl(extracted);
      setWeaponError('');
    }
  };

  const handleAddWeaponStatRow = (presetLabel?: string) => {
    if (weaponStats.length >= 10) return;
    setWeaponStats((prev) => [...prev, { label: presetLabel || '', value: '' }]);
  };

  const handleUpdateWeaponStatRow = (
    idx: number,
    patch: Partial<WeaponStatEntry>
  ) => {
    setWeaponStats((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const handleRemoveWeaponStatRow = (idx: number) => {
    setWeaponStats((prev) => prev.filter((_, i) => i !== idx));
  };

  const submitWeapon = (e: React.FormEvent) => {
    e.preventDefault();
    setWeaponSuccess('');
    if (!weaponName.trim()) {
      setWeaponError('Vui lòng nhập tên Odoramenta.');
      return;
    }
    const cleanStats = sanitizeWeaponStats(weaponStats);
    if (cleanStats.length === 0) {
      setWeaponError('Vui lòng nhập ít nhất 1 dòng chỉ số cho Odoramenta (VD: ATK Cơ Bản 608).');
      return;
    }
    setWeaponError('');

    const existing = editingWeaponId
      ? weapons.find((w) => w.id === editingWeaponId)
      : undefined;
    const slug = weaponName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = editingWeaponId || `wp-${slug || 'custom'}-${Date.now().toString().slice(-5)}`;

    const payload: WeaponProfile = {
      id,
      name: weaponName.trim().slice(0, 120),
      rarity: weaponRarity,
      weaponType: weaponType.trim().slice(0, 60) || DEFAULT_WEAPON_TYPES[0],
      combatRoleKey: weaponCombatRoleKey,
      ...(weaponElementKey ? { elementKey: weaponElementKey } : {}),
      ...(weaponSignatureChar.trim()
        ? { signatureCharacter: weaponSignatureChar.trim().slice(0, 80) }
        : {}),
      ...(weaponVersionAdded.trim()
        ? { versionAdded: weaponVersionAdded.trim().slice(0, 40) }
        : {}),
      imageUrl: weaponImageUrl.trim(),
      stats: cleanStats,
      ...(weaponPassiveName.trim()
        ? { passiveName: weaponPassiveName.trim().slice(0, 120) }
        : {}),
      passiveDescription:
        weaponPassiveDesc.trim().slice(0, 2000) ||
        'Đang cập nhật mô tả hiệu ứng nội tại Odoramenta.',
      ...(weaponDescription.trim()
        ? { description: weaponDescription.trim().slice(0, 1200) }
        : {}),
      releaseDate: existing?.releaseDate || new Date().toISOString().slice(0, 10),
    };

    onSaveWeapon(payload);
    setWeaponSuccess(
      isApprovalContributor
        ? `Đã gửi đề xuất Odoramenta "${payload.name}" lên hàng chờ QTV duyệt!`
        : editingWeaponId
          ? `Đã lưu thay đổi Odoramenta "${payload.name}"!`
          : `Đã thêm Odoramenta "${payload.name}" vào Kho Odoramenta!`
    );
    resetWeaponForm();
  };

  const estimateSkinBaseValue = (
    sk: Skin | undefined,
    targetCurrency: 'stone_normal' | 'stone_star'
  ) => {
    if (!sk) return targetCurrency === 'stone_star' ? 360 : 1200;
    if (sk.acquisitionType === 'free' || (sk.acquisitionType !== 'gacha' && sk.priceAmount === 0)) {
      return 0;
    }
    const raw = sk.originalPrice || sk.priceAmount;
    if (sk.acquisitionType === 'gacha') {
      return targetCurrency === 'stone_star' ? 450 : 1680;
    }
    if (sk.priceCurrency === targetCurrency) return raw;
    if (sk.priceCurrency === 'stone_star' && targetCurrency === 'stone_normal') {
      return Math.round(raw * 3);
    }
    if (sk.priceCurrency === 'stone_normal' && targetCurrency === 'stone_star') {
      return Math.max(100, Math.round(raw / 3));
    }
    return raw;
  };

  const applyComboPercent = (percent: number, customBase?: number) => {
    const base = customBase ?? Math.max(10, Number(comboOriginalPrice) || 2000);
    const discounted = Math.max(1, Math.round((base * (100 - percent)) / 100));
    setComboPrice(String(discounted));
    setComboBadgeLabel(`Giảm ${percent}%`);
  };

  const handleComboSkinsChange = (
    nextId1: string,
    nextId2: string,
    nextCurrency: 'stone_normal' | 'stone_star'
  ) => {
    const s1 = skins.find((s) => s.id === nextId1);
    const s2 = skins.find((s) => s.id === nextId2);
    const suggestedOrig =
      estimateSkinBaseValue(s1, nextCurrency) +
      estimateSkinBaseValue(s2, nextCurrency);
    setComboOriginalPrice(String(suggestedOrig));
    const discounted = Math.max(1, Math.round(suggestedOrig * 0.75));
    setComboPrice(String(discounted));
    setComboBadgeLabel('Giảm 25%');
  };

  const resetComboForm = () => {
    setEditingComboId(null);
    setComboTitle('');
    setComboDesc('');
    setComboSkin1Id(skins[0]?.id || '');
    setComboSkin2Id(skins[1]?.id || skins[0]?.id || '');
    setComboCurrency('stone_normal');
    setComboOriginalPrice('2260');
    setComboPrice('1580');
    setComboBadgeLabel('Giảm 30%');
    setComboEndLabel('14 ngày');
    setComboError('');
  };

  const startEditCombo = (combo: SkinCombo) => {
    setEditingComboId(combo.id);
    setComboTitle(combo.title);
    setComboDesc(combo.description);
    setComboSkin1Id(combo.skinIds[0] || skins[0]?.id || '');
    setComboSkin2Id(combo.skinIds[1] || combo.skinIds[0] || skins[1]?.id || '');
    setComboCurrency(combo.priceCurrency);
    setComboOriginalPrice(String(combo.originalTotalPrice));
    setComboPrice(String(combo.comboPrice));
    setComboBadgeLabel(combo.badgeLabel || 'Combo Ưu Đãi');
    setComboEndLabel(combo.discountEndLabel || '');
    setComboError('');
  };

  const submitCombo = (e: React.FormEvent) => {
    e.preventDefault();
    setComboError('');
    if (!comboSkin1Id || !comboSkin2Id || comboSkin1Id === comboSkin2Id) {
      setComboError('Vui lòng chọn 2 trang phục khác nhau cho Combo.');
      return;
    }
    const s1 = skins.find((s) => s.id === comboSkin1Id);
    const s2 = skins.find((s) => s.id === comboSkin2Id);
    const origNum = Math.max(2, Number(comboOriginalPrice) || 2000);
    const saleNum = Math.max(1, Number(comboPrice) || 1400);
    const pct =
      origNum > saleNum ? Math.round(((origNum - saleNum) / origNum) * 100) : 0;

    const payload: SkinCombo = {
      id: editingComboId || `combo-${Date.now()}`,
      title:
        comboTitle.trim() ||
        `Combo ${s1?.character || 'Skin 1'} & ${s2?.character || 'Skin 2'}`,
      description:
        comboDesc.trim() ||
        `Gói ưu đãi gồm ${s1?.name || 'Skin 1'} và ${s2?.name || 'Skin 2'}.`,
      skinIds: [comboSkin1Id, comboSkin2Id],
      priceCurrency: comboCurrency,
      originalTotalPrice: origNum,
      comboPrice: saleNum,
      badgeLabel:
        comboBadgeLabel.trim() || (pct > 0 ? `Giảm ${pct}%` : 'Combo 2 Skin'),
      discountEndLabel: comboEndLabel.trim() || undefined,
    };

    if (editingComboId) {
      onUpdateCombo(payload);
      setComboSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất sửa combo "${payload.title}" lên QTV duyệt!`
          : `Đã lưu thay đổi combo "${payload.title}"!`
      );
    } else {
      onAddCombo(payload);
      setComboSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất combo "${payload.title}" lên QTV duyệt!`
          : `Đã tạo & lưu combo "${payload.title}"!`
      );
    }
    resetComboForm();
  };

  const handleNewsDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingNews(false);
    const extracted = await extractImageFromDrop(e.dataTransfer);
    if (extracted) {
      setNewsImageUrl(extracted);
      setNewsError('');
    }
  };

  const handleNewsFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file);
    setNewsImageUrl(dataUrl);
    setNewsError('');
  };

  const handleNewsPaste = async (e: React.ClipboardEvent) => {
    const extracted = await extractImageFromClipboard(e, true);
    if (extracted) {
      setNewsImageUrl(extracted);
      setNewsError('');
    }
  };

  const resetNewsForm = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsKicker('Cập Nhật Trang Phục');
    setNewsSubtitle('');
    setNewsImageUrl('');
    setNewsTargetTab('gacha');
    setNewsTargetBannerId(banners[0]?.id || 'banner-heartful-limit');
    setNewsError('');
  };

  const startEditNews = (slide: NewsSlide) => {
    setEditingNewsId(slide.id);
    setNewsTitle(slide.title);
    setNewsKicker(slide.kicker);
    setNewsSubtitle(slide.subtitle);
    setNewsImageUrl(slide.imageUrl);
    setNewsTargetTab(slide.targetTab);
    setNewsTargetBannerId(slide.targetBannerId || banners[0]?.id || 'banner-heartful-limit');
    setNewsError('');
    setNewsSuccess('');
  };

  const submitNews = (e: React.FormEvent) => {
    e.preventDefault();
    setNewsSuccess('');
    if (!newsTitle.trim()) {
      setNewsError('Vui lòng nhập tiêu đề tin tức.');
      return;
    }
    if (!newsImageUrl.trim()) {
      setNewsError('Vui lòng chọn hoặc kéo thả ảnh banner tin tức.');
      return;
    }
    setNewsError('');
    const actionLabel =
      newsTargetTab === 'gacha'
        ? 'Vào Banner Gacha'
        : newsTargetTab === 'shop'
          ? 'Đến Cửa Hàng'
          : newsTargetTab === 'characters'
            ? 'Xem Hồ Sơ Nhân Vật'
            : newsTargetTab === 'weapons'
              ? 'Mở Kho Odoramenta'
              : 'Xem Ngay';
    const resolvedTargetBanner =
      newsTargetTab === 'gacha'
        ? newsTargetBannerId || banners[0]?.id
        : undefined;
    if (editingNewsId) {
      const existing = newsSlides.find((s) => s.id === editingNewsId);
      const updatedSlide: NewsSlide = {
        ...(existing || {
          id: editingNewsId,
          dateLabel: 'Mới Cập Nhật',
        }),
        kicker: newsKicker.trim() || 'Tin Mới',
        title: newsTitle.trim(),
        subtitle: newsSubtitle.trim() || 'Sự kiện trang phục mới vừa cập nhật.',
        imageUrl: newsImageUrl.trim(),
        actionLabel,
        targetTab: newsTargetTab,
        targetBannerId: resolvedTargetBanner,
      };
      onUpdateNewsSlide(updatedSlide);
      setNewsSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất sửa tin "${updatedSlide.title}" lên QTV duyệt!`
          : `Đã lưu thay đổi slide "${updatedSlide.title}"!`
      );
      resetNewsForm();
      return;
    }

    const newSlide: NewsSlide = {
      id: `news-custom-${Date.now()}`,
      kicker: newsKicker.trim() || 'Tin Mới',
      title: newsTitle.trim(),
      subtitle: newsSubtitle.trim() || 'Sự kiện trang phục mới vừa cập nhật.',
      dateLabel: 'Mới Cập Nhật',
      imageUrl: newsImageUrl.trim(),
      actionLabel,
      targetTab: newsTargetTab,
      targetBannerId: resolvedTargetBanner,
    };
    onAddNewsSlide(newSlide);
    setNewsSuccess(
      isApprovalContributor
        ? `Đã gửi đề xuất tin "${newSlide.title}" lên QTV duyệt!`
        : `Đã đăng & lưu slide "${newSlide.title}"!`
    );
    resetNewsForm();
  };

  const handleBannerDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingBanner(false);
    const extracted = await extractImageFromDrop(e.dataTransfer, 1920, 0.92, 'image/webp');
    if (extracted) {
      setBannerDraft((prev) => ({ ...prev, heroImageUrl: extracted }));
      setBannerDirty(true);
      setBannerSuccess('');
    }
  };

  const handleBannerFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsOptimizedDataUrl(file, 1920, 0.92, 'image/webp');
    setBannerDraft((prev) => ({ ...prev, heroImageUrl: dataUrl }));
    setBannerDirty(true);
    setBannerSuccess('');
  };

  const handleBannerPaste = async (e: React.ClipboardEvent, allowText = false) => {
    const extracted = await extractImageFromClipboard(e, allowText, 1920, 0.92, 'image/webp');
    if (extracted) {
      setBannerDraft((prev) => ({ ...prev, heroImageUrl: extracted }));
      setBannerDirty(true);
      setBannerSuccess('');
    }
  };

  const startCreateBanner = () => {
    setIsCreatingBanner(true);
    setBannerDirty(true);
    setBannerSuccess('');
    setBannerDraft({
      id: `banner-gacha-${Date.now()}`,
      title: '',
      subtitle: 'Mỗi lượt quay nhận Huy Hiệu (+5, +10, +20, +50) và cơ hội nổ thẳng Skin 5★ hiếm',
      period: 'Giới hạn 28 ngày',
      kind: 'limit',
      featuredSkinIds: [],
      heroImageUrl: fallbackBannerHero,
      accentFrom: '#1E1B4B',
      accentTo: '#9A3412',
    });
  };

  const selectBannerForEdit = (banner: GachaBanner) => {
    setIsCreatingBanner(false);
    setSelectedBannerId(banner.id);
    setBannerDraft(banner);
    setBannerDirty(false);
    setBannerSuccess('');
  };

  const toggleBannerFeaturedSkin = (skinId: string) => {
    const exists = bannerDraft.featuredSkinIds.includes(skinId);
    const nextIds = exists
      ? bannerDraft.featuredSkinIds.filter((id) => id !== skinId)
      : [...bannerDraft.featuredSkinIds, skinId];
    const nextBanner: GachaBanner = {
      ...bannerDraft,
      featuredSkinIds: nextIds,
    };
    setBannerDraft(nextBanner);
    if (!isCreatingBanner) {
      onUpdateBanner(nextBanner);
      setBannerSuccess(
        exists ? 'Đã bỏ skin khỏi Banner & lưu!' : 'Đã thêm skin vào Banner & lưu!'
      );
    }
  };

  const submitBannerConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const savedBanner: GachaBanner = {
      ...bannerDraft,
      kind: 'limit',
      title: bannerDraft.title.trim() || 'Banner Skin Gacha Mới',
      subtitle: bannerDraft.subtitle.trim() || 'Quay nhận Huy Hiệu & Skin 5★',
      period: bannerDraft.period.trim() || 'Giới hạn',
      heroImageUrl: bannerDraft.heroImageUrl.trim() || fallbackBannerHero,
      accentFrom: bannerDraft.accentFrom || '#1E1B4B',
      accentTo: bannerDraft.accentTo || '#9A3412',
    };
    setBannerDirty(false);
    if (isCreatingBanner) {
      onAddBanner(savedBanner);
      setIsCreatingBanner(false);
      setSelectedBannerId(savedBanner.id);
      setBannerDraft(savedBanner);
      setBannerSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất Banner "${savedBanner.title}" lên QTV duyệt!`
          : `Đã tạo Banner Gacha mới "${savedBanner.title}"!`
      );
    } else {
      onUpdateBanner(savedBanner);
      setBannerDraft(savedBanner);
      setBannerSuccess(
        isApprovalContributor
          ? `Đã gửi đề xuất sửa "${savedBanner.title}" lên QTV duyệt!`
          : `Đã lưu cấu hình "${savedBanner.title}"!`
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Quick Wallet Sandbox */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Quản Trị Studio & Kéo Thả Ảnh
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Kéo thả trực tiếp ảnh từ máy tính hoặc từ tab trình duyệt khác để thêm Skin và Banner News
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenCloudShare && (
              <button
                type="button"
                data-testid="admin-open-cloud-share"
                onClick={onOpenCloudShare}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  cloudSynced
                    ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                    : 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950'
                }`}
              >
                {cloudSynced ? <Cloud className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                {cloudSynced
                  ? `Đang đồng bộ (${cloudUserEmail || 'Google'})`
                  : 'Chia sẻ & Đồng bộ bạn bè'}
              </button>
            )}
            <button
              type="button"
              onClick={onResetAllData}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Khôi phục dữ liệu mẫu
            </button>
          </div>
        </div>

        {/* Admin Quick Top-up Wallet */}
        <div
          className={
            adminTab === 'combos'
              ? 'rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3'
              : 'hidden'
          }
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <WalletIcon className="w-4 h-4" />
            <span>Cấp Nhanh Tài Nguyên Kiểm Thử (Admin)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onAdjustWallet({ stoneNormal: wallet.stoneNormal + 2000 })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <img src={CURRENCY_META.stone_normal.icon} alt="" className="w-4 h-4 object-contain" />
              +2,000 Đá Thường
            </button>
            <button
              type="button"
              onClick={() => onAdjustWallet({ stoneStar: wallet.stoneStar + 500 })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <img src={CURRENCY_META.stone_star.icon} alt="" className="w-4 h-4 object-contain" />
              +500 Đá Đặc Biệt
            </button>
            <button
              type="button"
              onClick={() => onAdjustWallet({ ticketLimit: wallet.ticketLimit + 20 })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800"
            >
              <img src={CURRENCY_META.ticket_limit.icon} alt="" className="w-4 h-4 object-contain" />
              +20 Vé Quay Skin
            </button>
            <button
              type="button"
              onClick={() => onAdjustWallet({ gachaPoints: wallet.gachaPoints + 999 })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 border border-amber-300 hover:bg-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-950"
            >
              <img src={CURRENCY_META.gacha_points.icon} alt="" className="w-4 h-4 object-contain" />
              +999 Huy Hiệu Gacha
            </button>
            <button
              type="button"
              onClick={() =>
                onAdjustWallet({ stonePurple: (wallet.stonePurple ?? 0) + 10 })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-purple-100 border border-purple-300 hover:bg-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-950"
            >
              <img src={CRYSTAL_STONE_PURPLE_ICON} alt="" className="w-4 h-4 object-contain" />
              +10 Đá Tím Crystal
            </button>
            <button
              type="button"
              onClick={() =>
                onAdjustWallet({ crystalShards: (wallet.crystalShards ?? 0) + 1000 })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-100 border border-indigo-300 hover:bg-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-950"
            >
              <img src={CRYSTAL_SHARDS_ICON} alt="" className="w-4 h-4 object-contain" />
              +1,000 Crystal Shards
            </button>
            <button
              type="button"
              onClick={() =>
                onAdjustWallet({ crystalGem: (wallet.crystalGem ?? 0) + 1 })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-100 border border-sky-300 hover:bg-sky-200 px-3 py-1.5 text-xs font-semibold text-sky-950"
            >
              <img src={CRYSTAL_GEM_ICON} alt="" className="w-4 h-4 object-contain" />
              +1 Đá Quý Crystal
            </button>
          </div>
        </div>

        {/* Workspace Section Switcher Buttons */}
        <nav
          aria-label="Phân khu Quản Trị Studio"
          data-testid="admin-section-tabs"
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100"
        >
          {(
            [
              { id: 'characters', label: 'Nhân Vật & Kit', count: characters.length, icon: Users },
              { id: 'skins', label: 'Skin', count: skins.length, icon: Sparkles },
              { id: 'weapons', label: 'Odoramenta', count: weapons.length, icon: Swords },
              { id: 'banners', label: 'Banner & Tin', count: banners.length + newsSlides.length, icon: ImagePlus },
              { id: 'battlepass', label: 'Hộp Tiếp Tế', count: battlePassSeasons.length, icon: Crown },
              { id: 'combos', label: 'Combo & Ví', count: combos.length, icon: Package },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = adminTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`admin-tab-${tab.id}`}
                aria-pressed={active}
                onClick={() => setAdminTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white hover:border-slate-300'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* QTV Moderation Queue & Studio Cloud Sync Status */}
      <ApprovalQueueSection
        cloudStatus={cloudStatus}
        cloudErrorMessage={cloudErrorMessage}
        cloudUserEmail={cloudUserEmail}
        isOwnerOrAdmin={isOwnerOrAdmin}
        requireApproval={requireApproval}
        isBusy={cloudBusy}
        pushProgress={cloudPushProgress}
        workspaceId={workspaceId}
        submissions={submissions}
        localPendingDiffs={localPendingDiffs}
        onOpenCloudShare={() => onOpenCloudShare?.()}
        onRetryCloudAccess={onRetryCloudAccess}
        onForceRefreshQueue={onForceRefreshQueue}
        onApproveSubmission={async (sub) => {
          if (onApproveSubmission) await onApproveSubmission(sub);
        }}
        onApproveAllSubmissions={async () => {
          if (onApproveAllSubmissions) await onApproveAllSubmissions();
        }}
        onRejectSubmission={async (sub, note) => {
          if (onRejectSubmission) await onRejectSubmission(sub, note);
        }}
        onDeleteSubmission={async (subId) => {
          if (onDeleteSubmission) await onDeleteSubmission(subId);
        }}
        onSubmitLocalDiffs={async () => {
          if (onSubmitLocalDiffs) await onSubmitLocalDiffs();
        }}
        onDismissLocalDiffs={() => onDismissLocalDiffs?.()}
      />

      {/* Add Skin Form (Skins Tab) + Add News Slide Form (Banner & Tin Tab) */}
      <div
        className={
          adminTab === 'skins' || adminTab === 'banners'
            ? 'grid grid-cols-1 gap-6 items-start'
            : 'hidden'
        }
      >
        {/* Add / Edit Skin Form */}
        <form
          ref={skinFormRef}
          noValidate
          onSubmit={submitSkin}
          onPaste={handleSkinPaste}
          data-testid="admin-skin-form"
          className={`${
            adminTab === 'skins' ? 'block' : 'hidden'
          } scroll-mt-24 rounded-2xl border bg-white p-6 space-y-5 transition-colors ${
            editingSkinId ? 'border-amber-400 ring-2 ring-amber-200/60' : 'border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-slate-900">
              {editingSkinId
                ? `Chỉnh Sửa Skin: ${skinName || 'Trang phục'}`
                : 'Thêm Trang Phục Mới (Kéo Thả Ảnh)'}
            </h3>
            {editingSkinId && (
              <button
                type="button"
                onClick={resetSkinForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
                Hủy chỉnh sửa
              </button>
            )}
          </div>

          {/* Drag & Drop + Ctrl+V Zone */}
          <div
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingSkin(true);
            }}
            onDragLeave={() => setIsDraggingSkin(false)}
            onDrop={handleSkinDrop}
            onPaste={(e) => handleSkinPaste(e, true)}
            className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors focus:outline-none focus:border-amber-500 ${
              isDraggingSkin
                ? 'border-amber-500 bg-amber-50'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
            }`}
          >
            {imageUrl ? (
              <div className="space-y-3">
                <div className="mx-auto w-56 h-48 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden">
                  <img
                    src={imageUrl}
                    alt="Xem trước ảnh skin"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-2"
                  />
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => skinFileRef.current?.click()}
                    className="text-xs font-semibold text-slate-700 underline"
                  >
                    Đổi ảnh khác
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="text-xs font-semibold text-red-600 underline"
                  >
                    Xóa ảnh
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-5 space-y-2.5">
                <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-800">
                  Kéo thả ảnh từ máy tính hoặc từ tab web khác vào đây
                </p>
                <p className="text-xs text-slate-500">
                  Hỗ trợ PNG/JPG, dán trực tiếp (Ctrl+V), hoặc chọn file thủ công (nền trắng giữ nguyên cho skin)
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => skinFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Chọn tệp ảnh
                  </button>
                </div>
              </div>
            )}
            <input
              ref={skinFileRef}
              type="file"
              accept="image/*"
              onChange={handleSkinFilePick}
              className="hidden"
            />
          </div>

          <div>
            <label htmlFor="admin-skin-img-url" className="block text-xs font-semibold text-slate-700 mb-1">
              Hoặc dán đường dẫn ảnh (URL)
            </label>
            <input
              id="admin-skin-img-url"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/assets/aistudio/... hoặc https://..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-skin-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Tên Skin
              </label>
              <input
                id="admin-skin-name"
                type="text"
                value={skinName}
                onChange={(e) => setSkinName(e.target.value)}
                placeholder="Ví dụ: Đêm Hội Pha Lê"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-skin-char" className="block text-xs font-semibold text-slate-700 mb-1">
                Nhân Vật (kể cả Main &amp; nhân vật đặc biệt)
              </label>
              <input
                id="admin-skin-char"
                list="admin-skin-char-options"
                type="text"
                value={character}
                onChange={(e) => setCharacter(e.target.value)}
                placeholder="Main / Genevieve / Cyndi / Milan / Ciel..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
              <datalist id="admin-skin-char-options">
                {!characters.some((c) => c.name.trim().toLowerCase() === 'main') && (
                  <option value="Main" />
                )}
                {characters.map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                {Array.from(
                  new Set([
                    'Main',
                    ...characters.slice(0, 6).map((c) => c.name),
                  ])
                ).map((charOpt) => (
                  <button
                    key={charOpt}
                    type="button"
                    onClick={() => setCharacter(charOpt)}
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      character.trim().toLowerCase() === charOpt.toLowerCase()
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {charOpt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="admin-skin-theme" className="block text-xs font-semibold text-slate-700 mb-1">
                Chủ Đề Skin
              </label>
              <input
                id="admin-skin-theme"
                type="text"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Lễ Hội Ánh Sao / Đại Hí Viện..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-skin-tier" className="block text-xs font-semibold text-slate-700 mb-1">
                Bậc Skin
              </label>
              <select
                id="admin-skin-tier"
                value={tier}
                onChange={(e) => {
                  const nextTier =
                    e.target.value === 'crystal'
                      ? 'crystal'
                      : (Number(e.target.value) as 4 | 5);
                  setTier(nextTier);
                  if (nextTier === 'crystal') {
                    setSpecialTagCrystal(true);
                    setAcqType('gacha');
                    setPriceCurrency('crystal_gem');
                    setBannerId('banner-crystal-permanent');
                  }
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="crystal">Crystal (Đặc Biệt)</option>
                <option value={5}>5★ (Cao cấp / Gacha)</option>
                <option value={4}>4★ (Hiếm)</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-skin-type" className="block text-xs font-semibold text-slate-700 mb-1">
                Loại Skin
              </label>
              <select
                id="admin-skin-type"
                value={isCrystalForm ? 'gacha' : acqType}
                disabled={isCrystalForm}
                onChange={(e) => handleTypeChange(e.target.value as SkinAcquisitionType)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none disabled:bg-indigo-50/70 disabled:text-indigo-900"
              >
                <option value="gacha">
                  {isCrystalForm ? 'Banner Crystal (Đổi Đá Quý)' : 'Skin Gacha (Đổi Điểm)'}
                </option>
                <option value="normal">Skin Thường (Mua Đá Thường)</option>
                <option value="special">Skin Đặc Biệt (Mua Đá Đặc Biệt)</option>
                <option value="free">Skin Miễn Phí (Free)</option>
              </select>
            </div>

            {isCrystalForm ? (
              <div>
                <label htmlFor="admin-skin-crystal-cost-main" className="block text-xs font-semibold text-indigo-900 mb-1">
                  Giá Đá Quý Crystal
                </label>
                <input
                  id="admin-skin-crystal-cost-main"
                  type="number"
                  min={1}
                  value={crystalGemCost}
                  onChange={(e) => setCrystalGemCost(e.target.value)}
                  className="w-full rounded-lg border border-indigo-300 bg-white px-3.5 py-2 text-sm font-mono font-bold text-indigo-950 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            ) : (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="admin-skin-price" className="block text-xs font-semibold text-slate-700">
                  {acqType === 'gacha'
                    ? 'Điểm đổi Gacha'
                    : acqType === 'free'
                      ? 'Giá bán (Miễn phí)'
                      : 'Giá bán'}
                </label>
                {acqType !== 'gacha' && (
                  <button
                    type="button"
                    data-testid="admin-skin-set-free-btn"
                    onClick={() => {
                      if (acqType === 'free') {
                        setAcqType('normal');
                        setPriceAmount('980');
                      } else {
                        setPriceAmount(priceAmount === '0' ? '980' : '0');
                      }
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition-colors ${
                      acqType === 'free' || priceAmount === '0'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {acqType === 'free' || priceAmount === '0' ? 'Đang Free (0)' : 'Đặt Free'}
                  </button>
                )}
              </div>
              <input
                id="admin-skin-price"
                type="number"
                min={acqType === 'gacha' ? 1 : 0}
                disabled={acqType === 'free'}
                value={acqType === 'free' ? '0' : priceAmount}
                onChange={(e) => setPriceAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none disabled:bg-emerald-50/70 disabled:text-emerald-800"
              />
            </div>
            )}

            {isCrystalForm ? (
              <div>
                <span className="block text-xs font-semibold text-indigo-900 mb-1">
                  Thuộc Banner
                </span>
                <div
                  data-testid="admin-skin-crystal-banner-lock"
                  className="w-full rounded-lg border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-sm font-semibold text-indigo-950"
                >
                  Banner Crystal (Vĩnh Viễn)
                </div>
              </div>
            ) : acqType === 'gacha' ? (
              <div>
                <label htmlFor="admin-skin-banner" className="block text-xs font-semibold text-slate-700 mb-1">
                  Thuộc Banner
                </label>
                <select
                  id="admin-skin-banner"
                  value={bannerId}
                  onChange={(e) => setBannerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                >
                  {banners.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="admin-skin-orig-price" className="block text-xs font-semibold text-slate-700 mb-1">
                  Giá gốc (nếu giảm giá)
                </label>
                <input
                  id="admin-skin-orig-price"
                  type="number"
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="Không bắt buộc"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}
            <div className="sm:col-span-2 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/75 via-purple-50/60 to-sky-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 w-full">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    data-testid="admin-skin-crystal-tag-toggle"
                    checked={isCrystalForm}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSpecialTagCrystal(next);
                      if (next) {
                        setSpecialTagBattlePass(false);
                        setAcqType('gacha');
                        setPriceCurrency('crystal_gem');
                        setBannerId('banner-crystal-permanent');
                      } else {
                        if (tier === 'crystal') setTier(5);
                        setPriceCurrency('gacha_points');
                        setBannerId(banners[0]?.id || 'banner-heartful-limit');
                      }
                    }}
                    className="w-4 h-4 rounded border-indigo-300 accent-indigo-600"
                  />
                  <span className="text-xs font-bold text-slate-900">
                    Gắn Tag Skin Crystal (tách riêng khỏi Banner Gacha cũ)
                  </span>
                </label>
                <CrystalBadge size="xs" surface="light" />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full pt-2 border-t border-indigo-200/70">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    data-testid="admin-skin-bp-tag-toggle"
                    checked={specialTagBattlePass}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSpecialTagBattlePass(next);
                      if (next) {
                        setSpecialTagCrystal(false);
                        setTier(5);
                        setAcqType('special');
                      }
                    }}
                    className="w-4 h-4 rounded border-amber-400 accent-amber-500"
                  />
                  <span className="text-xs font-bold text-slate-900">
                    Gắn Tag Skin Battle Pass (mặc định 5★)
                  </span>
                </label>
                <BattlePassBadge size="xs" />
              </div>

              {isCrystalForm && (
                <span className="text-xs font-semibold text-indigo-900">
                  Hiển thị & đổi tại Banner Crystal (không gắn vào banner gacha cũ)
                </span>
              )}
              {specialTagBattlePass && (
                <span className="text-xs font-semibold text-amber-800">
                  Skin Hộp Tiếp Tế mặc định 5★ — hiển thị huy hiệu Battle Pass toàn hệ thống
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-skin-version" className="block text-xs font-semibold text-slate-700 mb-1">
                Phiên bản ra mắt (để chia nhóm Ver)
              </label>
              <input
                id="admin-skin-version"
                type="text"
                list="admin-version-suggestions"
                value={versionAdded}
                onChange={(e) => setVersionAdded(e.target.value)}
                placeholder="Ver 2.4 / Ver 2.5..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-mono focus:border-slate-900 focus:outline-none"
              />
              <datalist id="admin-version-suggestions">
                {Array.from(new Set([...existingVersions, 'Ver 2.5', 'Ver 2.4', 'Ver 2.3'])).map(
                  (ver) => (
                    <option key={ver} value={ver} />
                  )
                )}
              </datalist>
              {existingVersions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 mt-1.5">
                  {existingVersions.slice(0, 4).map((ver) => (
                    <button
                      key={ver}
                      type="button"
                      onClick={() => setVersionAdded(ver)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-mono font-semibold border transition-colors ${
                        versionAdded.trim() === ver
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {ver}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="admin-skin-effect" className="block text-xs font-semibold text-slate-700 mb-1">
                Hiệu ứng đi kèm
              </label>
              <input
                id="admin-skin-effect"
                type="text"
                value={effectSummary}
                onChange={(e) => setEffectSummary(e.target.value)}
                placeholder="Kèm Avatar · Hiệu ứng kỹ năng..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-skin-tagline" className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả ngắn (Tagline)
              </label>
              <input
                id="admin-skin-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ví dụ: Chủ đề Lễ Hội Ánh Sao · Skin Gacha 5★"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="admin-skin-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả chi tiết
              </label>
              <textarea
                id="admin-skin-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả chi tiết trang phục khi bấm xem..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-semibold text-red-600">{formError}</p>
          )}
          {formSuccess && (
            <p className="text-xs font-semibold text-emerald-700">{formSuccess}</p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {editingSkinId && (
              <button
                type="button"
                onClick={resetSkinForm}
                className="flex-1 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition-colors"
              >
                Hủy
              </button>
            )}
            <button
              type="submit"
              data-testid="admin-skin-submit"
              className={`flex-[2] w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors ${
                editingSkinId
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              {editingSkinId ? (
                <>
                  <Save className="w-4 h-4" />
                  {isApprovalContributor ? 'Gửi Đề Xuất Sửa Skin' : 'Lưu Thay Đổi Skin'}
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {isApprovalContributor ? 'Gửi Skin Lên QTV Duyệt' : 'Thêm Trang Phục Vào Danh Sách'}
                </>
              )}
            </button>
          </div>
        </form>

        {/* Add / Edit News Slide Form */}
        <form
          noValidate
          onSubmit={submitNews}
          className={`${
            adminTab === 'banners' ? 'block' : 'hidden'
          } rounded-2xl border border-slate-200 bg-white p-6 space-y-4`}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xl font-bold text-slate-900">
              {editingNewsId ? 'Chỉnh Sửa Slide Tin Tức' : 'Thêm Slide Tin Tức (News)'}
            </h3>
            {editingNewsId && (
              <button
                type="button"
                onClick={resetNewsForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
                Hủy
              </button>
            )}
          </div>

          <div
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingNews(true);
            }}
            onDragLeave={() => setIsDraggingNews(false)}
            onDrop={handleNewsDrop}
            onPaste={handleNewsPaste}
            className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors focus:outline-none focus:border-amber-500 ${
              isDraggingNews
                ? 'border-amber-500 bg-amber-50'
                : 'border-slate-300 bg-slate-50/70'
            }`}
          >
            {newsImageUrl ? (
              <div className="space-y-2">
                <img
                  src={newsImageUrl}
                  alt="Preview news"
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setNewsImageUrl('')}
                  className="text-xs font-semibold text-red-600 underline"
                >
                  Xóa ảnh slide
                </button>
              </div>
            ) : (
              <div className="py-4 space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Kéo thả ảnh banner News vào đây
                </p>
                <button
                  type="button"
                  onClick={() => newsFileRef.current?.click()}
                  className="rounded-lg bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  Chọn ảnh
                </button>
              </div>
            )}
            <input
              ref={newsFileRef}
              type="file"
              accept="image/*"
              onChange={handleNewsFilePick}
              className="hidden"
            />
          </div>

          <div>
            <label htmlFor="admin-news-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Tiêu đề News
            </label>
            <input
              id="admin-news-title"
              type="text"
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="Ví dụ: Ra Mắt Banner Mới"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-news-kicker" className="block text-xs font-semibold text-slate-700 mb-1">
                Chuyên mục
              </label>
              <input
                id="admin-news-kicker"
                type="text"
                value={newsKicker}
                onChange={(e) => setNewsKicker(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-news-tab" className="block text-xs font-semibold text-slate-700 mb-1">
                Chuyển đến mục
              </label>
              <select
                id="admin-news-tab"
                value={newsTargetTab}
                onChange={(e) =>
                  setNewsTargetTab(
                    e.target.value as NewsSlide['targetTab']
                  )
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="gacha">Vòng Quay Gacha</option>
                <option value="crystal">Banner Crystal</option>
                <option value="shop">Cửa Hàng Skin</option>
                <option value="skins">Kho Trang Phục</option>
                <option value="characters">Hồ Sơ Nhân Vật</option>
                <option value="weapons">Kho Odoramenta</option>
                <option value="recommended">Tin Tức & Đề Xuất</option>
              </select>
            </div>
          </div>

          {newsTargetTab === 'gacha' && banners.length > 1 && (
            <div>
              <label htmlFor="admin-news-banner" className="block text-xs font-semibold text-slate-700 mb-1">
                Banner Gacha đích khi bấm nút
              </label>
              <select
                id="admin-news-banner"
                value={newsTargetBannerId}
                onChange={(e) => setNewsTargetBannerId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {banners.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="admin-news-sub" className="block text-xs font-semibold text-slate-700 mb-1">
              Nội dung tóm tắt
            </label>
            <textarea
              id="admin-news-sub"
              rows={2}
              value={newsSubtitle}
              onChange={(e) => setNewsSubtitle(e.target.value)}
              placeholder="Mô tả ngắn gọn về tin tức..."
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          {newsError && (
            <p className="text-xs font-semibold text-red-600">{newsError}</p>
          )}
          {newsSuccess && (
            <p className="text-xs font-semibold text-emerald-700">{newsSuccess}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors"
          >
            {editingNewsId
              ? isApprovalContributor
                ? 'Gửi Đề Xuất Sửa Slide'
                : 'Lưu Thay Đổi Slide Tin Tức'
              : isApprovalContributor
                ? 'Gửi Slide Lên QTV Duyệt'
                : 'Đăng Slide Tin Tức'}
          </button>

          {/* Current News list */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-semibold text-slate-600">
              Slide hiện có ({newsSlides.length})
            </p>
            {newsSlides.map((s) => (
              <div
                key={s.id}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
                  editingNewsId === s.id ? 'bg-amber-50 border border-amber-300' : 'bg-slate-50'
                }`}
              >
                <span className="font-medium text-slate-800 truncate">{s.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditNews(s)}
                    aria-label={`Sửa slide ${s.title}`}
                    className="text-slate-500 hover:text-slate-900 p-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingNewsId === s.id) resetNewsForm();
                      onDeleteNewsSlide(s.id);
                    }}
                    aria-label={`Xóa slide ${s.title}`}
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>
      </div>

      {/* Skin Management Table with Search, Pagination & Drag & Drop Ordering */}
      {(() => {
        const globalIndexMap = new Map<string, number>();
        skins.forEach((sk, i) => globalIndexMap.set(sk.id, i));

        const normalizedQuery = adminSkinQuery.trim().toLowerCase();
        const isFiltered = Boolean(normalizedQuery) || adminSkinTypeFilter !== 'all';

        const filteredAdminSkins = skins.filter((sk) => {
          if (adminSkinTypeFilter !== 'all' && sk.acquisitionType !== adminSkinTypeFilter) {
            return false;
          }
          if (normalizedQuery) {
            const hay = `${sk.name} ${sk.character} ${sk.theme} ${sk.versionAdded || ''}`.toLowerCase();
            if (!hay.includes(normalizedQuery)) return false;
          }
          return true;
        });

        const pagedAdminSkins = paginateItems(
          filteredAdminSkins,
          adminSkinPage,
          adminSkinPageSize
        );

        const handleAdminPageChange = (nextPage: number, shouldScroll = true) => {
          setAdminSkinPage(nextPage);
          if (shouldScroll) {
            skinTableSectionRef.current?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }
        };

        const handleDragHoverPage = (targetPage: number) => {
          if (!draggingSkinId) return;
          const now = Date.now();
          if (now - lastDragPageFlipRef.current < 350) return;
          lastDragPageFlipRef.current = now;
          setAdminSkinPage(targetPage);
        };

        return (
          <section
            ref={skinTableSectionRef}
            data-testid="admin-skin-table-section"
            className={`${
              adminTab === 'skins' ? 'block' : 'hidden'
            } scroll-mt-24 rounded-2xl border border-slate-200 bg-white overflow-hidden`}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Quản Lý Danh Sách Skin ({skins.length})
                  </h3>
                  {pagedAdminSkins.totalPages > 1 && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      Trang {pagedAdminSkins.page}/{pagedAdminSkins.totalPages}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isFiltered
                    ? 'Đang lọc danh sách — xóa bộ lọc để kéo thả hoặc bấm ↑ ↓ đổi thứ tự hiển thị'
                    : 'Kéo thả trực tiếp các hàng (có thể kéo qua nút số trang 1, 2...) hoặc bấm ↑ ↓ để đổi thứ tự hiển thị skin'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-56">
                  <label htmlFor="admin-skin-table-search" className="sr-only">
                    Tìm nhanh trang phục trong danh sách quản trị
                  </label>
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-skin-table-search"
                    data-testid="admin-skin-search"
                    type="text"
                    value={adminSkinQuery}
                    onChange={(e) => {
                      setAdminSkinQuery(e.target.value);
                      setAdminSkinPage(1);
                    }}
                    placeholder="Tìm skin, char, Ver..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-slate-900 focus:outline-none"
                  />
                  {adminSkinQuery && (
                    <button
                      type="button"
                      aria-label="Xóa từ khóa tìm kiếm"
                      onClick={() => {
                        setAdminSkinQuery('');
                        setAdminSkinPage(1);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  aria-label="Lọc loại skin trong bảng quản trị"
                  data-testid="admin-skin-type-filter"
                  value={adminSkinTypeFilter}
                  onChange={(e) => {
                    setAdminSkinTypeFilter(
                      e.target.value as 'all' | SkinAcquisitionType
                    );
                    setAdminSkinPage(1);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:bg-white focus:border-slate-900 focus:outline-none"
                >
                  <option value="all">Tất cả loại</option>
                  <option value="gacha">Skin Gacha</option>
                  <option value="normal">Shop Thường</option>
                  <option value="special">Shop Đặc Biệt</option>
                  <option value="free">Miễn Phí (Free)</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" data-testid="admin-skin-table">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3 font-semibold w-24">Thứ tự</th>
                    <th className="py-3 px-4 font-semibold">Ảnh</th>
                    <th className="py-3 px-4 font-semibold">Tên Skin</th>
                    <th className="py-3 px-4 font-semibold">Nhân Vật · Chủ Đề</th>
                    <th className="py-3 px-4 font-semibold">Bậc</th>
                    <th className="py-3 px-4 font-semibold">Loại</th>
                    <th className="py-3 px-4 font-semibold">Giá / Điểm</th>
                    <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pagedAdminSkins.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 px-6 text-center text-sm text-slate-500">
                        Không tìm thấy trang phục nào khớp với bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    pagedAdminSkins.items.map((skin, localIdx) => {
                      const globalIdx = globalIndexMap.get(skin.id) ?? localIdx;
                      const isEditingRow = editingSkinId === skin.id;
                      const isDraggingThis = draggingSkinId === skin.id;
                      const dragFromIdx = draggingSkinId
                        ? skins.findIndex((s) => s.id === draggingSkinId)
                        : -1;
                      const isDragTarget =
                        !isFiltered &&
                        dragOverSkinId === skin.id &&
                        draggingSkinId !== null &&
                        draggingSkinId !== skin.id;
                      const droppingBefore = isDragTarget && dragFromIdx > globalIdx;
                      const droppingAfter =
                        isDragTarget && dragFromIdx >= 0 && dragFromIdx < globalIdx;
                      return (
                        <tr
                          key={skin.id}
                          draggable={!isFiltered}
                          data-testid={`admin-skin-row-${skin.id}`}
                          onDragStart={(e) => {
                            if (isFiltered) return;
                            setDraggingSkinId(skin.id);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', skin.id);
                          }}
                          onDragOver={(e) => {
                            if (isFiltered) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverSkinId !== skin.id) {
                              setDragOverSkinId(skin.id);
                            }
                            if (e.clientY < 80) {
                              window.scrollBy({ top: -18 });
                            } else if (window.innerHeight - e.clientY < 80) {
                              window.scrollBy({ top: 18 });
                            }
                          }}
                          onDragLeave={(e) => {
                            if (
                              dragOverSkinId === skin.id &&
                              !e.currentTarget.contains(e.relatedTarget as Node | null)
                            ) {
                              setDragOverSkinId(null);
                            }
                          }}
                          onDrop={(e) => {
                            if (isFiltered) return;
                            e.preventDefault();
                            const sourceId =
                              draggingSkinId || e.dataTransfer.getData('text/plain');
                            setDraggingSkinId(null);
                            setDragOverSkinId(null);
                            if (sourceId && sourceId !== skin.id) {
                              const next = reorderSkinsById(skins, sourceId, skin.id);
                              if (next !== skins) {
                                onReorderSkins(next);
                              }
                            }
                          }}
                          onDragEnd={() => {
                            setDraggingSkinId(null);
                            setDragOverSkinId(null);
                          }}
                          className={`transition-colors ${
                            isDraggingThis
                              ? 'opacity-45 bg-amber-50'
                              : droppingBefore
                                ? 'bg-amber-50/90 shadow-[inset_0_3px_0_0_#f59e0b]'
                                : droppingAfter
                                  ? 'bg-amber-50/90 shadow-[inset_0_-3px_0_0_#f59e0b]'
                                  : isEditingRow
                                    ? 'bg-amber-50/80'
                                    : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="py-1.5 px-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                title={
                                  isFiltered
                                    ? 'Xóa bộ lọc để kéo thả đổi thứ tự'
                                    : 'Kéo thả để đổi thứ tự'
                                }
                                className={`inline-flex items-center justify-center p-1 rounded ${
                                  isFiltered
                                    ? 'text-slate-300 cursor-not-allowed'
                                    : 'text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing'
                                }`}
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <span className="font-mono text-xs font-bold text-slate-500 tabular-nums w-7">
                                #{globalIdx + 1}
                              </span>
                              <div className="inline-flex flex-col">
                                <button
                                  type="button"
                                  disabled={isFiltered || globalIdx === 0}
                                  onClick={() => {
                                    onReorderSkins(moveSkinByStep(skins, skin.id, -1));
                                    if (
                                      localIdx === 0 &&
                                      pagedAdminSkins.page > 1
                                    ) {
                                      setAdminSkinPage(pagedAdminSkins.page - 1);
                                    }
                                  }}
                                  aria-label={`Đưa skin ${skin.name} lên trên`}
                                  className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-25 disabled:cursor-not-allowed"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isFiltered || globalIdx === skins.length - 1}
                                  onClick={() => {
                                    onReorderSkins(moveSkinByStep(skins, skin.id, 1));
                                    if (
                                      localIdx === pagedAdminSkins.items.length - 1 &&
                                      pagedAdminSkins.page < pagedAdminSkins.totalPages
                                    ) {
                                      setAdminSkinPage(pagedAdminSkins.page + 1);
                                    }
                                  }}
                                  aria-label={`Đưa skin ${skin.name} xuống dưới`}
                                  className="p-0.5 text-slate-400 hover:text-slate-900 disabled:opacity-25 disabled:cursor-not-allowed"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="py-1.5 px-4">
                            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 overflow-hidden flex items-center justify-center">
                              <img
                                src={skin.imageUrl}
                                alt={skin.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain p-0.5 pointer-events-none"
                              />
                            </div>
                          </td>
                          <td className="py-1.5 px-4 font-semibold text-slate-900">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{skin.name}</span>
                              {skin.specialTag === 'crystal' && (
                                <CrystalBadge size="xs" surface="light" />
                              )}
                              {skin.specialTag === 'battle_pass' && (
                                <BattlePassBadge size="xs" />
                              )}
                            </div>
                          </td>
                          <td className="py-1.5 px-4 text-slate-600">
                            <span className="font-medium text-slate-800">{skin.character}</span>
                            <span className="block text-xs text-slate-400">
                              {skin.theme}
                              {skin.versionAdded ? ` · ${skin.versionAdded}` : ''}
                            </span>
                          </td>
                          <td className="py-1.5 px-4 font-mono font-semibold text-amber-600">
                            {formatSkinTierLabel(skin.tier)}
                          </td>
                          <td className="py-1.5 px-4 text-slate-600">
                            {skin.acquisitionType === 'gacha'
                              ? 'Gacha'
                              : skin.acquisitionType === 'free'
                                ? 'Miễn phí'
                                : skin.acquisitionType === 'special'
                                  ? 'Đặc biệt'
                                  : 'Thường'}
                          </td>
                          <td className="py-1.5 px-4 font-mono tabular-nums text-slate-800">
                            {skin.acquisitionType === 'gacha'
                              ? `${skin.gachaPointCost ?? 999} điểm`
                              : skin.acquisitionType === 'free' || skin.priceAmount === 0
                                ? 'Miễn phí (Free)'
                                : `${skin.priceAmount} ${CURRENCY_META[skin.priceCurrency].shortName}`}
                          </td>
                          <td className="py-1.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEditSkin(skin)}
                                aria-label={`Chỉnh sửa skin ${skin.name}`}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                                  isEditingRow
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingSkinId === skin.id) resetSkinForm();
                                  onDeleteSkin(skin.id);
                                }}
                                aria-label={`Xóa skin ${skin.name}`}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Xóa
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={pagedAdminSkins.page}
              totalPages={pagedAdminSkins.totalPages}
              totalItems={pagedAdminSkins.totalItems}
              startIndex={pagedAdminSkins.startIndex}
              endIndex={pagedAdminSkins.endIndex}
              itemLabel="skin"
              onPageChange={(nextPage) => handleAdminPageChange(nextPage, true)}
              pageSize={adminSkinPageSize}
              pageSizeOptions={[
                { value: 8, label: '8 / trang' },
                { value: 12, label: '12 / trang' },
                { value: 20, label: '20 / trang' },
                { value: 0, label: 'Tất cả' },
              ]}
              onPageSizeChange={(nextSize) => {
                setAdminSkinPageSize(nextSize);
                setAdminSkinPage(1);
              }}
              onDragHoverPage={isFiltered ? undefined : handleDragHoverPage}
              testIdPrefix="admin-skins"
            />
          </section>
        );
      })()}

      {/* Character Roster Management (Avatar + E6 + Full Encyclopedia Metadata) */}
      <section
        ref={charSectionRef}
        data-testid="admin-char-section"
        className={`${
          adminTab === 'characters' ? 'block' : 'hidden'
        } rounded-2xl border border-slate-200 bg-white p-6 space-y-5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-500" />
              Hồ Sơ Nhân Vật · Hệ, Quốc Gia, Chủng Loại & Ảnh E6 ({characters.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chỉnh sửa ảnh đại diện, ảnh E6, biểu tượng Hệ, Quốc gia, Chủng loại, Phe phái và Vai trò hiển thị tại trang Nhân Vật
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="admin-new-main-btn"
              onClick={openOrCreateMainDraft}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-950"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              + Thêm / Sửa Main (Đa Hệ)
            </button>
            <button
              type="button"
              data-testid="admin-new-char-btn"
              onClick={() => {
                setEditingCharOriginalName(null);
                setCharDirty(false);
                setCharError('');
                setCharSuccess('');
                setCharDraft({
                  name: '',
                  title: '',
                  rarity: 5,
                  characterKind: 'standard',
                  element: 'Gió · Tinh Tú',
                  elementKey: 'quantum',
                  role: 'Chủ Lực',
                  combatRoleKey: 'attacker',
                  faction: 'Aurelle Studio',
                  nation: '',
                  species: '',
                  versionAdded: '1.0',
                  cv: '',
                  birthday: '',
                  avatarUrl: '',
                  e6ImageUrl: '',
                  bio: '',
                  bonds: [],
                  recommendedTeams: [],
                });
                resetTeamBuilder('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Nhân vật mới
            </button>
          </div>
        </div>

        {/* Character Selector Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {characters.map((c) => {
            const active =
              (editingCharOriginalName || charDraft.name).toLowerCase() ===
              c.name.toLowerCase();
            const thumbUrl = resolveCharacterPrimaryPortrait(c);
            const allEls = resolveCharacterElementKeys(c);
            const charKind = resolveCharacterKind(c);
            const hasE6 = Boolean(
              (c.e6ImageUrl && c.e6ImageUrl.trim()) ||
                c.elementForms?.some((f) => Boolean(f.e6ImageUrl?.trim()))
            );
            return (
              <div key={c.name} className="inline-flex items-center">
                <button
                  type="button"
                  data-testid={`admin-char-chip-${c.name}`}
                  onClick={() => {
                    setCharDraft(c);
                    setEditingCharOriginalName(c.name);
                    setCharDirty(false);
                    setCharError('');
                    setCharSuccess('');
                    resetTeamBuilder(c.name);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border pl-1.5 pr-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt=""
                      className="w-6 h-6 rounded-full object-cover object-top bg-white border border-slate-200"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-slate-800 text-amber-300 font-display text-[10px] font-bold flex items-center justify-center border border-slate-700">
                      {c.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="inline-flex items-center -space-x-1 shrink-0">
                    {allEls.slice(0, 3).map((ek) => (
                      <img
                        key={ek}
                        src={ELEMENT_META[ek].iconUrl}
                        alt={ELEMENT_META[ek].label}
                        className="w-3.5 h-3.5 object-contain rounded-full bg-white"
                      />
                    ))}
                  </span>
                  <span>{c.name}</span>
                  {charKind === 'protagonist' && (
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-mono font-bold ${
                        active ? 'bg-indigo-400/25 text-indigo-200' : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      Đa hệ
                    </span>
                  )}
                  {charKind === 'duo' && (
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-mono font-bold ${
                        active ? 'bg-sky-400/25 text-sky-200' : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      2in1
                    </span>
                  )}
                  {hasE6 && (
                    <span
                      className={`px-1 py-0.5 rounded text-[9px] font-mono font-bold ${
                        active ? 'bg-amber-400/20 text-amber-300' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      E6
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <form
          noValidate
          onSubmit={submitCharacter}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          {/* Left Column: Avatar + Ảnh E6 Upload Zones (or Per-Form Overview for Main) */}
          <div className="lg:col-span-5 space-y-4">
            {resolveCharacterKind(charDraft) === 'protagonist' ? (
              <div
                data-testid="admin-protagonist-overview"
                className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    Ảnh &amp; Hệ Main Độc Lập Theo Từng Form
                  </p>
                  <span className="text-[11px] font-mono font-semibold text-indigo-800">
                    {(charDraft.elementForms || []).length} Form
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Mỗi Form của Main dùng ảnh chân dung, ảnh E6, Hệ, Combat Role và Phiên bản riêng ở mục{' '}
                  <strong className="text-slate-900">Các Form Hệ Của Main</strong> bên cạnh — không trộn lẫn sang Form khác.
                </p>
                <div className="space-y-2">
                  {(charDraft.elementForms || []).map((form, fIdx) => {
                    const fEl = ELEMENT_META[form.elementKey] || ELEMENT_META.quantum;
                    const fRole =
                      COMBAT_ROLE_META[resolveMainFormCombatRoleKey(form, charDraft)];
                    return (
                      <div
                        key={form.id || fIdx}
                        className="rounded-lg border border-slate-200 bg-white p-2.5 flex items-center gap-2.5"
                      >
                        <div className="w-11 h-11 rounded-lg bg-slate-900 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                          {form.avatarUrl ? (
                            <img
                              src={form.avatarUrl}
                              alt={form.formName}
                              className="w-full h-full object-cover object-top bg-white"
                            />
                          ) : (
                            <img
                              src={fEl.iconUrl}
                              alt={fEl.label}
                              className="w-5 h-5 object-contain"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {form.formName || `Form ${fIdx + 1}`}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 mt-0.5">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <img src={fEl.iconUrl} alt={fEl.label} className="w-3 h-3 object-contain" />
                              {fEl.label}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <img src={fRole.iconUrl} alt={fRole.label} className="w-3 h-3 object-contain" />
                              {fRole.label}
                            </span>
                            {form.versionAdded && (
                              <span className="font-mono text-[10px] text-slate-500">
                                · v{form.versionAdded}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-0.5 text-[10px] font-mono shrink-0">
                          <span className={form.avatarUrl ? 'text-emerald-700 font-bold' : 'text-slate-400'}>
                            {form.avatarUrl ? 'Có ảnh' : 'Chưa ảnh'}
                          </span>
                          <span className={form.e6ImageUrl ? 'text-amber-700 font-bold' : 'text-slate-400'}>
                            {form.e6ImageUrl ? 'Có E6' : 'Chưa E6'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* Avatar Drag & Drop + Ctrl+V Paste */}
                <div
                  tabIndex={0}
                  data-testid="admin-char-paste-zone"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingChar(true);
                  }}
                  onDragLeave={() => setIsDraggingChar(false)}
                  onDrop={handleCharDrop}
                  onPaste={(e) => handleCharPaste(e, true)}
                  className={`rounded-xl border-2 border-dashed p-4 text-center space-y-3 focus:outline-none focus:border-amber-500 ${
                    isDraggingChar ? 'border-amber-500 bg-amber-50' : 'border-slate-300 bg-slate-50/70'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-700">Ảnh Nhân Vật (Chân Dung)</p>
                  {charDraft.avatarUrl ? (
                    <div className="mx-auto w-28 h-28 rounded-2xl bg-white border border-slate-200 overflow-hidden">
                      <img
                        src={charDraft.avatarUrl}
                        alt="Ảnh đại diện nhân vật"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  ) : (
                    <div className="py-5 text-xs text-slate-500">
                      Kéo thả hoặc nhấn Ctrl+V dán ảnh nhân vật vào đây
                    </div>
                  )}
                  <p className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
                    <ClipboardPaste className="w-3.5 h-3.5 text-amber-600" />
                    Hỗ trợ kéo thả, chọn file hoặc Ctrl+V dán ảnh
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => charFileRef.current?.click()}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Chọn ảnh Char
                    </button>
                    {charDraft.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setCharDraft((p) => ({ ...p, avatarUrl: '' }));
                          setCharDirty(true);
                        }}
                        className="text-xs font-semibold text-red-600 underline"
                      >
                        Xóa ảnh
                      </button>
                    )}
                  </div>
                  <input
                    ref={charFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCharFilePick}
                    className="hidden"
                  />
                  <input
                    type="text"
                    aria-label="Đường dẫn ảnh nhân vật"
                    value={charDraft.avatarUrl}
                    onChange={(e) => {
                      setCharDraft((p) => ({ ...p, avatarUrl: e.target.value }));
                      setCharDirty(true);
                    }}
                    placeholder="URL ảnh nhân vật..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>

                {/* Ảnh E6 Drag & Drop + Ctrl+V Paste */}
                <div
                  tabIndex={0}
                  data-testid="admin-char-e6-paste-zone"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingCharE6(true);
                  }}
                  onDragLeave={() => setIsDraggingCharE6(false)}
                  onDrop={handleCharE6Drop}
                  onPaste={(e) => handleCharE6Paste(e, true)}
                  className={`rounded-xl border-2 border-dashed p-4 text-center space-y-3 focus:outline-none focus:border-amber-500 ${
                    isDraggingCharE6
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-300 bg-slate-950/[0.03]'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Ảnh E6 · Minh Họa Tinh Hồn 6
                  </p>
                  {charDraft.e6ImageUrl ? (
                    <div className="mx-auto w-full aspect-[16/9] rounded-xl bg-slate-950 border border-slate-200 overflow-hidden">
                      <img
                        src={charDraft.e6ImageUrl}
                        alt="Xem trước Ảnh E6"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="py-5 text-xs text-slate-500">
                      Kéo thả, chọn file hoặc nhấn Ctrl+V dán Ảnh E6 vào đây (lưu sắc nét)
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => charE6FileRef.current?.click()}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Chọn Ảnh E6
                    </button>
                    {charDraft.e6ImageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setCharDraft((p) => ({ ...p, e6ImageUrl: '' }));
                          setCharDirty(true);
                        }}
                        className="text-xs font-semibold text-red-600 underline"
                      >
                        Xóa Ảnh E6
                      </button>
                    )}
                  </div>
                  <input
                    ref={charE6FileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCharE6FilePick}
                    className="hidden"
                  />
                  <input
                    id="admin-char-e6-url"
                    type="text"
                    aria-label="Đường dẫn Ảnh E6"
                    value={charDraft.e6ImageUrl || ''}
                    onChange={(e) => {
                      setCharDraft((p) => ({ ...p, e6ImageUrl: e.target.value }));
                      setCharDirty(true);
                    }}
                    placeholder="URL Ảnh E6..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              </>
            )}
          </div>

          {/* Right Column: Full Character Metadata Fields */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Loại Hồ Sơ (Thường vs Main Đa Hệ) */}
            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-slate-800 block">
                  Loại Hồ Sơ Nhân Vật
                </span>
                <span className="text-[11px] text-slate-500">
                  {resolveCharacterKind(charDraft) === 'duo'
                    ? 'Hồ sơ đặc biệt 2 trong 1 · có thể đổi ảnh & 2 hệ trực tiếp tại trang Nhân Vật'
                    : 'Chọn "Main (Đa Hệ)" để cấu hình nhiều Form Hệ & Vai trò cho nhân vật chính'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {resolveCharacterKind(charDraft) === 'protagonist' && (
                  <div className="flex items-center gap-1 mr-1">
                    <span className="text-[11px] text-slate-500">Độ hiếm:</span>
                    {([5, 4] as (4 | 5)[]).map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setCharDraft((p) => ({ ...p, rarity: star }));
                          setCharDirty(true);
                        }}
                        className={`px-2 py-0.5 rounded-md text-xs font-bold transition-colors ${
                          charDraft.rarity === star
                            ? star === 5
                              ? 'bg-amber-500 text-white'
                              : 'bg-purple-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {star}★
                      </button>
                    ))}
                  </div>
                )}
                {resolveCharacterKind(charDraft) === 'duo' ? (
                  <span className="rounded-lg bg-sky-100 border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-900">
                    2 Trong 1 · Song Hệ (Đặc Biệt)
                  </span>
                ) : (
                  <div
                    className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 p-1"
                    role="group"
                    aria-label="Loại hồ sơ nhân vật"
                  >
                    <button
                      type="button"
                      data-testid="admin-char-kind-standard"
                      onClick={() => handleSwitchCharKind('standard')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        resolveCharacterKind(charDraft) === 'standard'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Nhân vật thường
                    </button>
                    <button
                      type="button"
                      data-testid="admin-char-kind-protagonist"
                      onClick={() => handleSwitchCharKind('protagonist')}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        resolveCharacterKind(charDraft) === 'protagonist'
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Main (Đa Hệ)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {resolveCharacterKind(charDraft) !== 'protagonist' && (
              <>
                {/* 7-Element Icon Selector */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Chọn Biểu Tượng Hệ Trong Game
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-500 mr-1">Độ hiếm:</span>
                      {([5, 4] as (4 | 5)[]).map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            setCharDraft((p) => ({ ...p, rarity: star }));
                            setCharDirty(true);
                          }}
                          className={`px-2 py-0.5 rounded-md text-xs font-bold transition-colors ${
                            charDraft.rarity === star
                              ? star === 5
                                ? 'bg-amber-500 text-white'
                                : 'bg-purple-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Chọn biểu tượng hệ nhân vật"
                  >
                    {ELEMENT_LIST.map((el) => {
                      const selectedKey = resolveCharacterElementKey(charDraft);
                      const active = selectedKey === el.key;
                      return (
                        <button
                          key={el.key}
                          type="button"
                          data-testid={`admin-char-element-${el.key}`}
                          onClick={() => {
                            setCharDraft((p) => {
                              const prevName = ELEMENT_LIST.find(
                                (x) => x.key === resolveCharacterElementKey(p)
                              )?.label;
                              const shouldSwapText =
                                !p.element.trim() ||
                                p.element.trim() === prevName ||
                                ELEMENT_LIST.some((x) => p.element.trim().startsWith(x.label));
                              const suffix = p.element.includes('·')
                                ? p.element.slice(p.element.indexOf('·')).trim()
                                : '';
                              return {
                                ...p,
                                elementKey: el.key,
                                element: shouldSwapText
                                  ? suffix
                                    ? `${el.label} ${suffix}`
                                    : el.label
                                  : p.element,
                              };
                            });
                            setCharDirty(true);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                            active
                              ? 'bg-white text-slate-950 border-slate-900 ring-2 ' + el.ringClass
                              : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white'
                          }`}
                        >
                          <img
                            src={el.iconUrl}
                            alt={el.label}
                            className="w-4 h-4 object-contain shrink-0"
                          />
                          <span>{el.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 7-Combat-Role Icon Selector (Strict Order: attacker..supporter) */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Chọn Biểu Tượng Combat Role
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Attacker → Defender → Summoner → Debuffer → Allrounder → Speeder → Supporter
                    </span>
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Chọn biểu tượng combat role nhân vật"
                    data-testid="admin-char-role-group"
                  >
                    {COMBAT_ROLE_LIST.map((roleMeta) => {
                      const selectedRoleKey = resolveCharacterCombatRoleKey(charDraft);
                      const active = selectedRoleKey === roleMeta.key;
                      return (
                        <button
                          key={roleMeta.key}
                          type="button"
                          data-testid={`admin-char-role-${roleMeta.key}`}
                          onClick={() => {
                            setCharDraft((p) => {
                              const prevRole = COMBAT_ROLE_LIST.find(
                                (r) => r.key === resolveCharacterCombatRoleKey(p)
                              );
                              const shouldSwapRoleText =
                                !p.role.trim() ||
                                p.role.trim() === prevRole?.label ||
                                p.role.trim() === prevRole?.sublabel ||
                                COMBAT_ROLE_LIST.some(
                                  (r) =>
                                    p.role.trim().toLowerCase() === r.label.toLowerCase() ||
                                    p.role.trim().toLowerCase() === r.sublabel.toLowerCase()
                                );
                              return {
                                ...p,
                                combatRoleKey: roleMeta.key,
                                role: shouldSwapRoleText ? roleMeta.sublabel : p.role,
                              };
                            });
                            setCharDirty(true);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-white text-slate-950 border-slate-900 ring-2 ' + roleMeta.ringClass
                              : 'bg-white/80 text-slate-600 border-slate-200 hover:bg-white'
                          }`}
                        >
                          <img
                            src={roleMeta.iconUrl}
                            alt={roleMeta.label}
                            className="w-4 h-4 object-contain shrink-0"
                          />
                          <span>{roleMeta.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="admin-char-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Tên Nhân Vật
              </label>
              <input
                id="admin-char-name"
                type="text"
                value={charDraft.name}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, name: e.target.value }));
                  setCharDirty(true);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-char-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Danh Hiệu
              </label>
              <input
                id="admin-char-title"
                type="text"
                value={charDraft.title}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, title: e.target.value }));
                  setCharDirty(true);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            {resolveCharacterKind(charDraft) !== 'protagonist' && (
              <>
                <div>
                  <label htmlFor="admin-char-element" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên Hệ Hiển Thị
                  </label>
                  <input
                    id="admin-char-element"
                    type="text"
                    value={charDraft.element}
                    onChange={(e) => {
                      setCharDraft((p) => ({ ...p, element: e.target.value }));
                      setCharDirty(true);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="admin-char-role" className="block text-xs font-semibold text-slate-700 mb-1">
                    Vai Trò (Vận Mệnh / Class)
                  </label>
                  <input
                    id="admin-char-role"
                    type="text"
                    value={charDraft.role}
                    onChange={(e) => {
                      setCharDraft((p) => ({ ...p, role: e.target.value }));
                      setCharDirty(true);
                    }}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="admin-char-faction" className="block text-xs font-semibold text-slate-700 mb-1">
                Phe Phái / Đoàn
              </label>
              <input
                id="admin-char-faction"
                type="text"
                value={charDraft.faction}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, faction: e.target.value }));
                  setCharDirty(true);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-char-nation" className="block text-xs font-semibold text-slate-700 mb-1">
                Quốc Gia / Vùng Đất
              </label>
              <input
                id="admin-char-nation"
                type="text"
                value={charDraft.nation || ''}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, nation: e.target.value }));
                  setCharDirty(true);
                }}
                placeholder="Ví dụ: Đế Quốc Pha Lê Aurelle"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-char-species" className="block text-xs font-semibold text-slate-700 mb-1">
                Chủng Loại
              </label>
              <input
                id="admin-char-species"
                type="text"
                value={charDraft.species || ''}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, species: e.target.value }));
                  setCharDirty(true);
                }}
                placeholder="Ví dụ: Nhân Loại, Tinh Linh..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            {resolveCharacterKind(charDraft) !== 'protagonist' && (
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div>
                  <label htmlFor="admin-char-version" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phiên bản ra mắt (VD: 1.0, 1.1, 2.0)
                  </label>
                  <input
                    id="admin-char-version"
                    data-testid="admin-char-version-input"
                    type="text"
                    value={charDraft.versionAdded || ''}
                    onChange={(e) => {
                      setCharDraft((p) => ({ ...p, versionAdded: e.target.value }));
                      setCharDirty(true);
                    }}
                    placeholder="Tự nhập VD: 1.0, 1.1, 2.3..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-col justify-end">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
                    Chọn nhanh phiên bản (tự gom nhóm 1.x, 2.x...)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {VERSION_SUGGESTIONS.map((ver) => (
                      <button
                        key={ver}
                        type="button"
                        onClick={() => {
                          setCharDraft((p) => ({ ...p, versionAdded: ver }));
                          setCharDirty(true);
                        }}
                        className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors ${
                          (charDraft.versionAdded || '').trim() === ver
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        v{ver}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="admin-char-cv" className="block text-xs font-semibold text-slate-700 mb-1">
                  Lồng tiếng (CV)
                </label>
                <input
                  id="admin-char-cv"
                  type="text"
                  value={charDraft.cv}
                  onChange={(e) => {
                    setCharDraft((p) => ({ ...p, cv: e.target.value }));
                    setCharDirty(true);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-char-bday" className="block text-xs font-semibold text-slate-700 mb-1">
                  Sinh nhật
                </label>
                <input
                  id="admin-char-bday"
                  type="text"
                  value={charDraft.birthday}
                  onChange={(e) => {
                    setCharDraft((p) => ({ ...p, birthday: e.target.value }));
                    setCharDirty(true);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="admin-char-bio" className="block text-xs font-semibold text-slate-700 mb-1">
                Tiểu sử &amp; Ghi chú
              </label>
              <textarea
                id="admin-char-bio"
                rows={3}
                value={charDraft.bio}
                onChange={(e) => {
                  setCharDraft((p) => ({ ...p, bio: e.target.value }));
                  setCharDirty(true);
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            {/* Các Form Hệ Của Main (Đa Hệ) Editor */}
            {resolveCharacterKind(charDraft) === 'protagonist' && (
              <div
                data-testid="admin-main-forms-editor"
                className="sm:col-span-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                      Các Form Hệ Của Main ({(charDraft.elementForms || []).length}/7)
                    </span>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Mỗi Form có Hệ, Combat Role, Phiên bản, Ảnh chân dung và Ảnh E6 riêng — đổi qua lại trực tiếp trên trang Wiki Nhân Vật
                    </p>
                  </div>
                  {(charDraft.elementForms || []).length < 7 && (
                    <button
                      type="button"
                      data-testid="admin-add-main-form-btn"
                      onClick={handleAddMainElementForm}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm Form Hệ
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {(charDraft.elementForms || []).map((form, idx) => {
                    const elMeta = ELEMENT_META[form.elementKey] || ELEMENT_META.quantum;
                    const formRoleKey = form.combatRoleKey || resolveCharacterCombatRoleKey(charDraft);
                    return (
                      <div
                        key={form.id || idx}
                        data-testid={`admin-main-form-${idx}`}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={elMeta.iconUrl}
                              alt={elMeta.label}
                              className="w-5 h-5 object-contain shrink-0"
                            />
                            <span className="text-xs font-bold text-slate-900 truncate">
                              Form {idx + 1}: {form.formName || `Hệ ${elMeta.label}`}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              (Hệ {elMeta.label})
                            </span>
                          </div>
                          {(charDraft.elementForms || []).length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMainElementForm(idx)}
                              aria-label={`Xóa form ${form.formName || idx + 1}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Xóa form
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`admin-form-name-${idx}`}
                              className="block text-[11px] font-semibold text-slate-600 mb-1"
                            >
                              Tên Form
                            </label>
                            <input
                              id={`admin-form-name-${idx}`}
                              data-testid={`admin-form-name-${idx}`}
                              type="text"
                              value={form.formName}
                              onChange={(e) =>
                                handleUpdateMainElementForm(idx, { formName: e.target.value })
                              }
                              placeholder={`VD: Main · ${elMeta.label}`}
                              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`admin-form-ver-${idx}`}
                              className="block text-[11px] font-semibold text-slate-600 mb-1"
                            >
                              Phiên bản
                            </label>
                            <input
                              id={`admin-form-ver-${idx}`}
                              type="text"
                              value={form.versionAdded || ''}
                              onChange={(e) =>
                                handleUpdateMainElementForm(idx, {
                                  versionAdded: e.target.value,
                                })
                              }
                              placeholder="VD: 1.0, 2.0..."
                              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            Hệ của Form này
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {ELEMENT_LIST.map((el) => {
                              const active = form.elementKey === el.key;
                              return (
                                <button
                                  key={el.key}
                                  type="button"
                                  data-testid={`admin-form-el-${idx}-${el.key}`}
                                  onClick={() =>
                                    handleUpdateMainElementForm(idx, {
                                      elementKey: el.key,
                                      elementLabel: el.label,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                                    active
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                                  }`}
                                >
                                  <img
                                    src={el.iconUrl}
                                    alt={el.label}
                                    className="w-3.5 h-3.5 object-contain"
                                  />
                                  <span>{el.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="block text-[11px] font-semibold text-slate-600">
                            Combat Role của Form này
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {COMBAT_ROLE_LIST.map((r) => {
                              const active = formRoleKey === r.key;
                              return (
                                <button
                                  key={r.key}
                                  type="button"
                                  data-testid={`admin-form-role-${idx}-${r.key}`}
                                  onClick={() =>
                                    handleUpdateMainElementForm(idx, {
                                      combatRoleKey: r.key,
                                      roleLabel: r.sublabel,
                                    })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                                    active
                                      ? 'bg-slate-900 text-white border-slate-900'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                                  }`}
                                >
                                  <img
                                    src={r.iconUrl}
                                    alt={r.label}
                                    className="w-3.5 h-3.5 object-contain rounded bg-white p-0.5"
                                  />
                                  <span>{r.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {/* Form Portrait */}
                          <div
                            tabIndex={0}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleMainFormDrop(idx, 'avatarUrl', e)}
                            onPaste={(e) => handleMainFormPaste(idx, 'avatarUrl', e)}
                            className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 space-y-1.5 focus:outline-none focus:border-indigo-500"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-700">
                                Ảnh Form {idx + 1}
                              </span>
                              <div className="flex items-center gap-2">
                                <label className="cursor-pointer text-[11px] font-semibold text-indigo-700 hover:underline">
                                  Chọn ảnh
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleMainFormFilePick(idx, 'avatarUrl', e)}
                                  />
                                </label>
                                {form.avatarUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateMainElementForm(idx, { avatarUrl: '' })
                                    }
                                    className="text-[11px] font-semibold text-red-600 hover:underline"
                                  >
                                    Xóa
                                  </button>
                                )}
                              </div>
                            </div>
                            {form.avatarUrl && (
                              <div className="h-20 w-full rounded bg-white border border-slate-200 overflow-hidden flex items-center justify-center">
                                <img
                                  src={form.avatarUrl}
                                  alt={form.formName}
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            )}
                            <input
                              type="text"
                              data-testid={`admin-form-avatar-url-${idx}`}
                              aria-label={`URL ảnh Form ${idx + 1}`}
                              value={form.avatarUrl || ''}
                              onChange={(e) =>
                                handleUpdateMainElementForm(idx, { avatarUrl: e.target.value })
                              }
                              placeholder="Kéo thả / Ctrl+V hoặc dán URL ảnh Form..."
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                            />
                          </div>

                          {/* Form E6 Art */}
                          <div
                            tabIndex={0}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleMainFormDrop(idx, 'e6ImageUrl', e)}
                            onPaste={(e) => handleMainFormPaste(idx, 'e6ImageUrl', e)}
                            className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 space-y-1.5 focus:outline-none focus:border-amber-500"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-700">
                                Ảnh E6 Form {idx + 1}
                              </span>
                              <div className="flex items-center gap-2">
                                <label className="cursor-pointer text-[11px] font-semibold text-amber-700 hover:underline">
                                  Chọn E6
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => handleMainFormFilePick(idx, 'e6ImageUrl', e)}
                                  />
                                </label>
                                {form.e6ImageUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateMainElementForm(idx, { e6ImageUrl: '' })
                                    }
                                    className="text-[11px] font-semibold text-red-600 hover:underline"
                                  >
                                    Xóa
                                  </button>
                                )}
                              </div>
                            </div>
                            {form.e6ImageUrl && (
                              <div className="h-20 w-full rounded bg-slate-950 border border-slate-200 overflow-hidden flex items-center justify-center">
                                <img
                                  src={form.e6ImageUrl}
                                  alt={`E6 ${form.formName}`}
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            )}
                            <input
                              type="text"
                              data-testid={`admin-form-e6-url-${idx}`}
                              aria-label={`URL ảnh E6 Form ${idx + 1}`}
                              value={form.e6ImageUrl || ''}
                              onChange={(e) =>
                                handleUpdateMainElementForm(idx, { e6ImageUrl: e.target.value })
                              }
                              placeholder="Kéo thả / Ctrl+V hoặc dán URL Ảnh E6 Form..."
                              className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-[11px]"
                            />
                          </div>
                        </div>

                        <div>
                          <input
                            type="text"
                            aria-label={`Ghi chú Form ${idx + 1}`}
                            value={form.note || ''}
                            onChange={(e) =>
                              handleUpdateMainElementForm(idx, { note: e.target.value })
                            }
                            placeholder="Ghi chú ngắn về Form hệ này (bộ kỹ năng, cốt truyện mở khóa...)"
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mối Quan Hệ / Bond Nhân Vật Editor */}
            <div
              data-testid="admin-char-bonds-editor"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-rose-500" />
                  Mối Quan Hệ / Bond Nhân Vật ({(charDraft.bonds || []).length})
                </span>
                <span className="text-[11px] text-slate-500">
                  Hiển thị trực tiếp trên trang Wiki Nhân Vật
                </span>
              </div>

              {(charDraft.bonds || []).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(charDraft.bonds || []).map((b, idx) => (
                    <div
                      key={`${b.targetName}-${idx}`}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {b.targetName}{' '}
                          <span className="font-semibold text-rose-700">· {b.relation}</span>
                        </p>
                        {b.note && (
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                            {b.note}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCharBond(idx)}
                        aria-label={`Xóa Bond với ${b.targetName}`}
                        className="text-slate-400 hover:text-red-600 p-1 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div>
                  <label htmlFor="admin-bond-target-select" className="sr-only">
                    Chọn nhân vật liên kết
                  </label>
                  <select
                    id="admin-bond-target-select"
                    data-testid="admin-bond-target-select"
                    value={bondTargetSelect}
                    onChange={(e) => setBondTargetSelect(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
                  >
                    <option value="">-- Chọn nhân vật liên kết --</option>
                    {characters
                      .filter(
                        (c) => c.name.toLowerCase() !== charDraft.name.trim().toLowerCase()
                      )
                      .map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name} ({c.role})
                        </option>
                      ))}
                    <option value="__custom__">+ Tự nhập tên khác...</option>
                  </select>
                </div>

                {bondTargetSelect === '__custom__' ? (
                  <input
                    id="admin-bond-custom-target"
                    data-testid="admin-bond-custom-target"
                    type="text"
                    value={bondCustomTarget}
                    onChange={(e) => setBondCustomTarget(e.target.value)}
                    placeholder="Nhập tên nhân vật / NPC..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                ) : (
                  <input
                    id="admin-bond-relation-input"
                    data-testid="admin-bond-relation-input"
                    type="text"
                    value={bondRelation}
                    onChange={(e) => setBondRelation(e.target.value)}
                    placeholder="Mối quan hệ (VD: Tri kỷ, Đối thủ...)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                )}

                {bondTargetSelect === '__custom__' && (
                  <input
                    id="admin-bond-relation-input"
                    data-testid="admin-bond-relation-input"
                    type="text"
                    value={bondRelation}
                    onChange={(e) => setBondRelation(e.target.value)}
                    placeholder="Mối quan hệ (VD: Tri kỷ, Đối thủ...)"
                    className="sm:col-span-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                )}

                <div className="sm:col-span-2 flex flex-wrap items-center gap-1">
                  {BOND_RELATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBondRelation(preset)}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        bondRelation === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="sm:col-span-2 flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    id="admin-bond-note-input"
                    data-testid="admin-bond-note-input"
                    type="text"
                    value={bondNote}
                    onChange={(e) => setBondNote(e.target.value)}
                    placeholder="Ghi chú ngắn về mối quan hệ (tùy chọn)..."
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    data-testid="admin-char-add-bond-btn"
                    onClick={handleAddCharBond}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm Bond
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Bottom Row: Kit Editor, Recommended Teams & Save */}
          <div className="lg:col-span-12 space-y-4">
            {/* Compact Kit & Ranked Recommended Odoramenta Editor */}
            <AdminCharacterKitEditor
              characterName={charDraft.name}
              kit={charDraft.kit}
              recommendedWeaponIds={charDraft.recommendedWeaponIds || []}
              weapons={weapons}
              onChangeKit={(nextKit) => {
                setCharDraft((p) => ({ ...p, kit: nextKit }));
                setCharDirty(true);
              }}
              onChangeRecommendedWeaponIds={(nextIds) => {
                setCharDraft((p) => ({
                  ...p,
                  recommendedWeaponIds: nextIds.length > 0 ? nextIds : undefined,
                }));
                setCharDirty(true);
              }}
            />

            {/* Đề Xuất Đội Hình (4-Slot Team Comp Builder + Flex Substitutes) */}
            <div
              data-testid="admin-char-teams-editor"
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 inline-flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-amber-600" />
                  Đề Xuất Đội Hình ({(charDraft.recommendedTeams || []).length})
                </span>
                <span className="text-[11px] text-slate-500">
                  Tối đa 4 thành viên/đội · chọn từ danh sách hoặc nhập tên tự do
                </span>
              </div>

              {(charDraft.recommendedTeams || []).length > 0 && (
                <div className="space-y-2">
                  {(charDraft.recommendedTeams || []).map((team) => (
                    <div
                      key={team.id}
                      data-testid={`admin-team-item-${team.id}`}
                      className={`rounded-lg border px-3 py-2.5 flex items-start justify-between gap-3 ${
                        editingTeamId === team.id
                          ? 'border-amber-400 bg-amber-50/70'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {team.name}
                          </span>
                          {team.archetype && (
                            <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                              {team.archetype}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {team.slots
                            .map(
                              (s) =>
                                `${s.characterName} (${s.role}${
                                  s.weaponName ? ` · ${s.weaponName}` : ''
                                })`
                            )
                            .join(' → ')}
                        </p>
                        {team.strategyNote && (
                          <p className="text-[11px] text-slate-500 line-clamp-2">
                            {team.strategyNote}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditCharTeam(team)}
                          aria-label={`Sửa đội hình ${team.name}`}
                          className="p-1 text-slate-500 hover:text-slate-900"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCharTeam(team.id)}
                          aria-label={`Xóa đội hình ${team.name}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Team Builder Sub-Panel */}
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="admin-team-name-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Tên Đội Hình
                    </label>
                    <input
                      id="admin-team-name-input"
                      data-testid="admin-team-name-input"
                      type="text"
                      value={teamNameDraft}
                      onChange={(e) => setTeamNameDraft(e.target.value)}
                      placeholder="VD: Đội Hình Bộc Phá Tinh Tú"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-team-archetype-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Lối Chơi / Archetype
                    </label>
                    <input
                      id="admin-team-archetype-input"
                      data-testid="admin-team-archetype-input"
                      type="text"
                      value={teamArchetypeDraft}
                      onChange={(e) => setTeamArchetypeDraft(e.target.value)}
                      placeholder="VD: Hypercarry, Quickswap..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {TEAM_ARCHETYPE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTeamArchetypeDraft(preset)}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        teamArchetypeDraft === preset
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="admin-team-note-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ghi Chú Vận Hành / Rotation
                  </label>
                  <input
                    id="admin-team-note-input"
                    data-testid="admin-team-note-input"
                    type="text"
                    value={teamNoteDraft}
                    onChange={(e) => setTeamNoteDraft(e.target.value)}
                    placeholder="VD: Mở khiên → Buff tốc độ → DPS dồn sát thương..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-700">
                      Thành viên đội hình ({teamSlotsDraft.length}/4)
                    </span>
                    {teamSlotsDraft.length < 4 && (
                      <button
                        type="button"
                        data-testid="admin-team-add-slot-btn"
                        onClick={() =>
                          setTeamSlotsDraft((prev) => [
                            ...prev,
                            { characterName: '', role: 'Sub-DPS', weaponName: '' },
                          ])
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:text-amber-900"
                      >
                        <Plus className="w-3 h-3" />
                        Thêm vị trí
                      </button>
                    )}
                  </div>

                  <datalist id="admin-team-char-options">
                    {characters.map((c) => (
                      <option key={c.name} value={c.name} />
                    ))}
                  </datalist>
                  <datalist id="admin-team-role-options">
                    {TEAM_ROLE_PRESETS.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                  <datalist id="admin-team-weapon-options">
                    {weapons.map((w) => (
                      <option key={w.id} value={w.name} />
                    ))}
                  </datalist>

                  {teamSlotsDraft.map((slot, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center rounded-lg bg-slate-50 p-2 border border-slate-200/70"
                    >
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          list="admin-team-char-options"
                          aria-label={`Tên nhân vật vị trí ${idx + 1}`}
                          data-testid={`admin-team-slot-char-${idx}`}
                          value={slot.characterName}
                          onChange={(e) =>
                            setTeamSlotsDraft((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, characterName: e.target.value } : row
                              )
                            )
                          }
                          placeholder={`Vị trí ${idx + 1}: Tên nhân vật...`}
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          list="admin-team-role-options"
                          aria-label={`Vai trò vị trí ${idx + 1}`}
                          data-testid={`admin-team-slot-role-${idx}`}
                          value={slot.role}
                          onChange={(e) =>
                            setTeamSlotsDraft((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, role: e.target.value } : row
                              )
                            )
                          }
                          placeholder="Vai trò (DPS Chính...)"
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          list="admin-team-weapon-options"
                          aria-label={`Odoramenta vị trí ${idx + 1}`}
                          data-testid={`admin-team-slot-weapon-${idx}`}
                          value={slot.weaponName || ''}
                          onChange={(e) =>
                            setTeamSlotsDraft((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, weaponName: e.target.value } : row
                              )
                            )
                          }
                          placeholder="Odoramenta gợi ý (tùy chọn)..."
                          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        {teamSlotsDraft.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setTeamSlotsDraft((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Xóa vị trí ${idx + 1}`}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="sm:col-span-12">
                        <input
                          type="text"
                          aria-label={`Nhân vật thay thế vị trí ${idx + 1}`}
                          data-testid={`admin-team-slot-alts-${idx}`}
                          value={(slot.altCharacters || []).join(', ')}
                          onChange={(e) => {
                            const list = e.target.value
                              .split(',')
                              .map((x) => x.trim())
                              .slice(0, 4);
                            setTeamSlotsDraft((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, altCharacters: list } : row
                              )
                            );
                          }}
                          placeholder="Thay thế / Flex (tùy chọn, cách nhau dấu phẩy): VD: Bertha, Felix, Eiden..."
                          className="w-full rounded-md border border-dashed border-slate-300 bg-white px-2.5 py-1 text-[11px] text-slate-700 placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {editingTeamId && (
                    <button
                      type="button"
                      onClick={() => resetTeamBuilder()}
                      className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      Hủy sửa đội
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="admin-char-add-team-btn"
                    onClick={handleSaveCharTeam}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {editingTeamId ? 'Cập Nhật Đội Hình' : 'Thêm Đội Hình Vào Hồ Sơ'}
                  </button>
                </div>
              </div>
            </div>
            {(charError || charSuccess) && (
              <div className="sm:col-span-2">
                {charError && (
                  <p className="text-xs font-semibold text-red-600">{charError}</p>
                )}
                {charSuccess && (
                  <p className="text-xs font-semibold text-emerald-700" data-testid="admin-char-success">
                    {charSuccess}
                  </p>
                )}
              </div>
            )}
            <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-3">
              {editingCharOriginalName &&
                characters.some(
                  (c) =>
                    c.name.toLowerCase() === editingCharOriginalName.toLowerCase()
                ) && (
                  <button
                    type="button"
                    data-testid="admin-delete-char-btn"
                    onClick={handleDeleteCurrentChar}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                    Xóa Nhân Vật
                  </button>
                )}
              <button
                type="submit"
                data-testid="admin-char-submit"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Save className="w-4 h-4" />
                {isApprovalContributor ? 'Gửi Hồ Sơ Lên QTV Duyệt' : 'Lưu Hồ Sơ Nhân Vật'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Dedicated Weapon Arsenal Manager Section */}
      {(() => {
        const cleanQuery = adminWeaponQuery.trim().toLowerCase();
        const filteredAdminWeapons = weapons.filter((wp) => {
          const resolvedRole = resolveWeaponCombatRoleKey(wp, characters);
          if (adminWeaponRoleFilter !== 'all' && resolvedRole !== adminWeaponRoleFilter) {
            return false;
          }
          if (adminWeaponTypeFilter !== 'all' && wp.weaponType !== adminWeaponTypeFilter) {
            return false;
          }
          if (cleanQuery) {
            const roleMeta = getWeaponCombatRoleMeta(wp, characters);
            const hay = `${wp.name} ${wp.weaponType} ${roleMeta.label} ${roleMeta.sublabel} ${
              wp.signatureCharacter || ''
            } ${wp.versionAdded || ''}`.toLowerCase();
            if (!hay.includes(cleanQuery)) return false;
          }
          return true;
        });
        const pagedAdminWeapons = paginateItems(filteredAdminWeapons, adminWeaponPage, 6);
        const allWeaponTypes = Array.from(
          new Set<string>([
            ...DEFAULT_WEAPON_TYPES,
            ...weapons.map((w) => w.weaponType).filter(Boolean),
          ])
        );

        return (
          <section
            ref={weaponSectionRef}
            data-testid="admin-weapon-section"
            className={`${
              adminTab === 'weapons' ? 'block' : 'hidden'
            } scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-6`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Swords className="w-5 h-5 text-amber-500" />
                  Kho Odoramenta · Quản Lý Odoramenta &amp; Chỉ Số ({weapons.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Thêm mới hoặc chỉnh sửa Odoramenta, bảng chỉ số chi tiết, kỹ năng nội tại, phiên bản và nhân vật trấn phái
                </p>
              </div>
              {editingWeaponId && (
                <button
                  type="button"
                  onClick={resetWeaponForm}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                  Hủy sửa Odoramenta
                </button>
              )}
            </div>

            <form
              noValidate
              onSubmit={submitWeapon}
              className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start rounded-xl border p-5 ${
                editingWeaponId
                  ? 'border-amber-400 bg-amber-50/20'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              {/* Left Column: Optional 1:1 Odoramenta Illustration + SVG Preview */}
              <div className="lg:col-span-4 space-y-3">
                <div
                  tabIndex={0}
                  data-testid="admin-weapon-paste-zone"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingWeapon(true);
                  }}
                  onDragLeave={() => setIsDraggingWeapon(false)}
                  onDrop={handleWeaponDrop}
                  onPaste={(e) => handleWeaponPaste(e, true)}
                  className={`rounded-xl border-2 border-dashed p-4 text-center space-y-3 focus:outline-none focus:border-amber-500 ${
                    isDraggingWeapon
                      ? 'border-amber-500 bg-amber-50'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-700">
                    Ảnh Odoramenta (Tỉ lệ 1:1 · Tùy chọn)
                  </p>
                  <div className="mx-auto w-44 h-44 aspect-square rounded-2xl overflow-hidden border border-slate-200 shadow-2xs">
                    <WeaponEmblemArtwork
                      weapon={{
                        imageUrl: weaponImageUrl,
                        name: weaponName || 'Odoramenta',
                        weaponType,
                        rarity: weaponRarity,
                        elementKey: weaponElementKey || undefined,
                      }}
                      size="md"
                      className="w-full h-full"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Hỗ trợ kéo thả / Ctrl+V ảnh vuông 1:1 (cỡ 726×727). Nếu chưa có ảnh riêng, hệ thống hiển thị biểu tượng mặc định.
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => weaponFileRef.current?.click()}
                      className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Chọn ảnh
                    </button>
                    {weaponImageUrl && (
                      <button
                        type="button"
                        onClick={() => setWeaponImageUrl('')}
                        className="text-xs font-semibold text-red-600 underline"
                      >
                        Dùng biểu tượng mặc định
                      </button>
                    )}
                  </div>
                  <input
                    ref={weaponFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleWeaponFilePick}
                    className="hidden"
                  />
                  <input
                    type="text"
                    aria-label="Đường dẫn ảnh Odoramenta"
                    value={weaponImageUrl}
                    onChange={(e) => setWeaponImageUrl(e.target.value)}
                    placeholder="Hoặc dán URL ảnh Odoramenta..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* Right Column: Odoramenta Specs, Stats & Passive */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="admin-weapon-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Tên Odoramenta
                    </label>
                    <input
                      id="admin-weapon-name"
                      data-testid="admin-weapon-name-input"
                      type="text"
                      value={weaponName}
                      onChange={(e) => setWeaponName(e.target.value)}
                      placeholder="VD: Nhật Nguyệt Trường Hương"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1">
                      Độ Hiếm
                    </span>
                    <div className="flex items-center gap-1.5">
                      {([5, 4, 3] as WeaponRarity[]).map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setWeaponRarity(star)}
                          className={`flex-1 rounded-lg border py-2 font-mono text-xs font-bold transition-colors ${
                            weaponRarity === star
                              ? star === 5
                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                : star === 4
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {star}★
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Phân Loại Theo Combat Role
                  </span>
                  <div
                    data-testid="admin-weapon-role-group"
                    role="group"
                    aria-label="Chọn Combat Role cho Odoramenta"
                    className="flex flex-wrap items-center gap-2"
                  >
                    {COMBAT_ROLE_LIST.map((role) => {
                      const active = weaponCombatRoleKey === role.key;
                      return (
                        <button
                          key={role.key}
                          type="button"
                          data-testid={`admin-weapon-role-${role.key}`}
                          onClick={() => setWeaponCombatRoleKey(role.key)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                            active
                              ? `border-slate-900 bg-white text-slate-950 shadow-xs ring-2 ${role.ringClass}`
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <img
                            src={role.iconUrl}
                            alt={role.label}
                            className="w-4 h-4 object-contain shrink-0"
                          />
                          <div className="leading-tight">
                            <div>{role.label}</div>
                            <div className="text-[10px] font-normal text-slate-400">
                              {role.sublabel}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-weapon-type" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phân Loại Odoramenta (Phụ)
                  </label>
                  <input
                    id="admin-weapon-type"
                    data-testid="admin-weapon-type-input"
                    list="admin-weapon-type-options"
                    type="text"
                    value={weaponType}
                    onChange={(e) => setWeaponType(e.target.value)}
                    placeholder="Odoramenta, Tinh Chất, Hương Liệu..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                  <datalist id="admin-weapon-type-options">
                    {allWeaponTypes.map((wt) => (
                      <option key={wt} value={wt} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="admin-weapon-element" className="block text-xs font-semibold text-slate-700 mb-1">
                    Hệ Tương Hợp (Tùy chọn)
                  </label>
                  <select
                    id="admin-weapon-element"
                    value={weaponElementKey}
                    onChange={(e) => setWeaponElementKey(e.target.value as '' | ElementKey)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">Đa hệ / Không giới hạn</option>
                    {ELEMENT_LIST.map((el) => (
                      <option key={el.key} value={el.key}>
                        {el.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="admin-weapon-sig" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nhân Vật Trấn Phái (Tùy chọn)
                  </label>
                  <input
                    id="admin-weapon-sig"
                    data-testid="admin-weapon-sig-input"
                    list="admin-team-char-options"
                    type="text"
                    value={weaponSignatureChar}
                    onChange={(e) => {
                      const nextSig = e.target.value;
                      setWeaponSignatureChar(nextSig);
                      if (!editingWeaponId && nextSig.trim()) {
                        const matched = characters.find(
                          (c) => c.name.trim().toLowerCase() === nextSig.trim().toLowerCase()
                        );
                        if (matched) {
                          setWeaponCombatRoleKey(resolveCharacterCombatRoleKey(matched));
                        }
                      }
                    }}
                    placeholder="Chọn hoặc nhập tên nhân vật..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="admin-weapon-version" className="block text-xs font-semibold text-slate-700 mb-1">
                    Phiên Bản Ra Mắt
                  </label>
                  <input
                    id="admin-weapon-version"
                    data-testid="admin-weapon-version-input"
                    type="text"
                    value={weaponVersionAdded}
                    onChange={(e) => setWeaponVersionAdded(e.target.value)}
                    placeholder="VD: 1.0, 1.1, 2.0..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>

                {/* Dynamic Weapon Stats Rows */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Bảng Chỉ Số Odoramenta ({weaponStats.length}/10)
                    </span>
                    <button
                      type="button"
                      data-testid="admin-weapon-add-stat-btn"
                      onClick={() => handleAddWeaponStatRow()}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm chỉ số
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {WEAPON_STAT_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleAddWeaponStatRow(preset)}
                        className="rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    {weaponStats.map((row, idx) => (
                      <div
                        key={idx}
                        data-testid={`admin-weapon-stat-row-${idx}`}
                        className="grid grid-cols-12 gap-2 items-center"
                      >
                        <input
                          type="text"
                          aria-label={`Tên chỉ số ${idx + 1}`}
                          data-testid={`admin-weapon-stat-label-${idx}`}
                          value={row.label}
                          onChange={(e) =>
                            handleUpdateWeaponStatRow(idx, { label: e.target.value })
                          }
                          placeholder="Tên chỉ số (VD: ATK Cơ Bản)"
                          className="col-span-6 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          aria-label={`Giá trị chỉ số ${idx + 1}`}
                          data-testid={`admin-weapon-stat-value-${idx}`}
                          value={row.value}
                          onChange={(e) =>
                            handleUpdateWeaponStatRow(idx, { value: e.target.value })
                          }
                          placeholder="Giá trị (VD: 608, +66.2%)"
                          className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveWeaponStatRow(idx)}
                          aria-label={`Xóa dòng chỉ số ${idx + 1}`}
                          className="col-span-1 flex items-center justify-center p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="admin-weapon-passive-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên Kỹ Năng Nội Tại
                  </label>
                  <input
                    id="admin-weapon-passive-name"
                    data-testid="admin-weapon-passive-name-input"
                    type="text"
                    value={weaponPassiveName}
                    onChange={(e) => setWeaponPassiveName(e.target.value)}
                    placeholder="VD: Dư Âm Ngàn Sao (Tinh Luyện 1)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="admin-weapon-passive-desc" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mô Tả Hiệu Ứng &amp; Chỉ Số Nội Tại
                  </label>
                  <textarea
                    id="admin-weapon-passive-desc"
                    data-testid="admin-weapon-passive-input"
                    rows={3}
                    value={weaponPassiveDesc}
                    onChange={(e) => setWeaponPassiveDesc(e.target.value)}
                    placeholder="VD: Tăng 24% ST Bạo Kích. Sau khi thi triển Tuyệt Kỹ, tăng 30% Sát Thương Toàn Đội trong 12 giây..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="admin-weapon-description" className="block text-xs font-semibold text-slate-700 mb-1">
                    Cốt Truyện / Ghi Chú Sử Dụng (Tùy chọn)
                  </label>
                  <input
                    id="admin-weapon-description"
                    type="text"
                    value={weaponDescription}
                    onChange={(e) => setWeaponDescription(e.target.value)}
                    placeholder="Mô tả ngắn nguồn gốc hoặc ghi chú build..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                {(weaponError || weaponSuccess) && (
                  <div className="sm:col-span-2">
                    {weaponError && (
                      <p className="text-xs font-semibold text-red-600">{weaponError}</p>
                    )}
                    {weaponSuccess && (
                      <p className="text-xs font-semibold text-emerald-700" data-testid="admin-weapon-success">
                        {weaponSuccess}
                      </p>
                    )}
                  </div>
                )}

                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="submit"
                    data-testid="admin-weapon-submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap"
                  >
                    <Save className="w-4 h-4" />
                    {editingWeaponId
                      ? isApprovalContributor
                        ? 'Gửi Đề Xuất Sửa Odoramenta'
                        : 'Lưu Thay Đổi Odoramenta'
                      : isApprovalContributor
                        ? 'Gửi Odoramenta Lên QTV Duyệt'
                        : 'Thêm Odoramenta Vào Kho'}
                  </button>
                </div>
              </div>
            </form>

            {/* Odoramenta Inventory Management List */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <p className="text-xs font-bold text-slate-700">
                  Danh Sách Odoramenta Hiện Có ({filteredAdminWeapons.length})
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Tìm Odoramenta trong quản trị"
                      value={adminWeaponQuery}
                      onChange={(e) => {
                        setAdminWeaponQuery(e.target.value);
                        setAdminWeaponPage(1);
                      }}
                      placeholder="Tìm Odoramenta, char, Ver..."
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:bg-white focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Lọc Combat Role Odoramenta trong quản trị"
                    data-testid="admin-weapon-role-filter"
                    value={adminWeaponRoleFilter}
                    onChange={(e) => {
                      setAdminWeaponRoleFilter(e.target.value as 'all' | CombatRoleKey);
                      setAdminWeaponPage(1);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="all">Mọi Combat Role</option>
                    {COMBAT_ROLE_LIST.map((role) => (
                      <option key={role.key} value={role.key}>
                        {role.label} ({role.sublabel})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Lọc phân loại Odoramenta trong quản trị"
                    value={adminWeaponTypeFilter}
                    onChange={(e) => {
                      setAdminWeaponTypeFilter(e.target.value);
                      setAdminWeaponPage(1);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="all">Tất cả kiểu</option>
                    {allWeaponTypes.map((wt) => (
                      <option key={wt} value={wt}>
                        {wt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                data-testid="admin-weapon-list"
                className="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                {pagedAdminWeapons.items.map((wp) => {
                  const wpRoleMeta = getWeaponCombatRoleMeta(wp, characters);
                  return (
                  <div
                    key={wp.id}
                    data-testid={`admin-weapon-card-${wp.id}`}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      editingWeaponId === wp.id
                        ? 'border-amber-400 bg-amber-50/60'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 aspect-square rounded-lg shrink-0 border border-slate-200 overflow-hidden">
                        <WeaponEmblemArtwork
                          weapon={wp}
                          size="sm"
                          className="w-full h-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-amber-600 tabular-nums shrink-0">
                            {wp.rarity}★
                          </span>
                          <img
                            src={wpRoleMeta.iconUrl}
                            alt={wpRoleMeta.label}
                            title={`Combat Role: ${wpRoleMeta.label}`}
                            className="w-3.5 h-3.5 object-contain shrink-0"
                          />
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {wp.name}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          <span className="font-semibold text-slate-700">{wpRoleMeta.label}</span>
                          {' · '}
                          {wp.weaponType}
                          {wp.versionAdded ? ` · v${wp.versionAdded}` : ''}
                          {wp.signatureCharacter ? ` · Trấn ${wp.signatureCharacter}` : ''}
                        </p>
                        {wp.stats.length > 0 && (
                          <p className="text-[11px] font-mono text-slate-700 truncate mt-0.5 tabular-nums">
                            {wp.stats
                              .slice(0, 2)
                              .map((s) => `${s.label}: ${s.value}`)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`admin-edit-weapon-${wp.id}`}
                        onClick={() => startEditWeapon(wp)}
                        aria-label={`Sửa Odoramenta ${wp.name}`}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-testid={`admin-delete-weapon-${wp.id}`}
                        onClick={() => {
                          if (editingWeaponId === wp.id) resetWeaponForm();
                          onDeleteWeapon(wp.id);
                        }}
                        aria-label={`Xóa Odoramenta ${wp.name}`}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
                })}
              </div>

              <PaginationBar
                compact
                currentPage={pagedAdminWeapons.page}
                totalPages={pagedAdminWeapons.totalPages}
                totalItems={pagedAdminWeapons.totalItems}
                startIndex={pagedAdminWeapons.startIndex}
                endIndex={pagedAdminWeapons.endIndex}
                itemLabel="Odoramenta"
                onPageChange={setAdminWeaponPage}
                testIdPrefix="admin-weapons"
              />
            </div>
          </section>
        );
      })()}

      {/* Combo 2-Skin Discount Builder & List */}
      <section
        data-testid="admin-combo-section"
        className={`${
          adminTab === 'combos' ? 'block' : 'hidden'
        } rounded-2xl border border-slate-200 bg-white p-6 space-y-6`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-amber-500" />
              Quản Lý Combo Bán 2 Skin Giảm Giá ({combos.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ghép 2 trang phục thành gói bán giảm giá trong Cửa Hàng Skin
            </p>
          </div>
          {editingComboId && (
            <button
              type="button"
              onClick={resetComboForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <X className="w-3.5 h-3.5" />
              Hủy sửa combo
            </button>
          )}
        </div>

        <form
          noValidate
          onSubmit={submitCombo}
          className={`rounded-xl border p-5 space-y-4 ${
            editingComboId
              ? 'border-amber-400 bg-amber-50/30'
              : 'border-slate-200 bg-slate-50/50'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="admin-combo-skin1" className="block text-xs font-semibold text-slate-700 mb-1">
                Trang Phục 1
              </label>
              <select
                id="admin-combo-skin1"
                value={comboSkin1Id}
                onChange={(e) => {
                  const next = e.target.value;
                  setComboSkin1Id(next);
                  handleComboSkinsChange(next, comboSkin2Id, comboCurrency);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {skins.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.character} · {formatSkinTierLabel(s.tier)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-combo-skin2" className="block text-xs font-semibold text-slate-700 mb-1">
                Trang Phục 2
              </label>
              <select
                id="admin-combo-skin2"
                value={comboSkin2Id}
                onChange={(e) => {
                  const next = e.target.value;
                  setComboSkin2Id(next);
                  handleComboSkinsChange(comboSkin1Id, next, comboCurrency);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {skins.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.character} · {formatSkinTierLabel(s.tier)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="admin-combo-title" className="block text-xs font-semibold text-slate-700 mb-1">
                Tên Gói Combo
              </label>
              <input
                id="admin-combo-title"
                type="text"
                value={comboTitle}
                onChange={(e) => setComboTitle(e.target.value)}
                placeholder="Ví dụ: Combo Đôi Lễ Hội Mùa Đông"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-combo-currency" className="block text-xs font-semibold text-slate-700 mb-1">
                Loại tiền bán
              </label>
              <select
                id="admin-combo-currency"
                value={comboCurrency}
                onChange={(e) => {
                  const next = e.target.value as 'stone_normal' | 'stone_star';
                  setComboCurrency(next);
                  handleComboSkinsChange(comboSkin1Id, comboSkin2Id, next);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="stone_normal">Ngọc Thường</option>
                <option value="stone_star">Đá Đặc Biệt</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-combo-end" className="block text-xs font-semibold text-slate-700 mb-1">
                Thời hạn ưu đãi
              </label>
              <input
                id="admin-combo-end"
                type="text"
                value={comboEndLabel}
                onChange={(e) => setComboEndLabel(e.target.value)}
                placeholder="14 ngày"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-combo-orig" className="block text-xs font-semibold text-slate-700 mb-1">
                Tổng giá gốc
              </label>
              <input
                id="admin-combo-orig"
                type="number"
                min={2}
                value={comboOriginalPrice}
                onChange={(e) => setComboOriginalPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="admin-combo-price" className="block text-xs font-semibold text-slate-700 mb-1">
                Giá Combo sau giảm
              </label>
              <input
                id="admin-combo-price"
                type="number"
                min={1}
                value={comboPrice}
                onChange={(e) => setComboPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="admin-combo-badge" className="block text-xs font-semibold text-slate-700 mb-1">
                Nhãn giảm giá
              </label>
              <input
                id="admin-combo-badge"
                type="text"
                value={comboBadgeLabel}
                onChange={(e) => setComboBadgeLabel(e.target.value)}
                placeholder="Giảm 30%"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col justify-end">
              <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                Áp dụng nhanh mức giảm
              </span>
              <div className="flex items-center gap-1.5">
                {[15, 25, 30, 40].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => applyComboPercent(pct)}
                    className="flex-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 py-2 text-xs font-bold text-amber-900"
                  >
                    -{pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="admin-combo-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Mô tả Combo
            </label>
            <input
              id="admin-combo-desc"
              type="text"
              value={comboDesc}
              onChange={(e) => setComboDesc(e.target.value)}
              placeholder="Mô tả gói ưu đãi hiển thị ngoài cửa hàng..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            />
          </div>

          {comboError && (
            <p className="text-xs font-semibold text-red-600">{comboError}</p>
          )}
          {comboSuccess && (
            <p className="text-xs font-semibold text-emerald-700">{comboSuccess}</p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="admin-combo-submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white"
            >
              {editingComboId ? (
                <>
                  <Save className="w-4 h-4" />
                  {isApprovalContributor ? 'Gửi Đề Xuất Sửa Combo' : 'Lưu Thay Đổi Combo'}
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {isApprovalContributor ? 'Gửi Combo Lên QTV Duyệt' : 'Tạo Combo 2 Skin'}
                </>
              )}
            </button>
          </div>
        </form>

        {/* Active Combos List */}
        {combos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {combos.map((combo) => {
              const items = combo.skinIds
                .map((id) => skins.find((s) => s.id === id))
                .filter((s): s is Skin => Boolean(s));
              const meta = CURRENCY_META[combo.priceCurrency];
              return (
                <div
                  key={combo.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex -space-x-2 shrink-0">
                      {items.map((sk) => (
                        <img
                          key={sk.id}
                          src={sk.imageUrl}
                          alt={sk.name}
                          className="w-11 h-11 rounded-lg bg-white border border-slate-200 object-contain p-0.5"
                        />
                      ))}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {combo.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {items.map((s) => s.name).join(' + ')}
                      </p>
                      <p className="text-xs font-mono font-semibold text-rose-600 mt-0.5">
                        {combo.comboPrice.toLocaleString('vi-VN')} {meta.shortName}{' '}
                        <span className="line-through text-slate-400">
                          {combo.originalTotalPrice.toLocaleString('vi-VN')}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditCombo(combo)}
                      aria-label={`Sửa combo ${combo.title}`}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingComboId === combo.id) resetComboForm();
                        onDeleteCombo(combo.id);
                      }}
                      aria-label={`Xóa combo ${combo.title}`}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Crystal Banner Permanent Config + Legacy Skin Banner Editor */}
      {adminTab === 'banners' && (
        <AdminCrystalBannerConfig
          skins={skins}
          characters={characters}
          crystalPoolSkinIds={crystalPoolSkinIds}
          crystalChestCharacters={crystalChestCharacters}
          onUpdateCrystalPool={onUpdateCrystalPool}
          onUpdateCrystalChestCharacters={onUpdateCrystalChestCharacters}
        />
      )}

      <section
        data-testid="admin-banner-section"
        className={`${
          adminTab === 'banners' ? 'block' : 'hidden'
        } rounded-2xl border border-slate-200 bg-white p-6 space-y-6`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <ImagePlus className="w-5 h-5 text-amber-500" />
              Quản Lý Banner Gacha Skin ({banners.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tạo thêm Banner Gacha mới hoặc chọn Banner có sẵn để đổi ảnh nền, tiêu đề và danh sách Skin góp mặt (đồng bộ trực tiếp với bạn bè)
            </p>
          </div>

          <button
            type="button"
            data-testid="admin-create-banner-btn"
            onClick={startCreateBanner}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Tạo Banner Gacha Mới
          </button>
        </div>

        {/* Banner Selector Strip */}
        <div
          className="flex flex-wrap items-center gap-2"
          data-testid="admin-banner-tabs"
        >
          {banners.map((b) => {
            const active = !isCreatingBanner && b.id === activeBannerTarget.id;
            return (
              <button
                key={b.id}
                type="button"
                data-testid={`admin-banner-tab-${b.id}`}
                onClick={() => selectBannerForEdit(b)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate max-w-[200px]">{b.title}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    active ? 'bg-white/15 text-amber-300' : 'bg-white text-slate-500'
                  }`}
                >
                  {b.featuredSkinIds.length} skin
                </span>
              </button>
            );
          })}

          {isCreatingBanner && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950">
              <Plus className="w-3.5 h-3.5" />
              Đang tạo Banner Mới
            </span>
          )}
        </div>

        <form
          noValidate
          onSubmit={submitBannerConfig}
          onPaste={(e) => handleBannerPaste(e, false)}
          className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start rounded-xl border p-4 ${
            isCreatingBanner ? 'border-amber-400 bg-amber-50/20' : 'border-slate-100 bg-white'
          }`}
        >
          {/* Banner Artwork Dropzone + Ctrl+V */}
          <div
            tabIndex={0}
            data-testid="admin-banner-paste-zone"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingBanner(true);
            }}
            onDragLeave={() => setIsDraggingBanner(false)}
            onDrop={handleBannerDrop}
            onPaste={(e) => handleBannerPaste(e, true)}
            className={`lg:col-span-5 rounded-xl border-2 border-dashed p-4 text-center space-y-3 focus:outline-none focus:border-amber-500 ${
              isDraggingBanner ? 'border-amber-500 bg-amber-50' : 'border-slate-300 bg-slate-50/70'
            }`}
          >
            {bannerDraft.heroImageUrl ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/9]">
                <img
                  src={bannerDraft.heroImageUrl}
                  alt="Xem trước Banner Skin"
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (img.naturalWidth && img.naturalHeight) {
                      setBannerPreviewDims({ w: img.naturalWidth, h: img.naturalHeight });
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="py-10 text-xs text-slate-500">
                Kéo thả hoặc nhấn Ctrl+V dán ảnh Banner Skin
              </div>
            )}
            <div className="space-y-1 text-[11px]">
              <p className="inline-flex items-center justify-center gap-1 font-medium text-slate-600">
                <ClipboardPaste className="w-3.5 h-3.5 text-amber-600" />
                Khuyên dùng ảnh ngang <strong className="text-slate-900">1920 × 1080 px</strong> hoặc <strong className="text-slate-900">1280 × 720 px</strong> (tỉ lệ 16:9)
              </p>
              {bannerPreviewDims && (
                <p
                  className={`font-mono text-[11px] font-semibold ${
                    bannerPreviewDims.w >= 1280
                      ? 'text-emerald-700'
                      : bannerPreviewDims.w >= 960
                        ? 'text-slate-700'
                        : 'text-amber-700'
                  }`}
                >
                  Kích thước ảnh đang dùng: {bannerPreviewDims.w} × {bannerPreviewDims.h} px
                  {bannerPreviewDims.w < 960
                    ? ' (hơi nhỏ — nên thay ảnh ≥ 1280px)'
                    : bannerPreviewDims.w >= 1280
                      ? ' (rất sắc nét)'
                      : ' (khớp chuẩn 1:1 khung banner)'}
                </p>
              )}
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => bannerFileRef.current?.click()}
                className="rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Chọn ảnh Banner
              </button>
            </div>
            <input
              ref={bannerFileRef}
              type="file"
              accept="image/*"
              onChange={handleBannerFilePick}
              className="hidden"
            />
            <input
              type="text"
              aria-label="Đường dẫn ảnh Banner Skin"
              value={bannerDraft.heroImageUrl}
              onChange={(e) => {
                setBannerDraft((p) => ({ ...p, heroImageUrl: e.target.value }));
                setBannerDirty(true);
                setBannerSuccess('');
              }}
              placeholder="URL ảnh Banner..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          {/* Banner Metadata & Featured Skins Checklist */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="admin-banner-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Banner Skin
                </label>
                <input
                  id="admin-banner-title"
                  type="text"
                  value={bannerDraft.title}
                  onChange={(e) => {
                    setBannerDraft((p) => ({ ...p, title: e.target.value }));
                    setBannerDirty(true);
                    setBannerSuccess('');
                  }}
                  placeholder="Ví dụ: Dạ Tiệc Mùa Hè · Ver 2.5"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-banner-period" className="block text-xs font-semibold text-slate-700 mb-1">
                  Thời gian mở
                </label>
                <input
                  id="admin-banner-period"
                  type="text"
                  value={bannerDraft.period}
                  onChange={(e) => {
                    setBannerDraft((p) => ({ ...p, period: e.target.value }));
                    setBannerDirty(true);
                    setBannerSuccess('');
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-banner-sub" className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả Banner
              </label>
              <input
                id="admin-banner-sub"
                type="text"
                value={bannerDraft.subtitle}
                onChange={(e) => {
                  setBannerDraft((p) => ({ ...p, subtitle: e.target.value }));
                  setBannerDirty(true);
                  setBannerSuccess('');
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Chọn Skin Gacha góp mặt & đổi điểm trong Banner này ({bannerDraft.featuredSkinIds.length} đã chọn)
              </p>
              {(() => {
                const gachaOnlySkins = skins.filter(
                  (sk) => sk.acquisitionType === 'gacha' && !isCrystalSkin(sk)
                );
                if (gachaOnlySkins.length === 0) {
                  return (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                      Chưa có trang phục loại Gacha nào. Hãy thêm hoặc chọn Loại Skin là Skin Gacha ở biểu mẫu phía trên.
                    </p>
                  );
                }
                const pagedBannerSkins = paginateItems(gachaOnlySkins, bannerGachaPage, 6);
                return (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {pagedBannerSkins.items.map((sk) => {
                        const selected = bannerDraft.featuredSkinIds.includes(sk.id);
                        const pts =
                          sk.gachaPointCost && sk.gachaPointCost > 0
                            ? sk.gachaPointCost
                            : sk.tier === 5
                              ? 999
                              : 399;
                        return (
                          <div
                            key={sk.id}
                            className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                              selected
                                ? 'border-amber-400 bg-amber-50/70'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleBannerFeaturedSkin(sk.id)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                            >
                              <input
                                type="checkbox"
                                checked={selected}
                                readOnly
                                className="h-4 w-4 accent-slate-900 rounded shrink-0 pointer-events-none"
                              />
                              <img
                                src={sk.imageUrl}
                                alt={sk.name}
                                className="w-10 h-10 rounded-lg bg-white border border-slate-200 object-contain p-0.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                  {sk.name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {sk.character} · {formatSkinTierLabel(sk.tier)}
                                </p>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <input
                                key={`${sk.id}-${pts}`}
                                type="number"
                                min={1}
                                aria-label={`Điểm đổi huy hiệu cho ${sk.name}`}
                                defaultValue={pts}
                                onBlur={(e) => {
                                  const nextPts = Math.max(1, Number(e.target.value) || 999);
                                  if (nextPts !== pts) {
                                    onUpdateSkin({
                                      ...sk,
                                      gachaPointCost: nextPts,
                                      priceAmount: nextPts,
                                    });
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.currentTarget.blur();
                                  }
                                }}
                                className="w-16 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-mono text-right"
                              />
                              <span className="text-[10px] text-slate-500">điểm</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <PaginationBar
                      compact
                      currentPage={pagedBannerSkins.page}
                      totalPages={pagedBannerSkins.totalPages}
                      totalItems={pagedBannerSkins.totalItems}
                      startIndex={pagedBannerSkins.startIndex}
                      endIndex={pagedBannerSkins.endIndex}
                      itemLabel="skin Gacha"
                      onPageChange={setBannerGachaPage}
                      testIdPrefix="admin-banner-gacha"
                    />
                  </div>
                );
              })()}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                {isCreatingBanner && (
                  <button
                    type="button"
                    onClick={() => selectBannerForEdit(banners[0] || defaultBanner)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                    Hủy tạo mới
                  </button>
                )}
                {!isCreatingBanner && banners.length > 1 && (
                  <button
                    type="button"
                    data-testid="admin-delete-banner-btn"
                    onClick={() => {
                      const deletingId = activeBannerTarget.id;
                      const nextFirst = banners.find((b) => b.id !== deletingId) || defaultBanner;
                      onDeleteBanner(deletingId);
                      setSelectedBannerId(nextFirst.id);
                      setBannerDraft(nextFirst);
                      setBannerDirty(false);
                      setBannerSuccess('Đã xóa Banner Gacha.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-3.5 py-2 text-xs font-semibold text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa Banner này
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 ml-auto">
                {bannerDirty && !isCreatingBanner && (
                  <p className="text-xs font-semibold text-amber-700">
                    Có thay đổi chưa lưu — bấm Lưu để cập nhật
                  </p>
                )}
                {!bannerDirty && bannerSuccess && (
                  <p className="text-xs font-semibold text-emerald-700" data-testid="admin-banner-success">
                    {bannerSuccess}
                  </p>
                )}
                <button
                  type="submit"
                  data-testid="admin-banner-submit"
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                    isCreatingBanner || bannerDirty
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isCreatingBanner ? (
                    <>
                      <Plus className="w-4 h-4" />
                      {isApprovalContributor ? 'Gửi Banner Lên QTV Duyệt' : 'Lưu & Tạo Banner Gacha Mới'}
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {isApprovalContributor ? 'Gửi Đề Xuất Sửa Banner' : 'Lưu Cấu Hình Banner Skin'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {adminTab === 'battlepass' && onSaveBattlePassSeason && onDeleteBattlePassSeason && onSetActiveBattlePassSeason && (
        <AdminBattlePassEditor
          seasons={battlePassSeasons}
          activeSeasonId={activeBattlePassId}
          skins={skins}
          weapons={weapons}
          characters={characters}
          onSaveSeason={onSaveBattlePassSeason}
          onDeleteSeason={onDeleteBattlePassSeason}
          onSetActiveSeason={onSetActiveBattlePassSeason}
        />
      )}
    </div>
  );
};
