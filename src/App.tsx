import React, { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Compass,
  Crown,
  Gem,
  Layers,
  Map as MapIcon,
  Repeat,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { BattlePassView } from './components/BattlePassView';
import { CharacterShowcase } from './components/CharacterShowcase';
import { CloudShareModal, CloudSyncStatus } from './components/CloudShareModal';
import {
  CrystalGachaPanel,
  CRYSTAL_PERMANENT_BANNER_ID,
} from './components/CrystalGachaPanel';
import { CutoutImage } from './components/CutoutImage';
import { QuickConvertModal } from './components/CurrencyExchangeModal';
import { GachaRevealModal } from './components/GachaRevealModal';
import { GachaSection } from './components/GachaSection';
import { NewsCarousel } from './components/NewsCarousel';
import { PlotAtlasView } from './components/PlotAtlasView';
import { SkinCatalog } from './components/SkinCatalog';
import { SkinDetailModal } from './components/SkinDetailModal';
import { StoreShowcase } from './components/StoreShowcase';
import { WeaponShowcase } from './components/WeaponShowcase';
import {
  signInWithGoogle,
  signOutGoogle,
  subscribeAuthState,
} from './firebase';
import {
  DEFAULT_WORKSPACE_ID,
  formatCloudSyncErrorVi,
  isPermissionDeniedError,
  resolveWorkspaceIdFromSearch,
} from './utils/cloudPayload';
import {
  approveWorkspaceSubmission,
  addWorkspaceInvite,
  CloudInviteEntry,
  CloudWorkspaceMeta,
  deleteCloudBanner,
  CloudSnapshotPayload,
  deleteCloudCharacter,
  deleteCloudCombo,
  deleteCloudNewsSlide,
  deleteCloudPlotArc,
  deleteCloudPlotNode,
  deleteCloudSkin,
  deleteCloudWeapon,
  deleteWorkspaceSubmission,
  fetchWorkspaceCollectionsOnce,
  fetchWorkspaceSubmissionsOnce,
  isBootstrappedAdmin,
  listWorkspaceInvites,
  loadUserGachaStateCloud,
  probeWorkspaceAccess,
  pushLocalWorkspaceToCloud,
  rejectWorkspaceSubmission,
  removeWorkspaceInvite,
  saveUserGachaStateCloud,
  submitWorkspaceChange,
  subscribeWorkspaceRealtime,
  subscribeWorkspaceSubmissions,
  touchWorkspaceUpdatedAt,
  updateCloudSkinOrder,
  updateWorkspaceAccessMode,
  updateWorkspaceRequireApproval,
  upsertCloudBanner,
  upsertCloudBattlePass,
  upsertCloudCharacter,
  upsertCloudCombo,
  upsertCloudNewsSlide,
  upsertCloudPlotArc,
  upsertCloudPlotNode,
  upsertCloudSkin,
  upsertCloudWeapon,
  deleteCloudBattlePass,
  listCloudBattlePasses,
  loadUserBattlePassStateCloud,
  saveUserBattlePassStateCloud,
} from './utils/cloudSync';
import {
  buildWorkspaceTransferBundle,
  createSessionSeenCloudState,
  filterUnsubmittedDiffsAgainstPendingSubmissions,
  findChangedBanners,
  findUnsubmittedLocalDiffs,
  LocalSeedBaseline,
  makeDirtyEntityKey,
  mergeImportedTransferBundle,
  mergeSubmissionsLists,
  mergeWorkspaceStateFromCloud,
  parseBannerFromPayload,
  parseCharacterFromPayload,
  parseNewsFromPayload,
  parseSkinFromPayload,
  parseWeaponFromPayload,
  parseWorkspaceTransferBundle,
  SessionSeenCloudState,
  summarizePendingSubmissionsByAuthor,
  summarizeSeedBaseline,
  UnsubmittedLocalDiffs,
} from './utils/cloudMerge';
import {
  CRYSTAL_FIRST_SKIN_IMAGE,
  CURRENCY_META,
  INITIAL_BANNERS,
  INITIAL_CHARACTERS,
  INITIAL_COMBOS,
  INITIAL_NEWS_SLIDES,
  INITIAL_SKINS,
  INITIAL_WALLET,
  INITIAL_WEAPONS,
  SMALL_ITEM_META,
} from './data/seedData';
import {
  BannerKind,
  BattlePassSeason,
  CharacterProfile,
  ExchangeRecipeId,
  GachaBanner,
  GachaMilestone,
  GachaRollSummary,
  NewsSlide,
  PlotArc,
  PlotChapterNode,
  RedemptionBoxItem,
  Skin,
  SkinCombo,
  SmallItemKey,
  Wallet,
  WeaponProfile,
  WorkspaceSubmission,
} from './types';
import {
  applyEffectPackToSkin,
  BP_REWARD_META,
  buyBattlePassLevels,
  claimAllBattlePassRewards,
  claimBattlePassSlot,
  completeBattlePassMission,
  createDefaultBattlePassSeason,
  createDefaultBattlePassUserState,
  openCharacterChest,
  openOdoramentaChest,
  openResourceChest,
  openWeaponChest,
  removeEffectFromSkin,
  RESOURCE_CHEST_CHOICES,
  ResourceChestChoiceId,
  unlockBattlePassSeason,
} from './utils/battlePass';
import {
  claimGachaMilestone,
  convertCurrency,
  executeCrystalGachaRoll,
  executeGachaRoll,
  GachaState,
  getCurrencyBalance,
  isFreeSkin,
  openCrystalCharacterChest,
  purchaseDirectSkin,
  purchaseSkinCombo,
  redeemBoxItem,
  redeemCrystalGemWithShards,
  redeemCrystalSkinWithGem,
  redeemSkinWithCrystalShards,
  redeemSkinWithPoints,
  resolveCrystalFiveStarShopSkins,
  resolveCrystalFourStarPoolSkins,
  useSmallInventoryItem,
} from './utils/gachaEngine';
import {
  playExchangeClink,
  playGachaCast,
  playRedeemFanfare,
  setSoundMuted,
} from './utils/soundFx';
import {
  DEFAULT_PLOT_ARCS,
  DEFAULT_PLOT_NODES,
  isPlotAtlasMissingRealData,
  mergeCloudPlotAtlasState,
  mergePlotAtlasData,
  sortPlotArcs,
  sortPlotNodes,
} from './utils/plotAtlas';

import {
  APPLIED_SNAPSHOT_TS_KEY,
  BUNDLED_SNAPSHOT_UPDATED_AT,
  clearAllPersistedTargets,
  createDefaultData,
  ensureBuiltInSpecialCharacters,
  fetchServerState,
  fetchStaticSnapshot,
  getBundledStaticSnapshot,
  loadIndexedDbState,
  loadLocalStorageSync,
  PersistedData,
  persistAllTargets,
  removeBannerAndReassign,
  resolveHydratedStartupState,
  saveIndexedDbState,
  saveLocalStorageMirror,
  saveServerState,
  syncSkinWithBanners,
  upsertCharacterProfile,
} from './utils/persistence';

type ActiveTab =
  | 'recommended'
  | 'shop'
  | 'skins'
  | 'characters'
  | 'weapons'
  | 'atlas'
  | 'gacha'
  | 'crystal'
  | 'battlepass'
  | 'admin';

const SIDEBAR_ITEMS: {
  id: ActiveTab;
  label: string;
  sublabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'recommended',
    label: 'Tin Tức & Đề Xuất',
    sublabel: 'Sự kiện mới nhất',
    icon: Compass,
  },
  {
    id: 'shop',
    label: 'Cửa Hàng Skin',
    sublabel: 'Mua bằng Đá',
    icon: ShoppingBag,
  },
  {
    id: 'skins',
    label: 'Kho Trang Phục',
    sublabel: 'Theo Char / Chủ đề',
    icon: Layers,
  },
  {
    id: 'characters',
    label: 'Nhân Vật',
    sublabel: 'Hệ, Đội hình & Ảnh E6',
    icon: Users,
  },
  {
    id: 'weapons',
    label: 'Kho Odoramenta',
    sublabel: 'Chỉ số & Nội tại',
    icon: Swords,
  },
  {
    id: 'atlas',
    label: 'Biên Niên',
    sublabel: 'Tóm tắt cốt truyện',
    icon: MapIcon,
  },
  {
    id: 'gacha',
    label: 'Vòng Quay Gacha',
    sublabel: 'Banner & Đổi Huy Hiệu',
    icon: Sparkles,
  },
  {
    id: 'crystal',
    label: 'Banner Crystal',
    sublabel: 'Bậc Crystal · Vĩnh Viễn',
    icon: Gem,
  },
  {
    id: 'battlepass',
    label: 'Hộp Tiếp Tế',
    sublabel: 'Battle Pass · 80 cấp',
    icon: Crown,
  },
  {
    id: 'admin',
    label: 'Quản Trị Studio',
    sublabel: 'Kéo thả ảnh & Dữ liệu',
    icon: Settings,
  },
];

const SEED_BASELINE: LocalSeedBaseline = {
  skins: INITIAL_SKINS,
  characters: INITIAL_CHARACTERS,
  weapons: INITIAL_WEAPONS,
  combos: INITIAL_COMBOS,
  banners: INITIAL_BANNERS,
  newsSlides: INITIAL_NEWS_SLIDES,
};

function getLastCloudSyncedAt(workspaceId: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(`aurelle_cloud_sync_ts_${workspaceId}`);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function setLastCloudSyncedAt(workspaceId: string, ts: number): void {
  if (typeof window === 'undefined' || !Number.isFinite(ts) || ts <= 0) return;
  try {
    window.localStorage.setItem(`aurelle_cloud_sync_ts_${workspaceId}`, String(ts));
  } catch {
    // Ignore storage quota issues
  }
}

export default function App() {
  const [data, setData] = useState<PersistedData>(
    () => loadLocalStorageSync() || getBundledStaticSnapshot()
  );
  const dataRef = useRef<PersistedData>(data);
  dataRef.current = data;
  const hasMutatedRef = useRef(false);
  const [localHydrated, setLocalHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('recommended');
  const [activeBannerId, setActiveBannerId] = useState<string>(
    INITIAL_BANNERS[0].id
  );
  const [selectedRosterChar, setSelectedRosterChar] = useState<string | null>(
    INITIAL_CHARACTERS[0]?.name || null
  );
  const [selectedWeaponId, setSelectedWeaponId] = useState<string | null>(null);
  const [adminEditCharName, setAdminEditCharName] = useState<string | null>(null);
  const [adminEditWeaponId, setAdminEditWeaponId] = useState<string | null>(null);
  const [adminExternalTab, setAdminExternalTab] = useState<
    'characters' | 'skins' | 'weapons' | 'banners' | 'combos' | 'battlepass' | null
  >(null);
  const [skinCatalogCharFilter, setSkinCatalogCharFilter] = useState<string | null>(null);
  const [selectedSkin, setSelectedSkin] = useState<Skin | null>(null);
  const [rollSummary, setRollSummary] = useState<GachaRollSummary | null>(null);
  const [quickConvert, setQuickConvert] = useState<{
    open: boolean;
    banner: BannerKind | null;
    missing: number;
    pendingCount: 1 | 10 | null;
    pendingFeatured: Skin[];
  }>({ open: false, banner: null, missing: 0, pendingCount: null, pendingFeatured: [] });
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Firebase Auth & Collaborative Cloud Sync state
  const [workspaceId] = useState<string>(() =>
    typeof window !== 'undefined'
      ? resolveWorkspaceIdFromSearch(window.location.search)
      : DEFAULT_WORKSPACE_ID
  );
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('signed_out');
  const [workspaceMeta, setWorkspaceMeta] = useState<CloudWorkspaceMeta | null>(null);
  const [invites, setInvites] = useState<CloudInviteEntry[]>([]);
  const [cloudShareOpen, setCloudShareOpen] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudPushProgress, setCloudPushProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [submissions, setSubmissions] = useState<WorkspaceSubmission[]>([]);
  const [localPendingDiffs, setLocalPendingDiffs] =
    useState<UnsubmittedLocalDiffs | null>(null);
  const [cloudErrorMessage, setCloudErrorMessage] = useState<string | null>(null);
  const [cloudSnapshotBaseline, setCloudSnapshotBaseline] =
    useState<LocalSeedBaseline | null>(null);
  const [cloudPlotCounts, setCloudPlotCounts] = useState<{
    arcs: number;
    nodes: number;
  } | null>(null);
  const [cloudProbeTick, setCloudProbeTick] = useState(0);
  const isPushingCloudRef = useRef(false);
  const dismissedLocalDiffsRef = useRef(false);
  const allCloudCollectionsReceivedRef = useRef(false);
  const cloudFullBaselineRef = useRef<Partial<CloudSnapshotPayload> | null>(null);
  const cloudSnapshotBaselineRef = useRef<LocalSeedBaseline | null>(cloudSnapshotBaseline);
  useEffect(() => {
    cloudSnapshotBaselineRef.current = cloudSnapshotBaseline;
  }, [cloudSnapshotBaseline]);
  const submissionsRef = useRef<WorkspaceSubmission[]>(submissions);
  useEffect(() => {
    submissionsRef.current = submissions;
  }, [submissions]);
  const seenCloudStateRef = useRef<SessionSeenCloudState>(
    createSessionSeenCloudState()
  );

  const isOwnerOrAdmin = Boolean(
    user &&
      (isBootstrappedAdmin(user) ||
        (workspaceMeta && workspaceMeta.ownerUid === user.uid))
  );
  const requireApproval = workspaceMeta ? workspaceMeta.requireApproval : true;
  const isDirectCloudEditor = Boolean(
    user && cloudStatus === 'ready' && (isOwnerOrAdmin || !requireApproval)
  );
  const isApprovalContributor = Boolean(
    user && cloudStatus === 'ready' && !isOwnerOrAdmin && requireApproval
  );
  const pendingSubmissionsCount = submissions.filter(
    (s) => s.status === 'pending'
  ).length;

  const upsertOptimisticSubmission = useCallback((nextSub: WorkspaceSubmission) => {
    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.id === nextSub.id);
      const next =
        idx >= 0 ? prev.map((s, i) => (i === idx ? nextSub : s)) : [nextSub, ...prev];
      submissionsRef.current = next;
      return next;
    });
  }, []);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
  };

  const commitData = (
    updater: (prev: PersistedData) => PersistedData,
    syncGachaToCloud = false
  ) => {
    hasMutatedRef.current = true;
    const next: PersistedData = {
      ...updater(dataRef.current),
      updatedAt: Date.now(),
    };
    dataRef.current = next;
    setData(next);
    void persistAllTargets(next).then((res) => {
      if (!res.saved) {
        showToast('err', 'Không thể lưu thay đổi vào bộ nhớ. Vui lòng thử lại.');
      }
    });
    if (syncGachaToCloud && user) {
      void saveUserGachaStateCloud(user.uid, next.gachaState).catch(() => {
        // Non-fatal: local gacha state remains persisted
      });
      if (next.battlePassState) {
        void saveUserBattlePassStateCloud(user.uid, next.battlePassState).catch(() => {
          // Non-fatal: local battle pass state remains persisted
        });
      }
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [serverData, idbData] = await Promise.all([
          fetchServerState(),
          loadIndexedDbState(),
        ]);
        if (cancelled || hasMutatedRef.current) return;

        const staticSnapshot = serverData ? null : await fetchStaticSnapshot();
        if (cancelled || hasMutatedRef.current) return;

        const lsData = loadLocalStorageSync();
        const appliedSnapshotTs =
          typeof window !== 'undefined'
            ? Number(window.localStorage.getItem(APPLIED_SNAPSHOT_TS_KEY) || '0') || 0
            : 0;
        const resolved = resolveHydratedStartupState({
          serverData,
          idbData,
          lsData,
          staticSnapshot,
          appliedSnapshotTs,
          lastCloudSyncedAt: getLastCloudSyncedAt(workspaceId),
        });

        if (!resolved.data) return;
        dataRef.current = resolved.data;
        setData(resolved.data);

        if (resolved.appliedSnapshotTsToRecord !== null && typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(
              APPLIED_SNAPSHOT_TS_KEY,
              String(resolved.appliedSnapshotTsToRecord)
            );
          } catch {
            // ignore storage errors
          }
        }
        if (resolved.shouldSaveLs) {
          saveLocalStorageMirror(resolved.data);
        }
        if (resolved.shouldSaveServer) {
          void saveServerState(resolved.data);
        }
        if (resolved.shouldSaveIdb) {
          void saveIndexedDbState(resolved.data);
        }
      } finally {
        if (!cancelled) {
          setLocalHydrated(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    return subscribeAuthState(({ authReady: ready, user: nextUser }) => {
      setAuthReady(ready);
      setUser(nextUser);
      if (!nextUser) {
        setCloudStatus('signed_out');
        setCloudErrorMessage(null);
        setCloudSnapshotBaseline(null);
        setWorkspaceMeta(null);
        setInvites([]);
        setSubmissions([]);
        setLocalPendingDiffs(null);
        setCloudPushProgress(null);
        seenCloudStateRef.current = createSessionSeenCloudState();
      }
    });
  }, []);

  // Probe workspace access & attach real-time Firestore listeners only after local storage hydrates
  useEffect(() => {
    if (!authReady || !user || !localHydrated) return;

    let cancelled = false;
    let unsubRealtime: (() => void) | null = null;
    let unsubSubs: (() => void) | null = null;
    let diffTimer: number | null = null;

    const cloudAccum: LocalSeedBaseline = {
      skins: [],
      characters: [],
      weapons: [],
      combos: [],
      banners: [],
      newsSlides: [],
    };
    const receivedCollections = new Set<string>();
    const ownerOrBootAdmin = isBootstrappedAdmin(user);
    dismissedLocalDiffsRef.current = false;
    allCloudCollectionsReceivedRef.current = false;
    cloudFullBaselineRef.current = null;
    seenCloudStateRef.current = createSessionSeenCloudState();
    setCloudErrorMessage(null);

    const migratedKey = `aurelle_cloud_migrated_${workspaceId}`;
    const hasCloudMigrated = () =>
      typeof window !== 'undefined' &&
      (window.localStorage.getItem(migratedKey) === '1' ||
        getLastCloudSyncedAt(workspaceId) > 0);

    const evaluateLocalDiffs = () => {
      if (cancelled || dismissedLocalDiffsRef.current || isPushingCloudRef.current) return;
      if (
        !receivedCollections.has('skins') ||
        !receivedCollections.has('characters') ||
        !receivedCollections.has('weapons') ||
        !receivedCollections.has('combos') ||
        !receivedCollections.has('banners') ||
        !receivedCollections.has('newsSlides')
      ) {
        return;
      }
      allCloudCollectionsReceivedRef.current = true;
      const liveSnapshot = dataRef.current;
      const liveBaseline: LocalSeedBaseline = {
        skins: liveSnapshot.skins,
        characters: liveSnapshot.characters,
        weapons: liveSnapshot.weapons,
        combos: liveSnapshot.combos,
        banners: liveSnapshot.banners,
        newsSlides: liveSnapshot.newsSlides,
      };
      const rawDiffs = findUnsubmittedLocalDiffs(
        liveBaseline,
        cloudAccum,
        SEED_BASELINE,
        hasCloudMigrated() ? liveSnapshot.dirtyLocalKeys || [] : undefined
      );
      const diffs = filterUnsubmittedDiffsAgainstPendingSubmissions(
        rawDiffs,
        submissionsRef.current
      );
      setLocalPendingDiffs(diffs.totalCount > 0 ? diffs : null);
    };

    setCloudStatus('checking');

    (async () => {
      try {
        const probe = await probeWorkspaceAccess(workspaceId, user);
        if (cancelled) return;

        if (probe.status === 'missing') {
          setCloudStatus('missing');
          setWorkspaceMeta(null);
          return;
        }
        if (probe.status === 'denied') {
          setCloudStatus('denied');
          setWorkspaceMeta(null);
          return;
        }

        setWorkspaceMeta(probe.meta);
        setCloudStatus('ready');
        setCloudErrorMessage(null);
        let latestCloudMetaUpdatedAtMs = probe.meta.updatedAtMs ?? 0;

        const canModerate = ownerOrBootAdmin || probe.meta.ownerUid === user.uid;

        if (canModerate) {
          void listWorkspaceInvites(workspaceId)
            .then((list) => {
              if (!cancelled) setInvites(list);
            })
            .catch(() => {});
        }

        unsubSubs = subscribeWorkspaceSubmissions(
          workspaceId,
          canModerate,
          user.uid,
          (list) => {
            if (!cancelled) setSubmissions(list);
          },
          (errMsg) => {
            if (!cancelled && errMsg) {
              setCloudErrorMessage(formatCloudSyncErrorVi(new Error(errMsg)));
            }
          }
        );

        void loadUserGachaStateCloud(user.uid)
          .then((cloudGacha) => {
            if (cancelled || !cloudGacha) return;
            const merged: PersistedData = {
              ...dataRef.current,
              gachaState: {
                ...dataRef.current.gachaState,
                ...cloudGacha,
              },
              updatedAt: Date.now(),
            };
            dataRef.current = merged;
            setData(merged);
            void persistAllTargets(merged);
          })
          .catch(() => {});

        void loadUserBattlePassStateCloud(user.uid)
          .then((cloudBp) => {
            if (cancelled || !cloudBp) return;
            const merged: PersistedData = {
              ...dataRef.current,
              battlePassState: cloudBp,
              updatedAt: Date.now(),
            };
            dataRef.current = merged;
            setData(merged);
            void persistAllTargets(merged);
          })
          .catch(() => {});

        void listCloudBattlePasses(workspaceId, dataRef.current.skins)
          .then((cloudSeasons) => {
            if (cancelled || cloudSeasons.length === 0) return;
            const merged: PersistedData = {
              ...dataRef.current,
              battlePassSeasons: cloudSeasons,
              activeBattlePassId:
                dataRef.current.activeBattlePassId &&
                cloudSeasons.some((s) => s.id === dataRef.current.activeBattlePassId)
                  ? dataRef.current.activeBattlePassId
                  : cloudSeasons.find((s) => s.isActive)?.id || cloudSeasons[0].id,
              updatedAt: Date.now(),
            };
            dataRef.current = merged;
            setData(merged);
            void persistAllTargets(merged);
          })
          .catch(() => {});

        unsubRealtime = subscribeWorkspaceRealtime(
          workspaceId,
          (partial, skippedHeavyFetch) => {
            if (cancelled || isPushingCloudRef.current) return;
            setCloudErrorMessage(null);
            if (partial.meta) {
              setWorkspaceMeta(partial.meta);
              if (typeof partial.meta.updatedAtMs === 'number') {
                latestCloudMetaUpdatedAtMs = partial.meta.updatedAtMs;
              }
            }

            const hasCollectionPayload =
              partial.skins !== undefined ||
              partial.characters !== undefined ||
              partial.weapons !== undefined ||
              partial.combos !== undefined ||
              partial.banners !== undefined ||
              partial.newsSlides !== undefined ||
              partial.plotArcs !== undefined ||
              partial.plotNodes !== undefined;

            if (!hasCollectionPayload && skippedHeavyFetch) {
              const lastSynced = getLastCloudSyncedAt(workspaceId);
              const dirtyCount = dataRef.current.dirtyLocalKeys?.length ?? 0;
              if (
                !cloudSnapshotBaselineRef.current &&
                dirtyCount === 0 &&
                partial.meta?.updatedAtMs &&
                lastSynced > 0 &&
                partial.meta.updatedAtMs <= lastSynced
              ) {
                const snapBaseline: LocalSeedBaseline = {
                  skins: dataRef.current.skins,
                  characters: dataRef.current.characters,
                  weapons: dataRef.current.weapons,
                  combos: dataRef.current.combos,
                  banners: dataRef.current.banners,
                  newsSlides: dataRef.current.newsSlides,
                };
                setCloudSnapshotBaseline(snapBaseline);
                const localPlotArcs = dataRef.current.plotArcs || DEFAULT_PLOT_ARCS;
                const localPlotNodes = dataRef.current.plotNodes || DEFAULT_PLOT_NODES;
                if (!isPlotAtlasMissingRealData(localPlotArcs, localPlotNodes)) {
                  setCloudPlotCounts({
                    arcs: localPlotArcs.length,
                    nodes: localPlotNodes.length,
                  });
                }
              }
              return;
            }

            if (partial.skins !== undefined) {
              cloudAccum.skins = partial.skins;
              receivedCollections.add('skins');
            }
            if (partial.characters !== undefined) {
              cloudAccum.characters = partial.characters;
              receivedCollections.add('characters');
            }
            if (partial.weapons !== undefined) {
              cloudAccum.weapons = partial.weapons;
              receivedCollections.add('weapons');
            }
            if (partial.combos !== undefined) {
              cloudAccum.combos = partial.combos;
              receivedCollections.add('combos');
            }
            if (partial.banners !== undefined) {
              cloudAccum.banners = partial.banners;
              receivedCollections.add('banners');
            }
            if (partial.newsSlides !== undefined) {
              cloudAccum.newsSlides = partial.newsSlides;
              receivedCollections.add('newsSlides');
            }
            if (receivedCollections.size > 0) {
              setCloudSnapshotBaseline({ ...cloudAccum });
            }
            cloudFullBaselineRef.current = {
              ...(cloudFullBaselineRef.current || {}),
              ...(partial.skins !== undefined ? { skins: partial.skins } : {}),
              ...(partial.characters !== undefined ? { characters: partial.characters } : {}),
              ...(partial.weapons !== undefined ? { weapons: partial.weapons } : {}),
              ...(partial.combos !== undefined ? { combos: partial.combos } : {}),
              ...(partial.banners !== undefined ? { banners: partial.banners } : {}),
              ...(partial.newsSlides !== undefined ? { newsSlides: partial.newsSlides } : {}),
              ...(partial.plotArcs !== undefined ? { plotArcs: partial.plotArcs } : {}),
              ...(partial.plotNodes !== undefined ? { plotNodes: partial.plotNodes } : {}),
            };
            if (partial.plotArcs !== undefined || partial.plotNodes !== undefined) {
              setCloudPlotCounts((prevCounts) => ({
                arcs: partial.plotArcs !== undefined ? partial.plotArcs.length : prevCounts?.arcs ?? 0,
                nodes:
                  partial.plotNodes !== undefined ? partial.plotNodes.length : prevCounts?.nodes ?? 0,
              }));
            }

            const useAuthoritative =
              hasCloudMigrated() &&
              latestCloudMetaUpdatedAtMs > BUNDLED_SNAPSHOT_UPDATED_AT;
            if (
              receivedCollections.has('skins') &&
              receivedCollections.has('characters') &&
              receivedCollections.has('weapons') &&
              receivedCollections.has('combos') &&
              receivedCollections.has('banners') &&
              receivedCollections.has('newsSlides') &&
              typeof window !== 'undefined' &&
              latestCloudMetaUpdatedAtMs > BUNDLED_SNAPSHOT_UPDATED_AT
            ) {
              window.localStorage.setItem(migratedKey, '1');
            }

            const prev = dataRef.current;
            const { merged, resolvedDirtyKeys } = mergeWorkspaceStateFromCloud(
              {
                skins: prev.skins,
                characters: prev.characters,
                weapons: prev.weapons,
                combos: prev.combos,
                banners: prev.banners,
                newsSlides: prev.newsSlides,
              },
              partial,
              SEED_BASELINE,
              seenCloudStateRef.current,
              prev.dirtyLocalKeys,
              { authoritativeCloud: useAuthoritative }
            );

            const mergedAtlas = mergeCloudPlotAtlasState(
              prev.plotArcs || DEFAULT_PLOT_ARCS,
              prev.plotNodes || DEFAULT_PLOT_NODES,
              partial.plotArcs,
              partial.plotNodes
            );
            const nextPersisted: PersistedData = {
              ...prev,
              skins: merged.skins,
              characters: ensureBuiltInSpecialCharacters(merged.characters),
              weapons: merged.weapons,
              combos: merged.combos,
              banners: merged.banners,
              newsSlides: merged.newsSlides,
              plotArcs: mergedAtlas.arcs,
              plotNodes: mergedAtlas.nodes,
              dirtyLocalKeys: resolvedDirtyKeys,
              updatedAt: Date.now(),
            };
            dataRef.current = nextPersisted;
            setData(nextPersisted);
            void persistAllTargets(nextPersisted);

            if (diffTimer !== null) window.clearTimeout(diffTimer);
            diffTimer = window.setTimeout(evaluateLocalDiffs, 450);
          },
          async (errInfo) => {
            if (cancelled) return;
            setCloudErrorMessage(errInfo.message);
            if (errInfo.isPermissionDenied) {
              try {
                const recheck = await probeWorkspaceAccess(workspaceId, user);
                if (cancelled) return;
                if (recheck.status === 'denied') {
                  setCloudStatus('denied');
                  return;
                }
                if (recheck.status === 'missing') {
                  setCloudStatus('missing');
                  return;
                }
              } catch {
                // fall through to transient error state
              }
            }
            setCloudStatus('error');
            showToast('err', errInfo.message);
          },
          {
            getLastSyncedUpdatedAtMs: () => getLastCloudSyncedAt(workspaceId),
            getLocalCounts: () => ({
              skinCount: dataRef.current.skins.length,
              charCount: dataRef.current.characters.length,
            }),
            onSyncedUpdatedAt: (ts) => setLastCloudSyncedAt(workspaceId, ts),
            isLocalPlotAtlasMissing: () =>
              isPlotAtlasMissingRealData(
                dataRef.current.plotArcs || DEFAULT_PLOT_ARCS,
                dataRef.current.plotNodes || DEFAULT_PLOT_NODES
              ),
            onPlotAtlasError: (msg) => {
              if (cancelled) return;
              setCloudErrorMessage(msg);
              showToast('err', `Chưa tải được Biên Niên từ Đám Mây: ${msg}`);
            },
          }
        );
      } catch (err) {
        if (!cancelled) {
          setCloudErrorMessage(formatCloudSyncErrorVi(err));
          setCloudStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (diffTimer !== null) window.clearTimeout(diffTimer);
      if (unsubRealtime) unsubRealtime();
      if (unsubSubs) unsubSubs();
    };
  }, [authReady, user, workspaceId, cloudProbeTick, localHydrated]);

  useEffect(() => {
    if (
      cloudStatus !== 'ready' ||
      !cloudSnapshotBaseline ||
      !allCloudCollectionsReceivedRef.current ||
      dismissedLocalDiffsRef.current ||
      isPushingCloudRef.current
    ) {
      return;
    }
    const migratedKey = `aurelle_cloud_migrated_${workspaceId}`;
    const migrated =
      typeof window !== 'undefined' &&
      (window.localStorage.getItem(migratedKey) === '1' ||
        getLastCloudSyncedAt(workspaceId) > 0);
    const liveBaseline: LocalSeedBaseline = {
      skins: data.skins,
      characters: data.characters,
      weapons: data.weapons,
      combos: data.combos,
      banners: data.banners,
      newsSlides: data.newsSlides,
    };
    const rawDiffs = findUnsubmittedLocalDiffs(
      liveBaseline,
      cloudSnapshotBaseline,
      SEED_BASELINE,
      migrated ? data.dirtyLocalKeys || [] : undefined
    );
    const filtered = filterUnsubmittedDiffsAgainstPendingSubmissions(rawDiffs, submissions);
    setLocalPendingDiffs(filtered.totalCount > 0 ? filtered : null);
  }, [
    cloudStatus,
    cloudSnapshotBaseline,
    submissions,
    workspaceId,
    data.skins,
    data.characters,
    data.weapons,
    data.combos,
    data.banners,
    data.newsSlides,
    data.dirtyLocalKeys,
  ]);

  const runCloudWrite = useCallback(
    async (task: () => Promise<void>): Promise<boolean> => {
      if (!user || cloudStatus !== 'ready') return false;
      try {
        await task();
        setCloudErrorMessage(null);
        return true;
      } catch (err) {
        const msg = formatCloudSyncErrorVi(err, { isOwnerOrAdmin });
        setCloudErrorMessage(msg);
        showToast('err', msg);
        if (isPermissionDeniedError(err)) {
          void probeWorkspaceAccess(workspaceId, user)
            .then((probe) => {
              if (probe.status === 'denied') setCloudStatus('denied');
            })
            .catch(() => {});
        }
        return false;
      }
    },
    [user, cloudStatus, workspaceId, isOwnerOrAdmin]
  );

  const handleGoogleSignIn = async () => {
    setCloudBusy(true);
    try {
      await signInWithGoogle();
      showToast('ok', 'Đăng nhập Google thành công!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (msg.includes('unauthorized-domain')) {
        showToast(
          'err',
          `Tên miền "${host}" chưa được cấp phép trong Firebase Auth (Authorized domains).`
        );
      } else if (msg.includes('popup-closed')) {
        showToast('err', 'Bạn đã đóng cửa sổ đăng nhập Google.');
      } else if (msg.includes('popup-blocked')) {
        showToast(
          'err',
          'Trình duyệt đang chặn cửa sổ đăng nhập Google. Hãy bật cho phép pop-up.'
        );
      } else {
        showToast('err', 'Không thể đăng nhập Google. Vui lòng thử lại.');
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setCloudBusy(true);
    try {
      await signOutGoogle();
      showToast('ok', 'Đã đăng xuất tài khoản Google.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePushLocalToCloud = async () => {
    if (!user) return;
    setCloudBusy(true);
    setCloudPushProgress({ done: 0, total: 1 });
    isPushingCloudRef.current = true;
    let lastCommitted = 0;
    let lastTotal = 0;
    try {
      const pushedSnapshot = dataRef.current;
      const meta = await pushLocalWorkspaceToCloud(workspaceId, user, pushedSnapshot, {
        openEditForSignedIn: workspaceMeta?.openEditForSignedIn ?? true,
        requireApproval: workspaceMeta?.requireApproval ?? true,
        existingBaseline: cloudFullBaselineRef.current,
        onProgress: (done, total) => {
          lastCommitted = done;
          lastTotal = total;
          setCloudPushProgress({ done, total });
        },
      });
      await saveUserGachaStateCloud(user.uid, pushedSnapshot.gachaState);
      commitData((prev) => ({
        ...prev,
        dirtyLocalKeys: [],
      }));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`aurelle_cloud_migrated_${workspaceId}`, '1');
      }
      if (meta.updatedAtMs && meta.updatedAtMs > 0) {
        setLastCloudSyncedAt(workspaceId, meta.updatedAtMs);
      }
      const syncedPlotArcs = pushedSnapshot.plotArcs || DEFAULT_PLOT_ARCS;
      const syncedPlotNodes = pushedSnapshot.plotNodes || DEFAULT_PLOT_NODES;
      setCloudSnapshotBaseline({
        skins: pushedSnapshot.skins,
        characters: pushedSnapshot.characters,
        weapons: pushedSnapshot.weapons,
        combos: pushedSnapshot.combos,
        banners: pushedSnapshot.banners,
        newsSlides: pushedSnapshot.newsSlides,
      });
      cloudFullBaselineRef.current = {
        skins: pushedSnapshot.skins,
        characters: pushedSnapshot.characters,
        weapons: pushedSnapshot.weapons,
        combos: pushedSnapshot.combos,
        banners: pushedSnapshot.banners,
        newsSlides: pushedSnapshot.newsSlides,
        plotArcs: syncedPlotArcs,
        plotNodes: syncedPlotNodes,
      };
      setCloudPlotCounts({
        arcs: syncedPlotArcs.length,
        nodes: syncedPlotNodes.length,
      });
      setLocalPendingDiffs(null);
      setWorkspaceMeta(meta);
      setCloudErrorMessage(null);
      setCloudStatus('ready');
      const stats = meta.syncStats;
      if (stats && stats.written === 0 && stats.deleted === 0) {
        showToast('ok', 'Tất cả dữ liệu đã khớp sẵn với Đám Mây (không tốn lượt ghi)!');
      } else if (stats && stats.skipped > 0) {
        const changed = stats.written + stats.deleted;
        showToast(
          'ok',
          `Đã đồng bộ ${changed} mục mới/thay đổi lên Đám Mây (bỏ qua ${stats.skipped} mục giống hệt)!`
        );
      } else {
        showToast('ok', 'Đã đồng bộ toàn bộ Studio lên đám mây!');
      }
    } catch (err) {
      const baseMsg =
        isPermissionDeniedError(err) && !isOwnerOrAdmin
          ? 'Chỉ QTV chủ Studio mới có quyền đẩy ghi đè toàn bộ kho lên Đám Mây.'
          : formatCloudSyncErrorVi(err, { isOwnerOrAdmin });
      const partialNote =
        lastCommitted > 0 && lastTotal > 0
          ? ` (Đã đẩy được ${lastCommitted}/${lastTotal} mục lên Đám Mây.)`
          : '';
      const friendly = `${baseMsg}${partialNote}`;
      setCloudErrorMessage(friendly);
      showToast('err', friendly);
    } finally {
      isPushingCloudRef.current = false;
      setCloudPushProgress(null);
      setCloudBusy(false);
    }
  };

  const refreshCloudWorkspaceSnapshot = async () => {
    if (!user) return;
    const probe = await probeWorkspaceAccess(workspaceId, user);
    if (probe.status !== 'ready') {
      setCloudStatus(probe.status);
      return;
    }
    setWorkspaceMeta(probe.meta);
    const collections = await fetchWorkspaceCollectionsOnce(
      workspaceId,
      probe.meta.skinOrder || []
    );
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`aurelle_cloud_migrated_${workspaceId}`, '1');
    }
    const prev = dataRef.current;
    const { merged, resolvedDirtyKeys } = mergeWorkspaceStateFromCloud(
      {
        skins: prev.skins,
        characters: prev.characters,
        weapons: prev.weapons,
        combos: prev.combos,
        banners: prev.banners,
        newsSlides: prev.newsSlides,
      },
      collections,
      SEED_BASELINE,
      seenCloudStateRef.current,
      prev.dirtyLocalKeys,
      { authoritativeCloud: true }
    );
    const mergedAtlas = mergeCloudPlotAtlasState(
      prev.plotArcs || DEFAULT_PLOT_ARCS,
      prev.plotNodes || DEFAULT_PLOT_NODES,
      collections.plotArcs,
      collections.plotNodes
    );
    const nextPersisted: PersistedData = {
      ...prev,
      skins: merged.skins,
      characters: ensureBuiltInSpecialCharacters(merged.characters),
      weapons: merged.weapons,
      combos: merged.combos,
      banners: merged.banners,
      newsSlides: merged.newsSlides,
      plotArcs: mergedAtlas.arcs,
      plotNodes: mergedAtlas.nodes,
      dirtyLocalKeys: resolvedDirtyKeys,
      updatedAt: Date.now(),
    };
    dataRef.current = nextPersisted;
    setData(nextPersisted);
    void persistAllTargets(nextPersisted);

    const nextBaseline: LocalSeedBaseline = {
      skins: collections.skins ?? prev.skins,
      characters: collections.characters ?? prev.characters,
      weapons: collections.weapons ?? prev.weapons,
      combos: collections.combos ?? prev.combos,
      banners: collections.banners ?? prev.banners,
      newsSlides: collections.newsSlides ?? prev.newsSlides,
    };
    setCloudSnapshotBaseline(nextBaseline);
    cloudFullBaselineRef.current = {
      skins: collections.skins,
      characters: collections.characters,
      weapons: collections.weapons,
      combos: collections.combos,
      banners: collections.banners,
      newsSlides: collections.newsSlides,
      ...(collections.plotArcs !== undefined ? { plotArcs: collections.plotArcs } : {}),
      ...(collections.plotNodes !== undefined ? { plotNodes: collections.plotNodes } : {}),
    };
    if (collections.plotArcs !== undefined || collections.plotNodes !== undefined) {
      setCloudPlotCounts((prevCounts) => ({
        arcs:
          collections.plotArcs !== undefined ? collections.plotArcs.length : prevCounts?.arcs ?? 0,
        nodes:
          collections.plotNodes !== undefined
            ? collections.plotNodes.length
            : prevCounts?.nodes ?? 0,
      }));
    }

    if (!dismissedLocalDiffsRef.current) {
      allCloudCollectionsReceivedRef.current = true;
      const rawDiffs = findUnsubmittedLocalDiffs(
        {
          skins: nextPersisted.skins,
          characters: nextPersisted.characters,
          weapons: nextPersisted.weapons,
          combos: nextPersisted.combos,
          banners: nextPersisted.banners,
          newsSlides: nextPersisted.newsSlides,
        },
        nextBaseline,
        SEED_BASELINE,
        nextPersisted.dirtyLocalKeys || []
      );
      const diffs = filterUnsubmittedDiffsAgainstPendingSubmissions(
        rawDiffs,
        submissionsRef.current
      );
      setLocalPendingDiffs(diffs.totalCount > 0 ? diffs : null);
    }

    if (collections.plotAtlasError) {
      setCloudErrorMessage(collections.plotAtlasError);
      showToast('err', `Chưa tải được Biên Niên từ Đám Mây: ${collections.plotAtlasError}`);
    } else if (
      probe.meta.updatedAtMs &&
      probe.meta.updatedAtMs > 0 &&
      collections.plotArcs !== undefined &&
      collections.plotNodes !== undefined
    ) {
      setLastCloudSyncedAt(workspaceId, probe.meta.updatedAtMs);
      setCloudErrorMessage(null);
    }
    setCloudStatus('ready');
  };

  const handleForceRefreshFromCloud = async () => {
    if (!user || cloudBusy) return;
    setCloudBusy(true);
    try {
      const freshSubs = await fetchWorkspaceSubmissionsOnce(
        workspaceId,
        isOwnerOrAdmin,
        user.uid
      ).catch(() => null);
      if (freshSubs) {
        const mergedSubs = mergeSubmissionsLists(freshSubs, submissionsRef.current);
        submissionsRef.current = mergedSubs;
        setSubmissions(mergedSubs);
      }
      await refreshCloudWorkspaceSnapshot();
      const pendingSummaries = summarizePendingSubmissionsByAuthor(submissionsRef.current);
      const pendingNow = pendingSummaries.reduce((acc, item) => acc + item.total, 0);
      if (isOwnerOrAdmin && pendingNow > 0) {
        const authorsLabel = pendingSummaries
          .slice(0, 3)
          .map((a) => `${a.authorName} (${a.total})`)
          .join(', ');
        showToast(
          'ok',
          `Đã tải mới từ Đám Mây! Có ${pendingNow} đề xuất chờ duyệt: ${authorsLabel}.`
        );
      } else if (freshSubs === null) {
        showToast('ok', 'Đã tải dữ liệu chính từ Đám Mây (chưa làm mới được hàng chờ).');
      } else {
        showToast('ok', 'Đã tải & đồng bộ mới nhất từ Đám Mây!');
      }
    } catch (err) {
      const friendly = formatCloudSyncErrorVi(err);
      setCloudErrorMessage(friendly);
      setCloudStatus('error');
      showToast('err', friendly);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleExportTransferFile = () => {
    const plotArcs = dataRef.current.plotArcs || DEFAULT_PLOT_ARCS;
    const plotNodes = dataRef.current.plotNodes || DEFAULT_PLOT_NODES;
    const bundle = buildWorkspaceTransferBundle({
      skins: dataRef.current.skins,
      characters: dataRef.current.characters,
      weapons: dataRef.current.weapons,
      combos: dataRef.current.combos,
      banners: dataRef.current.banners,
      newsSlides: dataRef.current.newsSlides,
      plotArcs,
      plotNodes,
    });
    const blob = new Blob([JSON.stringify(bundle)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aurelle-studio-sync-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(
      'ok',
      `Đã xuất tệp đồng bộ (${bundle.skins.length} skin · ${bundle.characters.length} nhân vật · ${bundle.weapons?.length || 0} Odoramenta · ${plotNodes.length} chương truyện)!`
    );
  };

  const handleImportTransferFile = async (rawJson: string) => {
    const parsed = parseWorkspaceTransferBundle(rawJson);
    if (!parsed.ok) {
      showToast('err', parsed.error);
      throw new Error(parsed.error);
    }
    const prev = dataRef.current;
    const res = mergeImportedTransferBundle(
      {
        skins: prev.skins,
        characters: prev.characters,
        weapons: prev.weapons,
        combos: prev.combos,
        banners: prev.banners,
        newsSlides: prev.newsSlides,
      },
      parsed.bundle,
      SEED_BASELINE,
      prev.dirtyLocalKeys
    );
    const atlasRes = mergePlotAtlasData(
      prev.plotArcs || DEFAULT_PLOT_ARCS,
      prev.plotNodes || DEFAULT_PLOT_NODES,
      parsed.bundle.plotArcs || [],
      parsed.bundle.plotNodes || []
    );
    const totalMerged = res.addedOrUpdatedCount + atlasRes.changedCount;
    dismissedLocalDiffsRef.current = false;
    const nextPersisted: PersistedData = {
      ...prev,
      skins: res.merged.skins,
      characters: res.merged.characters,
      weapons: res.merged.weapons,
      combos: res.merged.combos,
      banners: res.merged.banners,
      newsSlides: res.merged.newsSlides,
      plotArcs: atlasRes.arcs,
      plotNodes: atlasRes.nodes,
      dirtyLocalKeys: res.dirtyKeys,
      updatedAt: Date.now(),
    };
    hasMutatedRef.current = true;
    dataRef.current = nextPersisted;
    setData(nextPersisted);
    const saveRes = await persistAllTargets(nextPersisted);
    if (!saveRes.saved) {
      const errMsg =
        'Đã đọc tệp JSON nhưng không lưu được vào bộ nhớ (dữ liệu quá lớn hoặc đầy bộ nhớ trình duyệt). Hãy thử tải lại trang rồi nhập lại.';
      showToast('err', errMsg);
      throw new Error(errMsg);
    }
    const saveWhere = saveRes.serverOk
      ? 'đã lưu bền vững'
      : 'đã lưu trên trình duyệt (chưa ghi được lên máy chủ)';
    showToast(
      'ok',
      totalMerged > 0
        ? `Đã gộp ${totalMerged} mục mới/cập nhật & ${saveWhere} (${nextPersisted.skins.length} skin · ${nextPersisted.characters.length} char · ${atlasRes.nodes.length} chương truyện)!`
        : `Tệp đồng bộ đã khớp (${saveWhere}).`
    );
  };

  const handleToggleRequireApproval = async (nextRequireApproval: boolean) => {
    if (!user || cloudStatus !== 'ready') return;
    setCloudBusy(true);
    try {
      await updateWorkspaceRequireApproval(workspaceId, nextRequireApproval);
      setWorkspaceMeta((prev) =>
        prev ? { ...prev, requireApproval: nextRequireApproval } : prev
      );
      showToast(
        'ok',
        nextRequireApproval
          ? 'Đã bật chế độ: Bạn bè thêm/sửa sẽ vào hàng chờ để QTV duyệt hiển thị.'
          : 'Đã bật chế độ: Bạn bè được phép đồng bộ trực tiếp không cần chờ duyệt.'
      );
    } catch {
      showToast('err', 'Không thể cập nhật chế độ duyệt nội dung.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleApproveSubmission = async (sub: WorkspaceSubmission) => {
    if (!user || cloudStatus !== 'ready' || !isOwnerOrAdmin) return;
    setCloudBusy(true);
    try {
      await approveWorkspaceSubmission(
        workspaceId,
        user,
        sub,
        dataRef.current.skins,
        dataRef.current.banners
      );
      upsertOptimisticSubmission({
        ...sub,
        status: 'approved',
        reviewedByUid: user.uid,
        reviewNote: 'Đã duyệt & hiển thị công khai',
        updatedAtMs: Date.now(),
      });
      await refreshCloudWorkspaceSnapshot().catch(() => {});
      showToast('ok', `Đã duyệt & hiển thị "${sub.title}" cho mọi người!`);
    } catch (err) {
      showToast('err', `Không thể duyệt "${sub.title}": ${formatCloudSyncErrorVi(err)}`);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleApproveAllSubmissions = async () => {
    if (!user || cloudStatus !== 'ready' || !isOwnerOrAdmin) return;
    const pending = submissions.filter((s) => s.status === 'pending');
    if (pending.length === 0) return;
    setCloudBusy(true);
    setCloudPushProgress({ done: 0, total: pending.length });
    let runningSkins = [...dataRef.current.skins];
    let runningBanners = [...dataRef.current.banners];
    let skinOrderDirty = false;
    let approvedCount = 0;
    let failedCount = 0;
    let firstFailureLabel = '';
    try {
      for (let idx = 0; idx < pending.length; idx += 1) {
        const sub = pending[idx];
        try {
          const res = await approveWorkspaceSubmission(
            workspaceId,
            user,
            sub,
            runningSkins,
            runningBanners,
            { skipTouch: true }
          );
          if (res.appliedSkin) {
            const exists = runningSkins.some((s) => s.id === res.appliedSkin!.id);
            if (!exists) skinOrderDirty = true;
            runningSkins = exists
              ? runningSkins.map((s) => (s.id === res.appliedSkin!.id ? res.appliedSkin! : s))
              : [res.appliedSkin, ...runningSkins];
            runningBanners = syncSkinWithBanners(runningBanners, res.appliedSkin);
          } else if (res.appliedBanner) {
            const exists = runningBanners.some((b) => b.id === res.appliedBanner!.id);
            runningBanners = exists
              ? runningBanners.map((b) =>
                  b.id === res.appliedBanner!.id ? res.appliedBanner! : b
                )
              : [...runningBanners, res.appliedBanner];
          }
          upsertOptimisticSubmission({
            ...sub,
            status: 'approved',
            reviewedByUid: user.uid,
            reviewNote: 'Đã duyệt & hiển thị công khai',
            updatedAtMs: Date.now(),
          });
          approvedCount += 1;
        } catch (err) {
          failedCount += 1;
          if (!firstFailureLabel) {
            firstFailureLabel = `${sub.title}: ${formatCloudSyncErrorVi(err)}`;
          }
        } finally {
          setCloudPushProgress({ done: idx + 1, total: pending.length });
        }
      }
      if (skinOrderDirty) {
        await updateCloudSkinOrder(
          workspaceId,
          runningSkins.map((s) => s.id)
        ).catch(() => {});
      }
      if (approvedCount > 0) {
        await touchWorkspaceUpdatedAt(workspaceId);
        await refreshCloudWorkspaceSnapshot().catch(() => {});
      }
      if (failedCount === 0) {
        showToast('ok', `Đã duyệt & hiển thị ${approvedCount} đề xuất lên Studio chung!`);
      } else if (approvedCount > 0) {
        showToast(
          'err',
          `Đã duyệt ${approvedCount}/${pending.length} mục (${failedCount} lỗi). Lỗi đầu tiên — ${firstFailureLabel}`
        );
      } else {
        showToast('err', `Chưa duyệt được đề xuất nào. ${firstFailureLabel}`);
      }
    } finally {
      setCloudPushProgress(null);
      setCloudBusy(false);
    }
  };

  const handleRejectSubmission = async (sub: WorkspaceSubmission, note: string) => {
    if (!user || cloudStatus !== 'ready' || !isOwnerOrAdmin) return;
    setCloudBusy(true);
    try {
      await rejectWorkspaceSubmission(workspaceId, user, sub.id, note);
      showToast('ok', `Đã từ chối đề xuất "${sub.title}".`);
    } catch {
      showToast('err', 'Không thể cập nhật trạng thái từ chối.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleDeleteSubmission = async (subId: string) => {
    if (!user || cloudStatus !== 'ready') return;
    setCloudBusy(true);
    try {
      await deleteWorkspaceSubmission(workspaceId, subId);
      showToast('ok', 'Đã xóa mục khỏi hàng chờ.');
    } catch {
      showToast('err', 'Không thể xóa đề xuất này.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSubmitLocalDiffs = async () => {
    if (!user || cloudStatus !== 'ready' || !localPendingDiffs || localPendingDiffs.totalCount === 0) {
      return;
    }
    const totalToSend = localPendingDiffs.totalCount;
    setCloudBusy(true);
    setCloudErrorMessage(null);
    setCloudPushProgress({ done: 0, total: totalToSend });
    const sentDirtyKeys = new Set<string>();
    let processedCount = 0;
    let mergedSkins = [...dataRef.current.skins];
    let mergedBanners = [...dataRef.current.banners];
    let mergedChars = [...dataRef.current.characters];
    let mergedWeapons = [...dataRef.current.weapons];
    let mergedCombos = [...dataRef.current.combos];
    let mergedNews = [...dataRef.current.newsSlides];
    let succeededCount = 0;

    const persistDirectProgress = () => {
      if (sentDirtyKeys.size === 0) return;
      commitData((prev) => ({
        ...prev,
        skins: mergedSkins,
        characters: mergedChars,
        weapons: mergedWeapons,
        combos: mergedCombos,
        banners: mergedBanners,
        newsSlides: mergedNews,
        dirtyLocalKeys: (prev.dirtyLocalKeys || []).filter((k) => !sentDirtyKeys.has(k)),
      }));
      setCloudSnapshotBaseline({
        skins: mergedSkins,
        characters: mergedChars,
        weapons: mergedWeapons,
        combos: mergedCombos,
        banners: mergedBanners,
        newsSlides: mergedNews,
      });
    };

    const persistContributorProgress = () => {
      if (sentDirtyKeys.size === 0) return;
      // Keep sentDirtyKeys protected in dirtyLocalKeys until QTV approves and Cloud matches!
      commitData((prev) => ({
        ...prev,
        skins: mergedSkins,
        characters: mergedChars,
        weapons: mergedWeapons,
        banners: mergedBanners,
        newsSlides: mergedNews,
        dirtyLocalKeys: Array.from(new Set([...(prev.dirtyLocalKeys || []), ...sentDirtyKeys])),
      }));
    };

    try {
      if (isDirectCloudEditor) {
        for (const sk of localPendingDiffs.skins) {
          const syncedSkin = await upsertCloudSkin(workspaceId, user, sk, { skipTouch: true });
          sentDirtyKeys.add(makeDirtyEntityKey('skin', sk.id));
          const idx = mergedSkins.findIndex((x) => x.id === syncedSkin.id);
          if (idx >= 0) mergedSkins[idx] = syncedSkin;
          else mergedSkins = [syncedSkin, ...mergedSkins];
          mergedBanners = syncSkinWithBanners(mergedBanners, syncedSkin);
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const ch of localPendingDiffs.characters) {
          const syncedChar = await upsertCloudCharacter(
            workspaceId,
            user,
            ch,
            undefined,
            { skipTouch: true }
          );
          sentDirtyKeys.add(makeDirtyEntityKey('character', ch.name));
          mergedChars = upsertCharacterProfile(
            mergedChars,
            mergedSkins,
            syncedChar,
            undefined,
            mergedWeapons
          ).characters;
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const wp of localPendingDiffs.weapons || []) {
          const syncedWp = await upsertCloudWeapon(workspaceId, user, wp, { skipTouch: true });
          sentDirtyKeys.add(makeDirtyEntityKey('weapon', wp.id));
          const idx = mergedWeapons.findIndex((x) => x.id === syncedWp.id);
          if (idx >= 0) mergedWeapons[idx] = syncedWp;
          else mergedWeapons = [syncedWp, ...mergedWeapons];
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const c of localPendingDiffs.combos) {
          await upsertCloudCombo(workspaceId, user, c, { skipTouch: true });
          sentDirtyKeys.add(makeDirtyEntityKey('combo', c.id));
          const idx = mergedCombos.findIndex((x) => x.id === c.id);
          if (idx >= 0) mergedCombos[idx] = c;
          else mergedCombos = [c, ...mergedCombos];
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const b of localPendingDiffs.banners) {
          const syncedBanner = await upsertCloudBanner(workspaceId, user, b, { skipTouch: true });
          sentDirtyKeys.add(makeDirtyEntityKey('banner', b.id));
          const idx = mergedBanners.findIndex((x) => x.id === syncedBanner.id);
          if (idx >= 0) mergedBanners[idx] = syncedBanner;
          else mergedBanners = [...mergedBanners, syncedBanner];
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const n of localPendingDiffs.newsSlides) {
          const syncedSlide = await upsertCloudNewsSlide(workspaceId, user, n, { skipTouch: true });
          sentDirtyKeys.add(makeDirtyEntityKey('news', n.id));
          const idx = mergedNews.findIndex((x) => x.id === syncedSlide.id);
          if (idx >= 0) mergedNews[idx] = syncedSlide;
          else mergedNews = [syncedSlide, ...mergedNews];
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        if (localPendingDiffs.skins.length > 0) {
          await updateCloudSkinOrder(
            workspaceId,
            mergedSkins.map((s) => s.id)
          );
        }
        await touchWorkspaceUpdatedAt(workspaceId);
        persistDirectProgress();
        showToast(
          'ok',
          `Đã gộp & đồng bộ ${succeededCount} mục từ máy này lên Đám Mây!`
        );
      } else {
        for (const sk of localPendingDiffs.skins) {
          const sub = await submitWorkspaceChange(workspaceId, user, { entityType: 'skin', entity: sk });
          upsertOptimisticSubmission(sub);
          const compressedSk = parseSkinFromPayload(sub.payload, sk.id);
          mergedSkins = mergedSkins.map((s) => (s.id === compressedSk.id ? compressedSk : s));
          sentDirtyKeys.add(makeDirtyEntityKey('skin', sk.id));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const ch of localPendingDiffs.characters) {
          const sub = await submitWorkspaceChange(workspaceId, user, {
            entityType: 'character',
            entity: ch,
          });
          upsertOptimisticSubmission(sub);
          const compressedChar = parseCharacterFromPayload(sub.payload);
          mergedChars = mergedChars.map((c) =>
            c.name.trim().toLowerCase() === compressedChar.name.trim().toLowerCase()
              ? compressedChar
              : c
          );
          sentDirtyKeys.add(makeDirtyEntityKey('character', ch.name));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const wp of localPendingDiffs.weapons || []) {
          const sub = await submitWorkspaceChange(workspaceId, user, {
            entityType: 'weapon',
            entity: wp,
          });
          upsertOptimisticSubmission(sub);
          const compressedWp = parseWeaponFromPayload(sub.payload, wp.id);
          mergedWeapons = mergedWeapons.map((w) => (w.id === compressedWp.id ? compressedWp : w));
          sentDirtyKeys.add(makeDirtyEntityKey('weapon', wp.id));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const c of localPendingDiffs.combos) {
          const sub = await submitWorkspaceChange(workspaceId, user, { entityType: 'combo', entity: c });
          upsertOptimisticSubmission(sub);
          sentDirtyKeys.add(makeDirtyEntityKey('combo', c.id));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const b of localPendingDiffs.banners) {
          const sub = await submitWorkspaceChange(workspaceId, user, { entityType: 'banner', entity: b });
          upsertOptimisticSubmission(sub);
          const compressedBanner = parseBannerFromPayload(sub.payload, b.id);
          mergedBanners = mergedBanners.map((bn) =>
            bn.id === compressedBanner.id ? compressedBanner : bn
          );
          sentDirtyKeys.add(makeDirtyEntityKey('banner', b.id));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        for (const n of localPendingDiffs.newsSlides) {
          const sub = await submitWorkspaceChange(workspaceId, user, { entityType: 'news', entity: n });
          upsertOptimisticSubmission(sub);
          const compressedSlide = parseNewsFromPayload(sub.payload, n.id);
          mergedNews = mergedNews.map((sl) => (sl.id === compressedSlide.id ? compressedSlide : sl));
          sentDirtyKeys.add(makeDirtyEntityKey('news', n.id));
          succeededCount += 1;
          processedCount += 1;
          setCloudPushProgress({ done: processedCount, total: totalToSend });
        }
        persistContributorProgress();
        showToast(
          'ok',
          `Đã gửi ${succeededCount} mục từ máy này lên hàng chờ QTV duyệt!`
        );
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`aurelle_cloud_migrated_${workspaceId}`, '1');
      }
      setLocalPendingDiffs(null);
    } catch (err) {
      if (sentDirtyKeys.size > 0) {
        if (isDirectCloudEditor) {
          await touchWorkspaceUpdatedAt(workspaceId);
          persistDirectProgress();
        } else {
          persistContributorProgress();
        }
        setLocalPendingDiffs((prev) => {
          if (!prev) return prev;
          const remainingSkins = prev.skins.filter(
            (s) => !sentDirtyKeys.has(makeDirtyEntityKey('skin', s.id))
          );
          const remainingChars = prev.characters.filter(
            (c) => !sentDirtyKeys.has(makeDirtyEntityKey('character', c.name))
          );
          const remainingWeapons = (prev.weapons || []).filter(
            (w) => !sentDirtyKeys.has(makeDirtyEntityKey('weapon', w.id))
          );
          const remainingCombos = prev.combos.filter(
            (c) => !sentDirtyKeys.has(makeDirtyEntityKey('combo', c.id))
          );
          const remainingBanners = prev.banners.filter(
            (b) => !sentDirtyKeys.has(makeDirtyEntityKey('banner', b.id))
          );
          const remainingNews = prev.newsSlides.filter(
            (n) => !sentDirtyKeys.has(makeDirtyEntityKey('news', n.id))
          );
          const totalCount =
            remainingSkins.length +
            remainingChars.length +
            remainingWeapons.length +
            remainingCombos.length +
            remainingBanners.length +
            remainingNews.length;
          return totalCount > 0
            ? {
                skins: remainingSkins,
                characters: remainingChars,
                weapons: remainingWeapons,
                combos: remainingCombos,
                banners: remainingBanners,
                newsSlides: remainingNews,
                totalCount,
              }
            : null;
        });
      }
      const friendly = formatCloudSyncErrorVi(err);
      const partialNote =
        succeededCount > 0
          ? `Đã xử lý ${succeededCount}/${totalToSend} mục trước khi gặp lỗi. `
          : '';
      setCloudErrorMessage(`${partialNote}${friendly}`);
      showToast('err', `${partialNote}${friendly}`);
    } finally {
      setCloudPushProgress(null);
      setCloudBusy(false);
    }
  };

  const handleDismissLocalDiffs = () => {
    dismissedLocalDiffsRef.current = true;
    setLocalPendingDiffs(null);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`aurelle_cloud_migrated_${workspaceId}`, '1');
    }
    commitData((prev) => ({
      ...prev,
      dirtyLocalKeys: [],
    }));
  };

  const handleToggleOpenAccess = async (openEdit: boolean) => {
    if (!user || cloudStatus !== 'ready') return;
    setCloudBusy(true);
    try {
      await updateWorkspaceAccessMode(workspaceId, openEdit);
      setWorkspaceMeta((prev) =>
        prev ? { ...prev, openEditForSignedIn: openEdit } : prev
      );
      showToast(
        'ok',
        openEdit
          ? 'Đã bật chế độ: mọi bạn bè đã đăng nhập Google đều có thể truy cập.'
          : 'Đã bật chế độ: chỉ Gmail được mời mới được truy cập.'
      );
    } catch {
      showToast('err', 'Không thể cập nhật quyền truy cập.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleAddInvite = async (email: string) => {
    if (!user) return;
    setCloudBusy(true);
    try {
      const normalized = await addWorkspaceInvite(workspaceId, user, email);
      setInvites((prev) =>
        prev.some((i) => i.email === normalized)
          ? prev
          : [...prev, { email: normalized, addedByUid: user.uid }]
      );
      showToast('ok', `Đã cấp quyền truy cập cho ${normalized}!`);
    } finally {
      setCloudBusy(false);
    }
  };

  const handleRemoveInvite = async (email: string) => {
    setCloudBusy(true);
    try {
      await removeWorkspaceInvite(workspaceId, email);
      setInvites((prev) => prev.filter((i) => i.email !== email));
      showToast('ok', `Đã gỡ quyền của ${email}.`);
    } catch {
      showToast('err', 'Không thể gỡ quyền Gmail này.');
    } finally {
      setCloudBusy(false);
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleNewsAction = (slide: NewsSlide) => {
    if (
      slide.targetTab === 'crystal' ||
      slide.targetBannerId === CRYSTAL_PERMANENT_BANNER_ID
    ) {
      setActiveTab('crystal');
    } else if (slide.targetTab === 'gacha') {
      if (slide.targetBannerId) setActiveBannerId(slide.targetBannerId);
      setActiveTab('gacha');
    } else if (slide.targetTab === 'shop') {
      setActiveTab('shop');
    } else if (slide.targetTab === 'characters') {
      setActiveTab('characters');
    } else if (slide.targetTab === 'weapons') {
      setActiveTab('weapons');
    } else if (slide.targetTab === 'atlas') {
      setActiveTab('atlas');
    } else {
      setActiveTab('skins');
      if (slide.targetSkinId) {
        const found = data.skins.find((s) => s.id === slide.targetSkinId);
        if (found) setSelectedSkin(found);
      }
    }
  };

  const handleOpenCharacterDossier = (charName: string) => {
    setSelectedRosterChar(charName);
    setActiveTab('characters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWeaponInArmory = (weaponId: string) => {
    setSelectedWeaponId(weaponId);
    setActiveTab('weapons');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditCharacterInAdmin = (charName: string) => {
    setAdminEditCharName(charName);
    setActiveTab('admin');
  };

  const handleEditWeaponInAdmin = (weaponId: string) => {
    setAdminEditWeaponId(weaponId);
    setActiveTab('admin');
  };

  const handleViewSkinsForCharacter = (charName: string) => {
    setSkinCatalogCharFilter(charName);
    setActiveTab('skins');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGachaBanner = (bannerId: string) => {
    if (bannerId === CRYSTAL_PERMANENT_BANNER_ID) {
      setActiveTab('crystal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const valid = data.banners.find((b) => b.id === bannerId);
    setActiveBannerId(valid ? valid.id : data.banners[0]?.id || INITIAL_BANNERS[0].id);
    setActiveTab('gacha');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyDirectSkin = (skin: Skin) => {
    const res = purchaseDirectSkin(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.ownedSkinIds,
      skin
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
      }),
      true
    );
    setSelectedSkin(null);
    showToast('ok', `Đã mở khóa trang phục "${skin.name}"!`);
  };

  const handleBuyCombo = (combo: SkinCombo) => {
    const res = purchaseSkinCombo(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.ownedSkinIds,
      combo
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
      }),
      true
    );
    showToast('ok', `Đã mua thành công "${combo.title}"!`);
  };

  const handleRoll = (
    count: 1 | 10,
    kind: BannerKind,
    featuredSkins: Skin[]
  ) => {
    const res = executeGachaRoll(
      dataRef.current.gachaState,
      count,
      kind,
      featuredSkins,
      dataRef.current.skins
    );
    if ('error' in res) {
      setQuickConvert({
        open: true,
        banner: kind,
        missing: res.needed - res.available,
        pendingCount: count,
        pendingFeatured: featuredSkins,
      });
      return;
    }
    playGachaCast();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: res.nextState,
      }),
      true
    );
    setRollSummary(res.summary);
  };

  const handleCrystalRoll = (count: 1 | 5) => {
    const fourStarPool = resolveCrystalFourStarPoolSkins(
      dataRef.current.skins,
      dataRef.current.gachaState.crystalPoolSkinIds
    );
    const fiveStarPool = resolveCrystalFiveStarShopSkins(dataRef.current.skins);
    const res = executeCrystalGachaRoll(
      dataRef.current.gachaState,
      count,
      fourStarPool,
      fiveStarPool
    );
    if ('error' in res) {
      showToast(
        'err',
        `Không đủ Ngọc Thường (cần ${res.needed.toLocaleString('vi-VN')}, hiện có ${res.available.toLocaleString('vi-VN')}).`
      );
      return;
    }
    playGachaCast();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: res.nextState,
      }),
      true
    );
    setRollSummary(res.summary);
  };

  const handleOpenCrystalChest = (characterName: string) => {
    const res = openCrystalCharacterChest(dataRef.current.gachaState, characterName);
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: res.nextState,
      }),
      true
    );
    showToast('ok', `Đã mở rương & chọn nhân vật "${res.pickedCharacter}"!`);
  };

  const handleRedeemCrystalSkin = (skin: Skin) => {
    const res = redeemCrystalSkinWithGem(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.ownedSkinIds,
      skin
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
      }),
      true
    );
    showToast('ok', `Đã đổi thành công Skin Crystal "${skin.name}"!`);
  };

  const handleRedeemGemWithShards = () => {
    const res = redeemCrystalGemWithShards(dataRef.current.gachaState.wallet, 1);
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
        },
      }),
      true
    );
    showToast('ok', 'Đã đổi thành công 2.100 Crystal Shards lấy 1 Đá Quý Crystal!');
  };

  const handleRedeemSkinWithShards = (skin: Skin, shardCost: number) => {
    const res = redeemSkinWithCrystalShards(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.ownedSkinIds,
      skin,
      shardCost
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
      }),
      true
    );
    showToast(
      'ok',
      `Đã đổi thành công trang phục "${skin.name}" bằng ${shardCost.toLocaleString('en-US')} Shards!`
    );
  };

  const handleUpdateCrystalPool = (skinIds: string[]) => {
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          crystalPoolSkinIds: skinIds.slice(0, 4),
        },
      }),
      true
    );
    showToast('ok', 'Đã cập nhật 4 Skin 4★ trong Pool Crystal!');
  };

  const handleUpdateCrystalChestCharacters = (names: string[]) => {
    const cleanNames = names.map((n) => n.trim()).filter(Boolean).slice(0, 4);
    if (cleanNames.length !== 4) {
      showToast('err', 'Vui lòng chọn đúng 4 nhân vật cho Rương Tự Chọn.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          crystalChestCharacters: cleanNames,
        },
      }),
      true
    );
    showToast('ok', 'Đã cập nhật 4 Nhân Vật trong Rương Tự Chọn Crystal!');
  };

  const handleConvertCurrency = (
    recipeId: ExchangeRecipeId,
    times: number,
    autoRollCount?: 1 | 5 | 10 | null
  ) => {
    const res = convertCurrency(dataRef.current.gachaState.wallet, recipeId, times);
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playExchangeClink();

    if (autoRollCount && quickConvert.banner) {
      const updatedState: GachaState = {
        ...dataRef.current.gachaState,
        wallet: res.wallet,
      };
      if (
        quickConvert.banner &&
        (autoRollCount === 1 || autoRollCount === 10)
      ) {
        const rollRes = executeGachaRoll(
          updatedState,
          autoRollCount,
          quickConvert.banner,
          quickConvert.pendingFeatured,
          dataRef.current.skins
        );
        if ('nextState' in rollRes) {
          playGachaCast();
          commitData(
            (prev) => ({
              ...prev,
              gachaState: rollRes.nextState,
            }),
            true
          );
          setQuickConvert({
            open: false,
            banner: null,
            missing: 0,
            pendingCount: null,
            pendingFeatured: [],
          });
          setRollSummary(rollRes.summary);
          return;
        }
      }
    }

    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
        },
      }),
      true
    );
    if (quickConvert.open) {
      setQuickConvert({
        open: false,
        banner: null,
        missing: 0,
        pendingCount: null,
        pendingFeatured: [],
      });
    }
    showToast('ok', 'Quy đổi tài nguyên thành công!');
  };

  const handleRedeemSkin = (skin: Skin) => {
    const res = redeemSkinWithPoints(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.ownedSkinIds,
      skin
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playRedeemFanfare();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
      }),
      true
    );
    showToast('ok', `Đã đổi thành công Skin "${skin.name}"!`);
  };

  const handleRedeemBox = (item: RedemptionBoxItem, bannerId?: string) => {
    const res = redeemBoxItem(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.boxPurchaseCounts,
      item,
      bannerId
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playExchangeClink();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          boxPurchaseCounts: res.boxPurchaseCounts,
        },
      }),
      true
    );
    showToast(
      'ok',
      item.rewardKind === 'item'
        ? `Đã đổi "${item.name}" — thêm vào Túi Vật Phẩm!`
        : `Đã đổi "${item.name}" thành công!`
    );
  };

  const handleUseSmallItem = (itemKey: SmallItemKey) => {
    const res = useSmallInventoryItem(
      dataRef.current.gachaState.wallet,
      dataRef.current.gachaState.boxPurchaseCounts,
      itemKey
    );
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playExchangeClink();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          boxPurchaseCounts: res.boxPurchaseCounts,
        },
      }),
      true
    );
    showToast(
      'ok',
      `Đã dùng "${SMALL_ITEM_META[itemKey].name}" (${res.rewardLabel})!`
    );
  };

  const handleClaimMilestone = (milestone: GachaMilestone) => {
    const res = claimGachaMilestone(dataRef.current.gachaState, milestone);
    if (!res.ok) {
      showToast('err', res.reason);
      return;
    }
    playExchangeClink();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: res.nextState,
      }),
      true
    );
    showToast('ok', `Đã nhận thưởng Mốc ${milestone.rollsRequired}!`);
  };

  const appendDirtyKey = (
    keys: string[] | undefined,
    entityType: WorkspaceSubmission['entityType'],
    idOrName: string
  ) => {
    const key = makeDirtyEntityKey(entityType, idOrName);
    return Array.from(new Set([...(keys || []), key]));
  };

  const removeDirtyKey = (
    keys: string[] | undefined,
    entityType: WorkspaceSubmission['entityType'],
    idOrName: string
  ) => {
    const key = makeDirtyEntityKey(entityType, idOrName);
    return (keys || []).filter((k) => k !== key);
  };

  const handleAddSkin = (skin: Skin) => {
    const prevBanners = dataRef.current.banners;
    const nextBanners = syncSkinWithBanners(prevBanners, skin);
    const changedBanners = findChangedBanners(prevBanners, nextBanners);
    const nextSkins = [skin, ...dataRef.current.skins];

    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        skins: [skin, ...prev.skins],
        banners: syncSkinWithBanners(prev.banners, skin),
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'skin', skin.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'skin',
          entity: skin,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressedSk = parseSkinFromPayload(submittedSub.payload, skin.id);
          commitData((prev) => ({
            ...prev,
            skins: prev.skins.map((s) => (s.id === compressedSk.id ? compressedSk : s)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi skin "${skin.name}" lên hàng chờ QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      skins: [skin, ...prev.skins],
      banners: syncSkinWithBanners(prev.banners, skin),
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'skin', skin.id),
    }));
    if (onlineDirect) {
      let syncedSkin: Skin | null = null;
      void runCloudWrite(async () => {
        syncedSkin = await upsertCloudSkin(workspaceId, user, skin);
        await updateCloudSkinOrder(
          workspaceId,
          nextSkins.map((s) => s.id)
        );
        for (const b of changedBanners) {
          await upsertCloudBanner(workspaceId, user, b);
        }
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            skins: syncedSkin
              ? prev.skins.map((s) => (s.id === syncedSkin!.id ? syncedSkin! : s))
              : prev.skins,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'skin', skin.id),
          }));
          showToast('ok', `Đã lưu & đồng bộ skin "${skin.name}" lên Đám Mây!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast(
        'ok',
        `Đã lưu skin "${skin.name}" trên máy này (Chưa đồng bộ Đám Mây — đăng nhập ở nút Chia sẻ).`
      );
    }
  };

  const handleUpdateSkin = (updatedSkin: Skin) => {
    const prevBanners = dataRef.current.banners;
    const nextBanners = syncSkinWithBanners(prevBanners, updatedSkin);
    const changedBanners = findChangedBanners(prevBanners, nextBanners);

    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        skins: prev.skins.map((s) => (s.id === updatedSkin.id ? updatedSkin : s)),
        banners: syncSkinWithBanners(prev.banners, updatedSkin),
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'skin', updatedSkin.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'skin',
          entity: updatedSkin,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressedSk = parseSkinFromPayload(submittedSub.payload, updatedSkin.id);
          commitData((prev) => ({
            ...prev,
            skins: prev.skins.map((s) => (s.id === compressedSk.id ? compressedSk : s)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi sửa "${updatedSkin.name}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      skins: prev.skins.map((s) => (s.id === updatedSkin.id ? updatedSkin : s)),
      banners: syncSkinWithBanners(prev.banners, updatedSkin),
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'skin', updatedSkin.id),
    }));
    if (onlineDirect) {
      let syncedSkin: Skin | null = null;
      void runCloudWrite(async () => {
        syncedSkin = await upsertCloudSkin(workspaceId, user, updatedSkin);
        for (const b of changedBanners) {
          await upsertCloudBanner(workspaceId, user, b);
        }
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            skins: syncedSkin
              ? prev.skins.map((s) => (s.id === syncedSkin!.id ? syncedSkin! : s))
              : prev.skins,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'skin', updatedSkin.id),
          }));
          showToast('ok', `Đã đồng bộ thay đổi skin "${updatedSkin.name}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast(
        'ok',
        `Đã lưu thay đổi "${updatedSkin.name}" trên máy này (Chưa đồng bộ Đám Mây).`
      );
    }
  };

  const handleDeleteSkin = (skinId: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa skin khỏi danh sách chung.');
      return;
    }

    const prevBanners = dataRef.current.banners;
    const nextBanners = prevBanners.map((b) => ({
      ...b,
      featuredSkinIds: b.featuredSkinIds.filter((id) => id !== skinId),
    }));
    const changedBanners = findChangedBanners(prevBanners, nextBanners);
    const nextSkins = dataRef.current.skins.filter((s) => s.id !== skinId);
    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      skins: prev.skins.filter((s) => s.id !== skinId),
      banners: prev.banners.map((b) => ({
        ...b,
        featuredSkinIds: b.featuredSkinIds.filter((id) => id !== skinId),
      })),
    }));
    if (onlineDirect) {
      void runCloudWrite(async () => {
        await deleteCloudSkin(workspaceId, skinId);
        await updateCloudSkinOrder(
          workspaceId,
          nextSkins.map((s) => s.id)
        );
        for (const b of changedBanners) {
          await upsertCloudBanner(workspaceId, user, b);
        }
      });
    }
    showToast('ok', 'Đã xóa skin khỏi danh sách.');
  };

  const handleReorderSkins = (nextSkins: Skin[]) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV mới có quyền sắp xếp lại thứ tự hiển thị chung.');
      return;
    }

    commitData((prev) => ({
      ...prev,
      skins: nextSkins,
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(() =>
        updateCloudSkinOrder(
          workspaceId,
          nextSkins.map((s) => s.id)
        )
      ).then((ok) => {
        if (ok) showToast('ok', 'Đã đồng bộ thứ tự hiển thị skin mới!');
      });
    } else {
      showToast('ok', 'Đã lưu thứ tự hiển thị skin trên máy này.');
    }
  };

  const handleAddNewsSlide = (slide: NewsSlide) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        newsSlides: [slide, ...prev.newsSlides],
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'news', slide.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'news',
          entity: slide,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressed = parseNewsFromPayload(submittedSub.payload, slide.id);
          commitData((prev) => ({
            ...prev,
            newsSlides: prev.newsSlides.map((s) => (s.id === compressed.id ? compressed : s)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi tin "${slide.title}" lên hàng chờ QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      newsSlides: [slide, ...prev.newsSlides],
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'news', slide.id),
    }));
    if (onlineDirect) {
      let syncedSlide: NewsSlide | null = null;
      void runCloudWrite(async () => {
        syncedSlide = await upsertCloudNewsSlide(workspaceId, user, slide);
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            newsSlides: syncedSlide
              ? prev.newsSlides.map((s) => (s.id === syncedSlide!.id ? syncedSlide! : s))
              : prev.newsSlides,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'news', slide.id),
          }));
          showToast('ok', `Đã đăng & đồng bộ tin "${slide.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã lưu tin "${slide.title}" trên máy này (Chưa đồng bộ Đám Mây).`);
    }
  };

  const handleUpdateNewsSlide = (updated: NewsSlide) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        newsSlides: prev.newsSlides.map((s) => (s.id === updated.id ? updated : s)),
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'news', updated.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'news',
          entity: updated,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressed = parseNewsFromPayload(submittedSub.payload, updated.id);
          commitData((prev) => ({
            ...prev,
            newsSlides: prev.newsSlides.map((s) => (s.id === compressed.id ? compressed : s)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi sửa tin "${updated.title}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      newsSlides: prev.newsSlides.map((s) => (s.id === updated.id ? updated : s)),
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'news', updated.id),
    }));
    if (onlineDirect) {
      let syncedSlide: NewsSlide | null = null;
      void runCloudWrite(async () => {
        syncedSlide = await upsertCloudNewsSlide(workspaceId, user, updated);
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            newsSlides: syncedSlide
              ? prev.newsSlides.map((s) => (s.id === syncedSlide!.id ? syncedSlide! : s))
              : prev.newsSlides,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'news', updated.id),
          }));
          showToast('ok', `Đã đồng bộ tin "${updated.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã lưu thay đổi tin "${updated.title}"!`);
    }
  };

  const handleDeleteNewsSlide = (slideId: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa tin tức chung.');
      return;
    }
    commitData((prev) => ({
      ...prev,
      newsSlides: prev.newsSlides.filter((s) => s.id !== slideId),
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(() => deleteCloudNewsSlide(workspaceId, slideId));
    }
    showToast('ok', 'Đã xóa slide tin tức.');
  };

  const handleAdjustWallet = (patch: Partial<Wallet>) => {
    playExchangeClink();
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: {
            ...prev.gachaState.wallet,
            ...patch,
          },
        },
      }),
      true
    );
    showToast('ok', 'Đã lưu cập nhật ví tài nguyên!');
  };

  const handleSaveCharacter = (
    profile: CharacterProfile,
    previousName?: string
  ) => {
    const updated = upsertCharacterProfile(
      dataRef.current.characters,
      dataRef.current.skins,
      profile,
      previousName,
      dataRef.current.weapons
    );

    if (isApprovalContributor && user) {
      commitData((prev) => {
        const next = upsertCharacterProfile(
          prev.characters,
          prev.skins,
          profile,
          previousName,
          prev.weapons
        );
        return {
          ...prev,
          characters: next.characters,
          skins: next.skins,
          weapons: next.weapons,
          dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'character', profile.name),
        };
      });
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'character',
          entity: profile,
          previousName,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressedChar = parseCharacterFromPayload(submittedSub.payload);
          commitData((prev) => {
            const next = upsertCharacterProfile(
              prev.characters,
              prev.skins,
              compressedChar,
              undefined,
              prev.weapons
            );
            return {
              ...prev,
              characters: next.characters,
            };
          });
          showToast(
            'ok',
            `Đã lưu trên máy & gửi hồ sơ "${profile.name}" (gồm Form Hệ, Đội hình, Bond & Ảnh E6) lên QTV duyệt!`
          );
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => {
      const next = upsertCharacterProfile(
        prev.characters,
        prev.skins,
        profile,
        previousName,
        prev.weapons
      );
      return {
        ...prev,
        characters: next.characters,
        skins: next.skins,
        weapons: next.weapons,
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'character', profile.name),
      };
    });
    if (onlineDirect) {
      let syncedChar: CharacterProfile | null = null;
      void runCloudWrite(async () => {
        syncedChar = await upsertCloudCharacter(workspaceId, user, profile, previousName);
        if (
          previousName &&
          previousName.trim().toLowerCase() !== profile.name.trim().toLowerCase()
        ) {
          const renamedSkins = updated.skins.filter(
            (s) => s.character.toLowerCase() === profile.name.trim().toLowerCase()
          );
          for (const sk of renamedSkins) {
            await upsertCloudSkin(workspaceId, user, sk);
          }
          const renamedWeapons = updated.weapons.filter(
            (w) =>
              w.signatureCharacter?.toLowerCase() === profile.name.trim().toLowerCase()
          );
          for (const wp of renamedWeapons) {
            await upsertCloudWeapon(workspaceId, user, wp);
          }
        }
      }).then((ok) => {
        if (ok) {
          commitData((prev) => {
            const nextChars = syncedChar
              ? upsertCharacterProfile(
                  prev.characters,
                  prev.skins,
                  syncedChar,
                  undefined,
                  prev.weapons
                ).characters
              : prev.characters;
            return {
              ...prev,
              characters: nextChars,
              dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'character', profile.name),
            };
          });
          showToast('ok', `Đã lưu & đồng bộ hồ sơ "${profile.name}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast(
        'ok',
        `Đã lưu hồ sơ "${profile.name}" trên máy này (Chưa đồng bộ Đám Mây).`
      );
    }
  };

  const handleDeleteCharacter = (charName: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa nhân vật khỏi hồ sơ chung.');
      return;
    }
    commitData((prev) => ({
      ...prev,
      characters: prev.characters.filter(
        (c) => c.name.toLowerCase() !== charName.toLowerCase()
      ),
      dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'character', charName),
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(() => deleteCloudCharacter(workspaceId, charName));
    }
    showToast('ok', `Đã xóa nhân vật "${charName}" khỏi hồ sơ.`);
  };

  const handleSaveWeapon = (weapon: WeaponProfile) => {
    if (isApprovalContributor && user) {
      commitData((prev) => {
        const exists = prev.weapons.some((w) => w.id === weapon.id);
        return {
          ...prev,
          weapons: exists
            ? prev.weapons.map((w) => (w.id === weapon.id ? weapon : w))
            : [weapon, ...prev.weapons],
          dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'weapon', weapon.id),
        };
      });
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'weapon',
          entity: weapon,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressedWp = parseWeaponFromPayload(submittedSub.payload, weapon.id);
          commitData((prev) => ({
            ...prev,
            weapons: prev.weapons.map((w) => (w.id === compressedWp.id ? compressedWp : w)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi Odoramenta "${weapon.name}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => {
      const exists = prev.weapons.some((w) => w.id === weapon.id);
      return {
        ...prev,
        weapons: exists
          ? prev.weapons.map((w) => (w.id === weapon.id ? weapon : w))
          : [weapon, ...prev.weapons],
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'weapon', weapon.id),
      };
    });
    if (onlineDirect) {
      let syncedWp: WeaponProfile | null = null;
      void runCloudWrite(async () => {
        syncedWp = await upsertCloudWeapon(workspaceId, user, weapon);
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            weapons: syncedWp
              ? prev.weapons.map((w) => (w.id === syncedWp!.id ? syncedWp! : w))
              : prev.weapons,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'weapon', weapon.id),
          }));
          showToast('ok', `Đã lưu & đồng bộ Odoramenta "${weapon.name}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast(
        'ok',
        `Đã lưu Odoramenta "${weapon.name}" vào Kho Odoramenta trên máy này.`
      );
    }
  };

  const handleDeleteWeapon = (weaponId: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa Odoramenta khỏi kho chung.');
      return;
    }
    commitData((prev) => ({
      ...prev,
      weapons: prev.weapons.filter((w) => w.id !== weaponId),
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(() => deleteCloudWeapon(workspaceId, weaponId));
    }
    showToast('ok', 'Đã xóa Odoramenta khỏi Kho Odoramenta.');
  };

  const handleSavePlotArc = (arc: PlotArc) => {
    commitData((prev) => {
      const current = prev.plotArcs || DEFAULT_PLOT_ARCS;
      const exists = current.some((a) => a.id === arc.id);
      const next = exists
        ? current.map((a) => (a.id === arc.id ? arc : a))
        : [...current, arc];
      return {
        ...prev,
        plotArcs: sortPlotArcs(next),
      };
    });
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        await upsertCloudPlotArc(workspaceId, user, arc);
      }).then((ok) => {
        if (ok) {
          showToast('ok', `Đã lưu & đồng bộ hồi "${arc.title}" lên Đám Mây!`);
        }
      });
    } else if (user && cloudStatus === 'ready') {
      showToast(
        'err',
        `Đã lưu hồi "${arc.title}" trên máy này nhưng chưa đồng bộ lên Đám Mây (chế độ chờ duyệt chưa hỗ trợ Biên Niên — nhờ QTV bật "Sửa trực tiếp không cần duyệt" hoặc Xuất/Nhập tệp .json).`
      );
    } else {
      showToast('ok', `Đã lưu vùng cốt truyện "${arc.title}" trên máy này.`);
    }
  };

  const handleDeletePlotArc = (arcId: string) => {
    const currentArcs = dataRef.current.plotArcs || DEFAULT_PLOT_ARCS;
    if (currentArcs.length <= 1) {
      showToast('err', 'Cần giữ lại ít nhất 1 vùng cốt truyện.');
      return;
    }
    const remaining = sortPlotArcs(currentArcs.filter((a) => a.id !== arcId));
    const fallbackArcId = remaining[0].id;
    const movedNodes = (dataRef.current.plotNodes || DEFAULT_PLOT_NODES).filter(
      (n) => n.arcId === arcId
    );
    commitData((prev) => ({
      ...prev,
      plotArcs: remaining,
      plotNodes: sortPlotNodes(
        (prev.plotNodes || DEFAULT_PLOT_NODES).map((n) =>
          n.arcId === arcId ? { ...n, arcId: fallbackArcId } : n
        )
      ),
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        for (const n of movedNodes) {
          await upsertCloudPlotNode(
            workspaceId,
            user,
            { ...n, arcId: fallbackArcId, updatedAt: Date.now() },
            { skipTouch: true }
          );
        }
        await deleteCloudPlotArc(workspaceId, arcId);
      });
      showToast('ok', 'Đã xóa vùng cốt truyện và chuyển các chương sang vùng kế tiếp.');
    } else if (user && cloudStatus === 'ready') {
      showToast(
        'err',
        'Đã xóa hồi trên máy này nhưng chưa đồng bộ lên Đám Mây (chế độ chờ duyệt chưa hỗ trợ Biên Niên).'
      );
    } else {
      showToast('ok', 'Đã xóa vùng cốt truyện và chuyển các chương sang vùng kế tiếp.');
    }
  };

  const handleSavePlotNode = (node: PlotChapterNode) => {
    commitData((prev) => {
      const current = prev.plotNodes || DEFAULT_PLOT_NODES;
      const exists = current.some((n) => n.id === node.id);
      const next = exists
        ? current.map((n) => (n.id === node.id ? node : n))
        : [...current, node];
      return {
        ...prev,
        plotNodes: sortPlotNodes(next),
      };
    });
    if (isDirectCloudEditor && user) {
      let syncedNode: PlotChapterNode | null = null;
      void runCloudWrite(async () => {
        syncedNode = await upsertCloudPlotNode(workspaceId, user, node);
      }).then((ok) => {
        if (ok) {
          if (syncedNode) {
            commitData((prev) => ({
              ...prev,
              plotNodes: sortPlotNodes(
                (prev.plotNodes || DEFAULT_PLOT_NODES).map((n) =>
                  n.id === syncedNode!.id ? syncedNode! : n
                )
              ),
            }));
          }
          showToast('ok', `Đã lưu & đồng bộ chương "${node.title}" lên Đám Mây!`);
        }
      });
    } else if (user && cloudStatus === 'ready') {
      showToast(
        'err',
        `Đã lưu chương "${node.title}" trên máy này nhưng chưa đồng bộ lên Đám Mây (chế độ chờ duyệt chưa hỗ trợ Biên Niên — nhờ QTV bật "Sửa trực tiếp không cần duyệt" hoặc Xuất/Nhập tệp .json).`
      );
    } else {
      showToast('ok', `Đã lưu chương "${node.title}" trên máy này.`);
    }
  };

  const handleDeletePlotNode = (nodeId: string) => {
    const affectedChildren = (dataRef.current.plotNodes || DEFAULT_PLOT_NODES).filter(
      (n) => n.parentId === nodeId
    );
    commitData((prev) => {
      const current = prev.plotNodes || DEFAULT_PLOT_NODES;
      const next = current
        .filter((n) => n.id !== nodeId)
        .map((n) => (n.parentId === nodeId ? { ...n, parentId: undefined } : n));
      return {
        ...prev,
        plotNodes: sortPlotNodes(next),
      };
    });
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        for (const child of affectedChildren) {
          await upsertCloudPlotNode(
            workspaceId,
            user,
            { ...child, parentId: undefined, updatedAt: Date.now() },
            { skipTouch: true }
          );
        }
        await deleteCloudPlotNode(workspaceId, nodeId);
      });
      showToast('ok', 'Đã xóa chương khỏi Biên Niên Cốt Truyện.');
    } else if (user && cloudStatus === 'ready') {
      showToast(
        'err',
        'Đã xóa chương trên máy này nhưng chưa đồng bộ lên Đám Mây (chế độ chờ duyệt chưa hỗ trợ Biên Niên).'
      );
    } else {
      showToast('ok', 'Đã xóa chương khỏi Biên Niên Cốt Truyện.');
    }
  };

  const handleAddCombo = (combo: SkinCombo) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        combos: [combo, ...prev.combos],
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'combo', combo.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'combo',
          entity: combo,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          showToast('ok', `Đã lưu trên máy & gửi combo "${combo.title}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      combos: [combo, ...prev.combos],
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'combo', combo.id),
    }));
    if (onlineDirect) {
      void runCloudWrite(() => upsertCloudCombo(workspaceId, user, combo)).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'combo', combo.id),
          }));
          showToast('ok', `Đã lưu & đồng bộ combo "${combo.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã lưu combo giảm giá "${combo.title}"!`);
    }
  };

  const handleUpdateCombo = (updated: SkinCombo) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        combos: prev.combos.map((c) => (c.id === updated.id ? updated : c)),
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'combo', updated.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'combo',
          entity: updated,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          showToast('ok', `Đã lưu trên máy & gửi sửa combo "${updated.title}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      combos: prev.combos.map((c) => (c.id === updated.id ? updated : c)),
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'combo', updated.id),
    }));
    if (onlineDirect) {
      void runCloudWrite(() => upsertCloudCombo(workspaceId, user, updated)).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'combo', updated.id),
          }));
          showToast('ok', `Đã đồng bộ combo "${updated.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã lưu thay đổi combo "${updated.title}"!`);
    }
  };

  const handleDeleteCombo = (comboId: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa combo.');
      return;
    }
    commitData((prev) => ({
      ...prev,
      combos: prev.combos.filter((c) => c.id !== comboId),
    }));
    if (isDirectCloudEditor && user) {
      void runCloudWrite(() => deleteCloudCombo(workspaceId, comboId));
    }
    showToast('ok', 'Đã xóa combo giảm giá.');
  };

  const handleAddBanner = (newBanner: GachaBanner) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        banners: [...prev.banners, newBanner],
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'banner', newBanner.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'banner',
          entity: newBanner,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressed = parseBannerFromPayload(submittedSub.payload, newBanner.id);
          commitData((prev) => ({
            ...prev,
            banners: prev.banners.map((b) => (b.id === compressed.id ? compressed : b)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi Banner "${newBanner.title}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      banners: [...prev.banners, newBanner],
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'banner', newBanner.id),
    }));
    if (onlineDirect) {
      let syncedBanner: GachaBanner | null = null;
      void runCloudWrite(async () => {
        syncedBanner = await upsertCloudBanner(workspaceId, user, newBanner);
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            banners: syncedBanner
              ? prev.banners.map((b) => (b.id === syncedBanner!.id ? syncedBanner! : b))
              : prev.banners,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'banner', newBanner.id),
          }));
          showToast('ok', `Đã tạo & đồng bộ Banner "${newBanner.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã tạo & lưu Banner Gacha "${newBanner.title}"!`);
    }
  };

  const handleUpdateBanner = (updatedBanner: GachaBanner) => {
    if (isApprovalContributor && user) {
      commitData((prev) => ({
        ...prev,
        banners: prev.banners.map((b) => (b.id === updatedBanner.id ? updatedBanner : b)),
        dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'banner', updatedBanner.id),
      }));
      let submittedSub: WorkspaceSubmission | null = null;
      void runCloudWrite(async () => {
        submittedSub = await submitWorkspaceChange(workspaceId, user, {
          entityType: 'banner',
          entity: updatedBanner,
        });
      }).then((ok) => {
        if (ok && submittedSub) {
          upsertOptimisticSubmission(submittedSub);
          const compressed = parseBannerFromPayload(submittedSub.payload, updatedBanner.id);
          commitData((prev) => ({
            ...prev,
            banners: prev.banners.map((b) => (b.id === compressed.id ? compressed : b)),
          }));
          showToast('ok', `Đã lưu trên máy & gửi sửa Banner "${updatedBanner.title}" lên QTV duyệt!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
      return;
    }

    const onlineDirect = isDirectCloudEditor && user;
    commitData((prev) => ({
      ...prev,
      banners: prev.banners.map((b) => (b.id === updatedBanner.id ? updatedBanner : b)),
      dirtyLocalKeys: appendDirtyKey(prev.dirtyLocalKeys, 'banner', updatedBanner.id),
    }));
    if (onlineDirect) {
      let syncedBanner: GachaBanner | null = null;
      void runCloudWrite(async () => {
        syncedBanner = await upsertCloudBanner(workspaceId, user, updatedBanner);
      }).then((ok) => {
        if (ok) {
          commitData((prev) => ({
            ...prev,
            banners: syncedBanner
              ? prev.banners.map((b) => (b.id === syncedBanner!.id ? syncedBanner! : b))
              : prev.banners,
            dirtyLocalKeys: removeDirtyKey(prev.dirtyLocalKeys, 'banner', updatedBanner.id),
          }));
          showToast('ok', `Đã đồng bộ cấu hình "${updatedBanner.title}"!`);
        } else {
          dismissedLocalDiffsRef.current = false;
        }
      });
    } else {
      showToast('ok', `Đã lưu cấu hình "${updatedBanner.title}"!`);
    }
  };

  const handleDeleteBanner = (bannerId: string) => {
    if (isApprovalContributor) {
      showToast('err', 'Chỉ QTV chủ Studio mới có quyền xóa Banner.');
      return;
    }
    const res = removeBannerAndReassign(
      dataRef.current.banners,
      dataRef.current.skins,
      dataRef.current.newsSlides,
      bannerId
    );
    if (!res.removed) {
      showToast('err', 'Cần giữ lại ít nhất 1 Banner Gacha.');
      return;
    }
    commitData((prev) => {
      const next = removeBannerAndReassign(
        prev.banners,
        prev.skins,
        prev.newsSlides,
        bannerId
      );
      return next.removed
        ? {
            ...prev,
            banners: next.banners,
            skins: next.skins,
            newsSlides: next.newsSlides,
          }
        : prev;
    });
    if (activeBannerId === bannerId) {
      setActiveBannerId(res.banners[0].id);
    }
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        await deleteCloudBanner(workspaceId, bannerId);
        for (const skinId of res.affectedSkinIds) {
          const sk = res.skins.find((s) => s.id === skinId);
          if (sk) await upsertCloudSkin(workspaceId, user, sk);
        }
        for (const slideId of res.affectedNewsIds) {
          const sl = res.newsSlides.find((n) => n.id === slideId);
          if (sl) await upsertCloudNewsSlide(workspaceId, user, sl);
        }
      });
    }
    showToast('ok', 'Đã xóa Banner Gacha.');
  };

  const handleResetAllData = () => {
    hasMutatedRef.current = true;
    const defaults = createDefaultData();
    dataRef.current = defaults;
    setData(defaults);
    void clearAllPersistedTargets();
    showToast('ok', 'Đã khôi phục toàn bộ dữ liệu mặc định.');
  };

  // --- Battle Pass (Hộp Tiếp Tế) handlers ---
  const battlePassSeasons =
    data.battlePassSeasons && data.battlePassSeasons.length > 0
      ? data.battlePassSeasons
      : [
          createDefaultBattlePassSeason(
            data.skins.find((s) => s.tier === 5)?.id || data.skins[0]?.id || '',
            1,
            '1.0 – 1.1'
          ),
        ];
  const activeBattlePassId =
    data.activeBattlePassId &&
    battlePassSeasons.some((s) => s.id === data.activeBattlePassId)
      ? data.activeBattlePassId
      : battlePassSeasons[0].id;
  const battlePassState = data.battlePassState ?? createDefaultBattlePassUserState();

  const handleSelectBattlePassSeason = (seasonId: string) => {
    commitData((prev) => ({
      ...prev,
      activeBattlePassId: seasonId,
    }));
  };

  const handleUnlockBattlePass = (
    season: BattlePassSeason,
    tier: 'standard' | 'plus' = 'standard'
  ) => {
    const res = unlockBattlePassSeason({
      season,
      wallet: dataRef.current.gachaState.wallet,
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      tier,
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể mở khóa Hộp Tiếp Tế.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: { ...prev.gachaState, wallet: res.wallet },
        battlePassState: res.state,
      }),
      true
    );
    showToast(
      'ok',
      tier === 'plus'
        ? `Đã mở khóa Gói Tiếp Tế Plus (${season.versionRange})! Nhận ngay cấp thưởng, 1 Rương Tài Nguyên và +200 Đá Thường.`
        : `Đã mở khóa ${season.title}!`
    );
  };

  const handleClaimBattlePassSlot = (
    season: BattlePassSeason,
    level: number,
    track: 'free' | 'paid'
  ) => {
    const res = claimBattlePassSlot({
      season,
      level,
      track,
      wallet: dataRef.current.gachaState.wallet,
      ownedSkinIds: dataRef.current.gachaState.ownedSkinIds,
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
    });
    if (!res.ok) {
      showToast('err', res.error || 'Chưa thể nhận phần thưởng này.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
        battlePassState: res.state,
      }),
      true
    );
    const label =
      res.reward?.label ||
      (res.reward ? BP_REWARD_META[res.reward.kind]?.label : 'phần thưởng');
    showToast('ok', `Đã nhận Lv.${level}: ${label} ×${res.reward?.amount ?? 1}`);
  };

  const handleClaimAllBattlePass = (season: BattlePassSeason) => {
    const res = claimAllBattlePassRewards({
      season,
      wallet: dataRef.current.gachaState.wallet,
      ownedSkinIds: dataRef.current.gachaState.ownedSkinIds,
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
    });
    if (res.claimedCount <= 0) {
      showToast('err', 'Hiện chưa có phần thưởng nào có thể nhận.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: {
          ...prev.gachaState,
          wallet: res.wallet,
          ownedSkinIds: res.ownedSkinIds,
        },
        battlePassState: res.state,
      }),
      true
    );
    showToast('ok', `Đã nhận nhanh ${res.claimedCount} phần thưởng Hộp Tiếp Tế!`);
  };

  const handleCompleteBattlePassMission = (
    season: BattlePassSeason,
    missionId: string
  ) => {
    const res = completeBattlePassMission({
      season,
      missionId,
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể hoàn thành nhiệm vụ.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: res.state,
      }),
      true
    );
    showToast('ok', `Hoàn thành nhiệm vụ! +${res.expEarned} EXP Hộp Tiếp Tế.`);
  };

  const handleBuyBattlePassLevels = (
    season: BattlePassSeason,
    levelsCount: number
  ) => {
    const res = buyBattlePassLevels({
      season,
      levelsToBuy: levelsCount,
      wallet: dataRef.current.gachaState.wallet,
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể mua thêm cấp.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: { ...prev.gachaState, wallet: res.wallet },
        battlePassState: res.state,
      }),
      true
    );
    showToast('ok', `Đã tăng thêm ${levelsCount} cấp Hộp Tiếp Tế!`);
  };

  const handleOpenOdoramentaChest = (weaponId: string) => {
    const res = openOdoramentaChest({
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      weaponId,
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể mở rương Odoramenta.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: res.state,
      }),
      true
    );
    const weapon = dataRef.current.weapons.find((w) => w.id === weaponId);
    showToast(
      'ok',
      `Đã nhận ${weapon?.name || 'Odoramenta'} từ Rương Tự Chọn!`
    );
  };

  const handleOpenWeaponChest = (rarity: 4 | 5, weaponId: string) => {
    const res = openWeaponChest({
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      rarity,
      weaponId,
    });
    if (!res.ok) {
      showToast('err', res.error || `Không thể mở Rương Vũ Khí ${rarity}★.`);
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: res.state,
      }),
      true
    );
    const weapon = dataRef.current.weapons.find((w) => w.id === weaponId);
    showToast(
      'ok',
      `Đã nhận ${weapon?.name || `Vũ khí ${rarity}★`} từ Rương Vũ Khí ${rarity}★!`
    );
  };

  const handleOpenCharacterChest = (charName: string) => {
    const res = openCharacterChest({
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      charName,
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể mở Rương Char Tự Chọn.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: res.state,
      }),
      true
    );
    showToast('ok', `Đã nhận nhân vật ${charName} từ Rương Char Tự Chọn!`);
  };

  const handleOpenResourceChest = (choice: ResourceChestChoiceId) => {
    const res = openResourceChest({
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      wallet: dataRef.current.gachaState.wallet,
      choice,
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể mở Rương Tài Nguyên.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        gachaState: { ...prev.gachaState, wallet: res.wallet },
        battlePassState: res.state,
      }),
      true
    );
    const opt = RESOURCE_CHEST_CHOICES.find((o) => o.id === choice);
    showToast(
      'ok',
      `Đã nhận ${opt ? `${opt.amountLabel} ${opt.label}` : 'tài nguyên'} từ Rương Tài Nguyên!`
    );
  };

  const handleApplyBattlePassEffect = (effectPackId: string, skinId: string) => {
    const res = applyEffectPackToSkin({
      state: dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      effectPackId,
      skinId,
    });
    if (!res.ok) {
      showToast('err', res.error || 'Không thể áp dụng gói hiệu ứng.');
      return;
    }
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: res.state,
      }),
      true
    );
    const sk = dataRef.current.skins.find((s) => s.id === skinId);
    showToast('ok', `Đã áp dụng hiệu ứng lên trang phục ${sk?.name || 'đã chọn'}!`);
  };

  const handleRemoveBattlePassEffect = (skinId: string) => {
    const nextState = removeEffectFromSkin(
      dataRef.current.battlePassState ?? createDefaultBattlePassUserState(),
      skinId
    );
    commitData(
      (prev) => ({
        ...prev,
        battlePassState: nextState,
      }),
      true
    );
    showToast('ok', 'Đã gỡ hiệu ứng khỏi trang phục.');
  };

  const handleSaveBattlePassSeason = (season: BattlePassSeason) => {
    commitData((prev) => {
      const currentList = prev.battlePassSeasons || [];
      const exists = currentList.some((s) => s.id === season.id);
      const nextList = exists
        ? currentList.map((s) => (s.id === season.id ? season : s))
        : [...currentList, season];
      return {
        ...prev,
        battlePassSeasons: nextList,
        activeBattlePassId: prev.activeBattlePassId || season.id,
      };
    });
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        await upsertCloudBattlePass(workspaceId, season, user);
      });
    }
    showToast('ok', `Đã lưu mùa Hộp Tiếp Tế "${season.title}".`);
  };

  const handleDeleteBattlePassSeason = (seasonId: string) => {
    commitData((prev) => {
      const currentList = prev.battlePassSeasons || [];
      if (currentList.length <= 1) return prev;
      const nextList = currentList.filter((s) => s.id !== seasonId);
      const nextActive =
        prev.activeBattlePassId === seasonId ? nextList[0].id : prev.activeBattlePassId;
      return {
        ...prev,
        battlePassSeasons: nextList,
        activeBattlePassId: nextActive,
      };
    });
    if (isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        await deleteCloudBattlePass(workspaceId, seasonId);
      });
    }
    showToast('ok', 'Đã xóa mùa Hộp Tiếp Tế.');
  };

  const handleSetActiveBattlePassSeason = (seasonId: string) => {
    commitData((prev) => {
      const nextList = (prev.battlePassSeasons || []).map((s) => ({
        ...s,
        isActive: s.id === seasonId,
      }));
      return {
        ...prev,
        battlePassSeasons: nextList,
        activeBattlePassId: seasonId,
      };
    });
    const target = (dataRef.current.battlePassSeasons || []).find((s) => s.id === seasonId);
    if (target && isDirectCloudEditor && user) {
      void runCloudWrite(async () => {
        await upsertCloudBattlePass(workspaceId, { ...target, isActive: true }, user);
      });
    }
  };

  const handleOpenAdminBattlePass = () => {
    setAdminExternalTab('battlepass');
    setActiveTab('admin');
  };

  const wallet = data.gachaState.wallet;
  const activeMeta =
    SIDEBAR_ITEMS.find((i) => i.id === activeTab) || SIDEBAR_ITEMS[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F2F4F8] text-slate-900">
      {/* HSR-Inspired Left Vertical Navigation Rail (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-slate-950 text-white border-r border-slate-800/80 justify-between sticky top-0 h-screen">
        <div>
          <div className="px-6 py-6 border-b border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('recommended')}
              className="text-left"
            >
              <span className="font-display text-2xl font-bold tracking-tight text-white block">
                Aurelle Atelier
              </span>
              <span className="text-xs text-slate-400 mt-0.5 block">
                Cửa Hàng & Gacha Trang Phục
              </span>
            </button>
          </div>

          <nav aria-label="Điều hướng chính" className="p-3 space-y-1.5 mt-2">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-left transition-all ${
                    active
                      ? 'bg-gradient-to-r from-amber-400 to-amber-300 text-slate-950 shadow-md'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      active ? 'bg-slate-950/15' : 'bg-white/8'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="block text-sm font-bold leading-tight truncate">
                        {item.label}
                      </span>
                      {item.id === 'admin' && isOwnerOrAdmin && pendingSubmissionsCount > 0 && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold shrink-0 ${
                            active
                              ? 'bg-slate-950 text-amber-300'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {pendingSubmissionsCount}
                        </span>
                      )}
                      {item.id === 'admin' &&
                        (!isOwnerOrAdmin || pendingSubmissionsCount === 0) &&
                        localPendingDiffs &&
                        localPendingDiffs.totalCount > 0 && (
                          <span className="rounded-md bg-rose-500 text-white px-1.5 py-0.5 text-[10px] font-mono font-bold shrink-0">
                            {localPendingDiffs.totalCount}
                          </span>
                        )}
                    </div>
                    <span
                      className={`block text-[11px] truncate mt-0.5 ${
                        active ? 'text-slate-800' : 'text-slate-400'
                      }`}
                    >
                      {item.sublabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Bật âm thanh gacha' : 'Tắt âm thanh gacha'}
            className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/8 hover:bg-white/12 px-4 py-2.5 text-xs font-semibold text-slate-200 transition-colors"
          >
            <span className="flex items-center gap-2">
              {muted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-300" />
              )}
              <span>Âm thanh Gacha</span>
            </span>
            <span className="text-[11px] text-slate-400">
              {muted ? 'Đang tắt' : 'Đang bật'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header + Nav */}
      <header className="lg:hidden sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800">
        <div className="px-4 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('recommended')}
            className="font-display text-lg font-bold text-white whitespace-nowrap"
          >
            Aurelle Atelier
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="p-2 rounded-lg bg-white/10 text-white"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gacha')}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 whitespace-nowrap"
            >
              Quay Gacha
            </button>
          </div>
        </div>
        <nav
          aria-label="Điều hướng di động"
          className="flex items-center gap-1 overflow-x-auto px-3 pb-2 text-xs font-semibold"
        >
          {SIDEBAR_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                activeTab === item.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/8 text-slate-300'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 'admin' && isOwnerOrAdmin && pendingSubmissionsCount > 0 && (
                <span className="rounded bg-slate-950 text-amber-300 px-1 py-0.5 text-[10px] font-mono font-bold">
                  {pendingSubmissionsCount}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Right Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Currency HUD Bar (Image 1 top-right currency capsules + section title) */}
        <div className="sticky top-0 lg:z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="hidden sm:block">
            <h1 className="font-display text-xl font-bold text-slate-900">
              {activeMeta.label}
            </h1>
          </div>

          <section
            aria-label="Ví tài nguyên"
            className="flex flex-wrap items-center gap-2.5 sm:gap-3 ml-auto"
          >
            {(
              [
                {
                  key: 'stone_normal',
                  val: wallet.stoneNormal,
                  testId: 'wallet-stone-normal',
                },
                {
                  key: 'stone_star',
                  val: wallet.stoneStar,
                  testId: 'wallet-stone-star',
                },
                {
                  key: 'ticket_limit',
                  val: wallet.ticketLimit,
                  testId: 'wallet-ticket-limit',
                },
                {
                  key: 'crystal_shards',
                  val: wallet.crystalShards ?? 0,
                  testId: 'wallet-crystal-shards',
                },
                {
                  key: 'crystal_gem',
                  val: wallet.crystalGem ?? 0,
                  testId: 'wallet-crystal-gem',
                },
              ] as const
            ).map((item) => {
              const meta = CURRENCY_META[item.key];
              return (
                <div
                  key={item.key}
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white pl-2 pr-3 py-1 shadow-xs"
                  title={meta.name}
                >
                  {item.key === 'crystal_gem' || item.key === 'crystal_shards' ? (
                    <span className="w-6 h-6 rounded-full overflow-hidden bg-slate-800/90 p-0.5 ring-1 ring-purple-400/50 shrink-0 flex items-center justify-center">
                      <CutoutImage
                        src={meta.icon}
                        alt={meta.name}
                        autoCrop
                        className="w-full h-full object-contain"
                      />
                    </span>
                  ) : (
                    <img
                      src={meta.icon}
                      alt={meta.name}
                      className="w-6 h-6 object-contain shrink-0"
                    />
                  )}
                  <span className="text-[11px] text-slate-300 hidden xl:inline">
                    {meta.shortName}
                  </span>
                  <span
                    data-testid={item.testId}
                    className="font-mono text-xs font-bold tabular-nums text-white"
                  >
                    {item.val.toLocaleString('vi-VN')}
                  </span>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() =>
                setQuickConvert({
                  open: true,
                  banner: 'limit',
                  missing: 0,
                  pendingCount: null,
                  pendingFeatured: [],
                })
              }
              aria-label="Đổi ngọc thành vé quay skin"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 hover:bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors whitespace-nowrap"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>Đổi Vé</span>
            </button>

            <button
              type="button"
              data-testid="header-cloud-share-btn"
              onClick={() => setCloudShareOpen(true)}
              aria-label="Chia sẻ và đồng bộ đám mây"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors whitespace-nowrap ${
                cloudStatus === 'ready'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {cloudStatus === 'ready' ? (
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-slate-700" />
              )}
              <span>
                {cloudStatus === 'ready'
                  ? isOwnerOrAdmin && pendingSubmissionsCount > 0
                    ? `Đám mây (${pendingSubmissionsCount} chờ)`
                    : localPendingDiffs && localPendingDiffs.totalCount > 0
                      ? `Đồng bộ (${localPendingDiffs.totalCount})`
                      : 'Đám mây'
                  : user
                    ? 'Đồng bộ'
                    : 'Chia sẻ'}
              </span>
            </button>
          </section>
        </div>

        {/* Main View Area */}
        <main
          className={`flex-1 w-full mx-auto space-y-8 ${
            activeTab === 'atlas'
              ? 'p-3 sm:p-5 max-w-[1440px]'
              : 'p-4 sm:p-7 max-w-6xl'
          }`}
        >
          {isOwnerOrAdmin &&
            cloudStatus === 'ready' &&
            pendingSubmissionsCount > 0 &&
            activeTab !== 'admin' && (
              <div
                data-testid="qtv-pending-alert-banner"
                className="rounded-2xl border-2 border-amber-300 bg-amber-50/95 px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 shadow-xs"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-slate-950">
                      Có {pendingSubmissionsCount} cập nhật từ bạn bè đang chờ bạn duyệt hiển thị
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {submissions
                        .filter((s) => s.status === 'pending')
                        .slice(0, 4)
                        .map((sub) => (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 rounded-md bg-white border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-slate-800 max-w-[240px] truncate"
                          >
                            {sub.title}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="qtv-banner-open-queue-btn"
                    onClick={() => setActiveTab('admin')}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-900"
                  >
                    Mở Hàng Chờ
                  </button>
                  <button
                    type="button"
                    data-testid="qtv-banner-approve-all-btn"
                    disabled={cloudBusy}
                    onClick={() => void handleApproveAllSubmissions()}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    {cloudBusy && cloudPushProgress
                      ? `Đang duyệt ${cloudPushProgress.done}/${cloudPushProgress.total}...`
                      : `Duyệt Tất Cả (${pendingSubmissionsCount})`}
                  </button>
                </div>
              </div>
            )}

          {activeTab === 'recommended' && (
            <div className="space-y-8">
              <NewsCarousel
                slides={data.newsSlides}
                onSlideAction={handleNewsAction}
              />
              <StoreShowcase
                skins={data.skins}
                combos={data.combos}
                wallet={wallet}
                ownedSkinIds={data.gachaState.ownedSkinIds}
                onSelectSkin={(s) => setSelectedSkin(s)}
                onBuyDirect={handleBuyDirectSkin}
                onBuyCombo={handleBuyCombo}
                onOpenGachaBanner={handleOpenGachaBanner}
              />
            </div>
          )}

          {activeTab === 'shop' && (
            <StoreShowcase
              skins={data.skins}
              combos={data.combos}
              wallet={wallet}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              onSelectSkin={(s) => setSelectedSkin(s)}
              onBuyDirect={handleBuyDirectSkin}
              onBuyCombo={handleBuyCombo}
              onOpenGachaBanner={handleOpenGachaBanner}
            />
          )}

          {activeTab === 'skins' && (
            <SkinCatalog
              skins={data.skins}
              characterProfiles={data.characters}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              initialCharacterFilter={skinCatalogCharFilter}
              onConsumeInitialCharacterFilter={() => setSkinCatalogCharFilter(null)}
              onSelectSkin={(s) => setSelectedSkin(s)}
              onOpenGachaBanner={handleOpenGachaBanner}
              onViewCharacter={handleOpenCharacterDossier}
            />
          )}

          {activeTab === 'characters' && (
            <CharacterShowcase
              characters={data.characters}
              skins={data.skins}
              weapons={data.weapons}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              selectedCharName={selectedRosterChar}
              onSelectCharName={setSelectedRosterChar}
              onSelectSkin={(s) => setSelectedSkin(s)}
              onEditInAdmin={handleEditCharacterInAdmin}
              onSaveCharacter={handleSaveCharacter}
              onViewSkinsForCharacter={handleViewSkinsForCharacter}
              onOpenWeaponInArmory={handleOpenWeaponInArmory}
              onOpenArmoryTab={() => setActiveTab('weapons')}
            />
          )}

          {activeTab === 'weapons' && (
            <WeaponShowcase
              weapons={data.weapons}
              characters={data.characters}
              selectedWeaponId={selectedWeaponId}
              onSelectWeaponId={setSelectedWeaponId}
              onViewCharacter={handleOpenCharacterDossier}
              onEditInAdmin={handleEditWeaponInAdmin}
            />
          )}

          {activeTab === 'atlas' && (
            <PlotAtlasView
              arcs={data.plotArcs || DEFAULT_PLOT_ARCS}
              nodes={data.plotNodes || DEFAULT_PLOT_NODES}
              characters={data.characters}
              onSaveArc={handleSavePlotArc}
              onDeleteArc={handleDeletePlotArc}
              onSaveNode={handleSavePlotNode}
              onDeleteNode={handleDeletePlotNode}
              onViewCharacter={handleOpenCharacterDossier}
            />
          )}

          {activeTab === 'gacha' && (
            <GachaSection
              banners={data.banners}
              activeBannerId={activeBannerId}
              onSelectBanner={setActiveBannerId}
              skins={data.skins}
              wallet={wallet}
              pity4={data.gachaState.pity4}
              pity5={data.gachaState.pity5 ?? 0}
              totalRolls={data.gachaState.totalRolls}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              claimedMilestones={data.gachaState.claimedMilestones}
              boxPurchaseCounts={data.gachaState.boxPurchaseCounts}
              onRoll={handleRoll}
              onClaimMilestone={handleClaimMilestone}
              onRedeemSkin={handleRedeemSkin}
              onRedeemBox={handleRedeemBox}
              onUseSmallItem={handleUseSmallItem}
              onOpenExchange={(kind) =>
                setQuickConvert({
                  open: true,
                  banner: kind,
                  missing: 0,
                  pendingCount: null,
                  pendingFeatured: [],
                })
              }
              onSelectSkin={(s) => setSelectedSkin(s)}
            />
          )}

          {activeTab === 'crystal' && (
            <CrystalGachaPanel
              skins={data.skins}
              characters={data.characters}
              wallet={wallet}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              crystalPity={data.gachaState.crystalPity ?? 0}
              crystalTotalRolls={data.gachaState.crystalTotalRolls ?? 0}
              crystalChestCount={data.gachaState.crystalChestCount ?? 0}
              crystalChestPicks={data.gachaState.crystalChestPicks ?? {}}
              crystalPoolSkinIds={data.gachaState.crystalPoolSkinIds ?? []}
              crystalChestCharacters={data.gachaState.crystalChestCharacters}
              crystalMaterials={data.gachaState.crystalMaterials ?? {}}
              onCrystalRoll={handleCrystalRoll}
              onOpenCrystalChest={handleOpenCrystalChest}
              onRedeemCrystalSkin={handleRedeemCrystalSkin}
              onRedeemGemWithShards={handleRedeemGemWithShards}
              onRedeemSkinWithShards={handleRedeemSkinWithShards}
              onSelectSkin={(s) => setSelectedSkin(s)}
            />
          )}

          {activeTab === 'battlepass' && (
            <BattlePassView
              seasons={battlePassSeasons}
              activeSeasonId={activeBattlePassId}
              onSelectSeason={handleSelectBattlePassSeason}
              state={battlePassState}
              wallet={wallet}
              skins={data.skins}
              weapons={data.weapons}
              characters={data.characters}
              ownedSkinIds={data.gachaState.ownedSkinIds}
              isAdmin={cloudStatus !== 'ready' || isOwnerOrAdmin}
              onUnlockSeason={handleUnlockBattlePass}
              onClaimSlot={handleClaimBattlePassSlot}
              onClaimAll={handleClaimAllBattlePass}
              onCompleteMission={handleCompleteBattlePassMission}
              onBuyLevels={handleBuyBattlePassLevels}
              onOpenOdoramentaChest={handleOpenOdoramentaChest}
              onOpenWeaponChest={handleOpenWeaponChest}
              onOpenCharacterChest={handleOpenCharacterChest}
              onOpenResourceChest={handleOpenResourceChest}
              onApplyEffectPack={handleApplyBattlePassEffect}
              onRemoveEffectPack={handleRemoveBattlePassEffect}
              onOpenSkinDetail={(s) => setSelectedSkin(s)}
              onOpenAdminBattlePass={handleOpenAdminBattlePass}
            />
          )}

          {activeTab === 'admin' && (
            <AdminPanel
              skins={data.skins}
              combos={data.combos}
              characters={data.characters}
              weapons={data.weapons}
              newsSlides={data.newsSlides}
              banners={data.banners}
              wallet={wallet}
              onAddSkin={handleAddSkin}
              onUpdateSkin={handleUpdateSkin}
              onDeleteSkin={handleDeleteSkin}
              onReorderSkins={handleReorderSkins}
              onAddCombo={handleAddCombo}
              onUpdateCombo={handleUpdateCombo}
              onDeleteCombo={handleDeleteCombo}
              onSaveCharacter={handleSaveCharacter}
              onDeleteCharacter={handleDeleteCharacter}
              onSaveWeapon={handleSaveWeapon}
              onDeleteWeapon={handleDeleteWeapon}
              onAddNewsSlide={handleAddNewsSlide}
              onUpdateNewsSlide={handleUpdateNewsSlide}
              onDeleteNewsSlide={handleDeleteNewsSlide}
              onAddBanner={handleAddBanner}
              onUpdateBanner={handleUpdateBanner}
              onDeleteBanner={handleDeleteBanner}
              onAdjustWallet={handleAdjustWallet}
              onResetAllData={handleResetAllData}
              cloudSynced={cloudStatus === 'ready'}
              cloudStatus={cloudStatus}
              cloudErrorMessage={cloudErrorMessage}
              cloudUserEmail={user?.email || null}
              isOwnerOrAdmin={isOwnerOrAdmin}
              requireApproval={requireApproval}
              cloudBusy={cloudBusy}
              cloudPushProgress={cloudPushProgress}
              workspaceId={workspaceId}
              isApprovalContributor={isApprovalContributor}
              submissions={submissions}
              localPendingDiffs={localPendingDiffs}
              onOpenCloudShare={() => setCloudShareOpen(true)}
              onRetryCloudAccess={() => setCloudProbeTick((t) => t + 1)}
              onForceRefreshQueue={handleForceRefreshFromCloud}
              onApproveSubmission={handleApproveSubmission}
              onApproveAllSubmissions={handleApproveAllSubmissions}
              onRejectSubmission={handleRejectSubmission}
              onDeleteSubmission={handleDeleteSubmission}
              onSubmitLocalDiffs={handleSubmitLocalDiffs}
              onDismissLocalDiffs={handleDismissLocalDiffs}
              externalEditCharName={adminEditCharName}
              onConsumeExternalEditChar={() => setAdminEditCharName(null)}
              externalEditWeaponId={adminEditWeaponId}
              onConsumeExternalEditWeapon={() => setAdminEditWeaponId(null)}
              crystalPoolSkinIds={data.gachaState.crystalPoolSkinIds ?? []}
              crystalChestCharacters={data.gachaState.crystalChestCharacters}
              onUpdateCrystalPool={handleUpdateCrystalPool}
              onUpdateCrystalChestCharacters={handleUpdateCrystalChestCharacters}
              battlePassSeasons={battlePassSeasons}
              activeBattlePassId={activeBattlePassId}
              onSaveBattlePassSeason={handleSaveBattlePassSeason}
              onDeleteBattlePassSeason={handleDeleteBattlePassSeason}
              onSetActiveBattlePassSeason={handleSetActiveBattlePassSeason}
              externalAdminTab={adminExternalTab}
              onConsumeExternalAdminTab={() => setAdminExternalTab(null)}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <SkinDetailModal
        skin={selectedSkin}
        characterProfile={
          selectedSkin
            ? data.characters.find(
                (c) => c.name.toLowerCase() === selectedSkin.character.toLowerCase()
              )
            : undefined
        }
        owned={
          selectedSkin
            ? data.gachaState.ownedSkinIds.includes(selectedSkin.id)
            : false
        }
        canAffordDirect={
          selectedSkin
            ? isFreeSkin(selectedSkin) ||
              getCurrencyBalance(wallet, selectedSkin.priceCurrency) >=
                selectedSkin.priceAmount
            : false
        }
        onClose={() => setSelectedSkin(null)}
        onBuyDirect={handleBuyDirectSkin}
        onOpenGachaBanner={handleOpenGachaBanner}
        onViewCharacter={handleOpenCharacterDossier}
        appliedEffectPack={
          selectedSkin
            ? (() => {
                const fxId = battlePassState.inventory.appliedEffectsBySkinId[selectedSkin.id];
                return fxId
                  ? battlePassState.inventory.effectPacks.find((fx) => fx.id === fxId) || null
                  : null;
              })()
            : null
        }
      />

      <GachaRevealModal
        summary={rollSummary}
        banner={
          activeBannerId === CRYSTAL_PERMANENT_BANNER_ID
            ? {
                id: CRYSTAL_PERMANENT_BANNER_ID,
                kind: 'limit',
                title: 'Pha Lê Crystal · Vĩnh Viễn',
                subtitle: 'Gacha Đá Quý Crystal Vĩnh Viễn',
                period: 'Vĩnh Viễn',
                heroImageUrl: CRYSTAL_FIRST_SKIN_IMAGE,
                accentFrom: '#4C1D95',
                accentTo: '#0EA5E9',
                featuredSkinIds: data.gachaState.crystalPoolSkinIds ?? [],
              }
            : data.banners.find((b) => b.id === activeBannerId) || data.banners[0]
        }
        bannerIndex={
          activeBannerId === CRYSTAL_PERMANENT_BANNER_ID
            ? 4
            : Math.max(
                0,
                data.banners.findIndex((b) => b.id === activeBannerId)
              )
        }
        featuredSkins={
          activeBannerId === CRYSTAL_PERMANENT_BANNER_ID
            ? [
                ...data.skins.filter((s) => s.specialTag === 'crystal'),
                ...resolveCrystalFourStarPoolSkins(
                  data.skins,
                  data.gachaState.crystalPoolSkinIds
                ),
              ].slice(0, 4)
            : data.skins.filter(
                (s) =>
                  s.acquisitionType === 'gacha' &&
                  (s.bannerId === activeBannerId ||
                    data.banners
                      .find((b) => b.id === activeBannerId)
                      ?.featuredSkinIds.includes(s.id))
              )
        }
        bannerTitle={
          activeBannerId === CRYSTAL_PERMANENT_BANNER_ID
            ? 'Pha Lê Crystal · Vĩnh Viễn'
            : data.banners.find((b) => b.id === activeBannerId)?.title ||
              'Ước Nguyện Ánh Sao'
        }
        onClose={() => setRollSummary(null)}
      />

      <QuickConvertModal
        open={quickConvert.open}
        wallet={wallet}
        shortfallBanner={quickConvert.banner}
        shortfallMissing={quickConvert.missing}
        pendingRollCount={quickConvert.pendingCount}
        onConvert={handleConvertCurrency}
        onClose={() =>
          setQuickConvert({
            open: false,
            banner: null,
            missing: 0,
            pendingCount: null,
            pendingFeatured: [],
          })
        }
      />

      <CloudShareModal
        open={cloudShareOpen}
        onClose={() => setCloudShareOpen(false)}
        user={user}
        authReady={authReady}
        workspaceId={workspaceId}
        cloudStatus={cloudStatus}
        cloudErrorMessage={cloudErrorMessage}
        workspaceMeta={workspaceMeta}
        invites={invites}
        isOwnerOrAdmin={isOwnerOrAdmin}
        isBusy={cloudBusy}
        pushProgress={cloudPushProgress}
        pendingApprovalCount={pendingSubmissionsCount}
        pendingByAuthor={summarizePendingSubmissionsByAuthor(submissions)}
        localPendingCount={localPendingDiffs?.totalCount || 0}
        localStats={summarizeSeedBaseline(data)}
        cloudStats={cloudSnapshotBaseline ? summarizeSeedBaseline(cloudSnapshotBaseline) : null}
        localPlotCounts={{
          arcs: (data.plotArcs || DEFAULT_PLOT_ARCS).length,
          nodes: (data.plotNodes || DEFAULT_PLOT_NODES).length,
        }}
        cloudPlotCounts={cloudPlotCounts}
        skinCount={data.skins.length}
        charCount={data.characters.length}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        onPushLocalToCloud={handlePushLocalToCloud}
        onSubmitLocalDiffs={handleSubmitLocalDiffs}
        onToggleOpenAccess={handleToggleOpenAccess}
        onToggleRequireApproval={handleToggleRequireApproval}
        onAddInvite={handleAddInvite}
        onRemoveInvite={handleRemoveInvite}
        onRetryAccess={() => setCloudProbeTick((t) => t + 1)}
        onForceRefreshCloud={handleForceRefreshFromCloud}
        onOpenAdminQueue={() => setActiveTab('admin')}
        onExportTransferFile={handleExportTransferFile}
        onImportTransferFile={handleImportTransferFile}
      />

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg border ${
            toast.type === 'ok'
              ? 'bg-slate-900 text-white border-slate-700'
              : 'bg-red-600 text-white border-red-500'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
