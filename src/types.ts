export type CharacterRarity = 4 | 5;

export type SkinTier = 4 | 5 | 'crystal';

export type SkinAcquisitionType = 'normal' | 'special' | 'gacha' | 'free';

export type BannerKind = 'limit' | 'normal';

export type CurrencyKind =
  | 'stone_normal'
  | 'stone_star'
  | 'ticket_normal'
  | 'ticket_limit'
  | 'gacha_points'
  | 'stone_purple'
  | 'crystal_gem'
  | 'crystal_shards';

export type CrystalMaterialKey =
  | 'crystal_resin'
  | 'equip_whetstone'
  | 'equip_core'
  | 'starlight_dust';

export type ElementKey =
  | 'fire'
  | 'lightning'
  | 'earth'
  | 'nature'
  | 'ice'
  | 'water'
  | 'quantum';

export interface CharacterBond {
  targetName: string;
  relation: string;
  note?: string;
}

export type WeaponRarity = 3 | 4 | 5;

export interface WeaponStatEntry {
  label: string;
  value: string;
}

export type CombatRoleKey =
  | 'attacker'
  | 'defender'
  | 'summoner'
  | 'debuffer'
  | 'allrounder'
  | 'speeder'
  | 'supporter';

export interface WeaponProfile {
  id: string;
  name: string;
  rarity: WeaponRarity;
  weaponType: string;
  combatRoleKey?: CombatRoleKey;
  elementKey?: ElementKey;
  signatureCharacter?: string;
  versionAdded?: string;
  imageUrl: string;
  stats: WeaponStatEntry[];
  passiveName?: string;
  passiveDescription: string;
  description?: string;
  releaseDate?: string;
}

export interface TeamCompSlot {
  characterName: string;
  role: string;
  weaponName?: string;
  elementKey?: ElementKey;
  note?: string;
  altCharacters?: string[];
}

export interface CharacterTeamComp {
  id: string;
  name: string;
  archetype?: string;
  strategyNote?: string;
  slots: TeamCompSlot[];
}

export interface CharacterStatEntry {
  label: string;
  value: string;
}

export interface CharacterSkillEntry {
  id: string;
  slot: string;
  name: string;
  tags?: string[];
  description: string;
  elementGain?: string;
  energyCost?: string;
  cooldown?: string;
}

export interface CharacterTalentEntry {
  id: string;
  slot: string;
  name: string;
  tags?: string[];
  description: string;
}

export interface CharacterEidolonEntry {
  level: number;
  name: string;
  description: string;
}

export interface CharacterKit {
  stats?: CharacterStatEntry[];
  bonusStats?: CharacterStatEntry[];
  skills?: CharacterSkillEntry[];
  talents?: CharacterTalentEntry[];
  eidolons?: CharacterEidolonEntry[];
}

export type CharacterSpecialKind = 'standard' | 'protagonist' | 'duo';

export interface CharacterElementForm {
  id: string;
  formName: string;
  elementKey: ElementKey;
  elementLabel?: string;
  combatRoleKey?: CombatRoleKey;
  roleLabel?: string;
  versionAdded?: string;
  avatarUrl?: string;
  e6ImageUrl?: string;
  note?: string;
}

export interface CharacterDuoMember {
  name: string;
  elementKey: ElementKey;
  elementLabel?: string;
  title?: string;
  avatarUrl?: string;
  note?: string;
}

export interface CharacterProfile {
  name: string;
  title: string;
  rarity: CharacterRarity;
  element: string;
  elementKey?: ElementKey;
  role: string;
  combatRoleKey?: CombatRoleKey;
  characterKind?: CharacterSpecialKind;
  elementForms?: CharacterElementForm[];
  duoPartners?: CharacterDuoMember[];
  faction: string;
  nation?: string;
  species?: string;
  versionAdded?: string;
  cv: string;
  birthday: string;
  avatarUrl: string;
  e6ImageUrl?: string;
  bio: string;
  bonds?: CharacterBond[];
  recommendedTeams?: CharacterTeamComp[];
  recommendedWeaponIds?: string[];
  kit?: CharacterKit;
}

export interface Skin {
  id: string;
  name: string;
  character: string;
  theme: string;
  tier: SkinTier;
  acquisitionType: SkinAcquisitionType;
  priceAmount: number;
  originalPrice?: number;
  discountEndLabel?: string;
  priceCurrency: CurrencyKind;
  gachaPointCost?: number;
  bannerId?: string;
  specialTag?: 'crystal' | 'battle_pass';
  crystalGemCost?: number;
  imageUrl: string;
  splashUrl?: string;
  tagline: string;
  description: string;
  effectSummary?: string;
  versionAdded?: string;
  releaseDate: string;
}

export interface Wallet {
  stoneNormal: number;
  stoneStar: number;
  ticketNormal: number;
  ticketLimit: number;
  gachaPoints: number;
  stonePurple?: number;
  crystalGem?: number;
  crystalShards?: number;
}

export interface NewsSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  dateLabel: string;
  imageUrl: string;
  actionLabel: string;
  targetTab: 'recommended' | 'shop' | 'skins' | 'gacha' | 'crystal' | 'characters' | 'weapons' | 'atlas';
  targetBannerId?: string;
  targetSkinId?: string;
}

export interface SkinCombo {
  id: string;
  title: string;
  description: string;
  skinIds: string[];
  priceCurrency: 'stone_normal' | 'stone_star';
  comboPrice: number;
  originalTotalPrice: number;
  badgeLabel?: string;
  discountEndLabel?: string;
}

export interface GachaBanner {
  id: string;
  title: string;
  subtitle: string;
  period: string;
  kind: BannerKind;
  featuredSkinIds: string[];
  heroImageUrl: string;
  accentFrom: string;
  accentTo: string;
}

export interface GachaMilestone {
  rollsRequired: number;
  label: string;
  rewardCurrency: CurrencyKind;
  rewardAmount: number;
}

export type SmallItemKey = 'moon_resin' | 'stamina_vial' | 'time_hourglass';

export interface RedemptionBoxItem {
  id: string;
  name: string;
  subtitle: string;
  pointCost: number;
  rewardKind?: 'currency' | 'item';
  rewardCurrency: CurrencyKind;
  rewardAmount: number;
  itemKey?: SmallItemKey;
  useRewardLabel?: string;
  limit: number;
  iconUrl: string;
  tierColor: 'gold' | 'purple' | 'blue';
}

export interface GachaPullItem {
  id: string;
  rarity: 3 | 4 | 5;
  label: string;
  sublabel: string;
  pointsEarned: number;
  skinUnlocked?: Skin;
  isDuplicateSkin?: boolean;
  isSkinDrop?: boolean;
  isCrystalGem?: boolean;
  isCharacterChest?: boolean;
  isMaterialDrop?: boolean;
  materialKey?: CrystalMaterialKey;
  materialAmount?: number;
  crystalShardsEarned?: number;
  rewardCurrency?: CurrencyKind;
  rewardAmount?: number;
  iconUrl?: string;
}

export interface GachaRollSummary {
  pulls: GachaPullItem[];
  highestRarity: 3 | 4 | 5;
  hasSkinDrop: boolean;
  totalPointsEarned: number;
  newSkinsUnlocked: Skin[];
  isCrystalMode?: boolean;
  crystalGemsEarned?: number;
  crystalShardsEarned?: number;
  characterChestsEarned?: number;
  materialsEarned?: Array<{
    key: CrystalMaterialKey;
    name: string;
    amount: number;
    iconUrl: string;
  }>;
}

export type ExchangeRecipeId =
  | 'stone_normal_to_ticket_normal'
  | 'stone_normal_to_ticket_limit'
  | 'stone_star_to_ticket_limit'
  | 'stone_normal_to_stone_star'
  | 'stone_normal_to_stone_purple'
  | 'points_to_ticket_limit'
  | 'points_to_ticket_normal';

export interface ExchangeRecipe {
  id: ExchangeRecipeId;
  title: string;
  fromCurrency: CurrencyKind;
  fromAmount: number;
  toCurrency: CurrencyKind;
  toAmount: number;
  fromLabel: string;
  toLabel: string;
}

export type SubmissionEntityType =
  | 'skin'
  | 'character'
  | 'weapon'
  | 'combo'
  | 'banner'
  | 'news';

export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface WorkspaceSubmission {
  id: string;
  workspaceId: string;
  entityType: SubmissionEntityType;
  action: 'upsert';
  targetId: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  previousName?: string;
  status: SubmissionStatus;
  authorUid: string;
  authorName: string;
  reviewNote?: string;
  reviewedByUid?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type PlotNodeKind = 'main' | 'side' | 'character' | 'event' | 'landmark';

export interface PlotArc {
  id: string;
  title: string;
  subtitle?: string;
  versionRange?: string;
  order: number;
  description?: string;
  updatedAt?: number;
}

export interface PlotChapterNode {
  id: string;
  arcId: string;
  parentId?: string;
  kind: PlotNodeKind;
  branchSide?: 'below' | 'above';
  title: string;
  versionLabel?: string;
  subtitle?: string;
  summary: string;
  keyBeats?: string[];
  featuredCharacters?: string[];
  imageUrl?: string;
  order: number;
  isHighlight?: boolean;
  updatedAt?: number;
}

export type BattlePassRewardKind =
  | 'stone_normal'
  | 'stone_star'
  | 'ticket_skin'
  | 'ticket_standard'
  | 'ticket_limit'
  | 'coin_gold'
  | 'coin_silver'
  | 'moon_resin'
  | 'stamina_vial'
  | 'time_hourglass'
  | 'crystal_shards'
  | 'upgrade_core'
  | 'skin'
  | 'effect_pack'
  | 'odoramenta_chest'
  | 'weapon_chest_4'
  | 'weapon_chest_5'
  | 'character_chest'
  | 'resource_chest';

export type BattlePassAuraStyle = 'celestial' | 'crimson' | 'aurora' | 'emerald' | 'amethyst';

export interface BattlePassEffectPack {
  id: string;
  name: string;
  description: string;
  auraStyle: BattlePassAuraStyle;
  accentHex: string;
  previewImageUrl?: string;
}

export interface BattlePassRewardItem {
  kind: BattlePassRewardKind;
  amount: number;
  label?: string;
  refId?: string;
  iconUrl?: string;
}

export interface BattlePassLevelSlot {
  level: number;
  free: BattlePassRewardItem;
  paid: BattlePassRewardItem;
  isHighlight?: boolean;
}

export interface BattlePassMission {
  id: string;
  title: string;
  description: string;
  expReward: number;
  cadence: 'daily' | 'weekly' | 'season';
}

export interface BattlePassSeason {
  id: string;
  title: string;
  subtitle: string;
  versionRange: string;
  seasonNumber: number;
  durationNote: string;
  unlockPriceNormalStones: number;
  plusPriceNormalStones?: number;
  plusBonusLevels?: number;
  expPerLevel: number;
  featuredSkinId: string;
  featuredHeroImageUrl?: string;
  accentFrom: string;
  accentTo: string;
  effectPack: BattlePassEffectPack;
  odoramentaChestTitle: string;
  odoramentaPoolWeaponIds?: string[];
  weaponChest4PoolIds?: string[];
  weaponChest5PoolIds?: string[];
  characterChestPoolNames?: string[];
  levels: BattlePassLevelSlot[];
  missions: BattlePassMission[];
  isActive?: boolean;
  updatedAt?: number;
}

export interface BattlePassInventory {
  standardTickets: number;
  limitedTickets: number;
  goldCoins: number;
  silverCoins: number;
  moonResin: number;
  staminaVial: number;
  timeHourglass: number;
  upgradeCores: number;
  odoramentaChests: number;
  weaponChests4: number;
  weaponChests5: number;
  characterChests: number;
  resourceChests: number;
  ownedOdoramentaIds: string[];
  ownedCharacterIds: string[];
  effectPacks: BattlePassEffectPack[];
  appliedEffectsBySkinId: Record<string, string>;
}

export interface BattlePassSeasonProgress {
  seasonId: string;
  unlocked: boolean;
  level: number;
  exp: number;
  claimedFreeLevels: number[];
  claimedPaidLevels: number[];
  completedMissionIds: string[];
}

export interface BattlePassUserState {
  progressBySeason: Record<string, BattlePassSeasonProgress>;
  inventory: BattlePassInventory;
}
