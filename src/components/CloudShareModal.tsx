import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  CheckCheck,
  Cloud,
  CloudOff,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Lock,
  LogIn,
  LogOut,
  MailPlus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  CloudSyncComparisonStats,
  PendingSubmissionAuthorSummary,
} from '../utils/cloudMerge';
import {
  buildShareableStudioUrl,
  getFirestoreQuotaUpgradeUrl,
  isDevPreviewUrl,
  isQuotaExceededError,
} from '../utils/cloudPayload';
import { CloudInviteEntry, CloudWorkspaceMeta } from '../utils/cloudSync';

export type CloudSyncStatus =
  | 'signed_out'
  | 'checking'
  | 'ready'
  | 'missing'
  | 'denied'
  | 'error';

interface CloudShareModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  workspaceId: string;
  cloudStatus: CloudSyncStatus;
  cloudErrorMessage?: string | null;
  workspaceMeta: CloudWorkspaceMeta | null;
  invites: CloudInviteEntry[];
  isOwnerOrAdmin: boolean;
  isBusy: boolean;
  pushProgress: { done: number; total: number } | null;
  pendingApprovalCount: number;
  pendingByAuthor?: PendingSubmissionAuthorSummary[];
  localPendingCount: number;
  localStats: CloudSyncComparisonStats;
  cloudStats: CloudSyncComparisonStats | null;
  localPlotCounts?: { arcs: number; nodes: number };
  cloudPlotCounts?: { arcs: number; nodes: number } | null;
  skinCount: number;
  charCount: number;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onPushLocalToCloud: () => Promise<void>;
  onSubmitLocalDiffs: () => Promise<void>;
  onToggleOpenAccess: (openEdit: boolean) => Promise<void>;
  onToggleRequireApproval: (requireApproval: boolean) => Promise<void>;
  onAddInvite: (email: string) => Promise<void>;
  onRemoveInvite: (email: string) => Promise<void>;
  onRetryAccess: () => void;
  onForceRefreshCloud?: () => Promise<void>;
  onOpenAdminQueue: () => void;
  onExportTransferFile?: () => void;
  onImportTransferFile?: (rawJson: string) => Promise<void>;
}

export const CloudShareModal: React.FC<CloudShareModalProps> = ({
  open,
  onClose,
  user,
  authReady,
  workspaceId,
  cloudStatus,
  cloudErrorMessage,
  workspaceMeta,
  invites,
  isOwnerOrAdmin,
  isBusy,
  pushProgress,
  pendingApprovalCount,
  pendingByAuthor = [],
  localPendingCount,
  localStats,
  cloudStats,
  localPlotCounts,
  cloudPlotCounts,
  skinCount,
  charCount,
  onSignIn,
  onSignOut,
  onPushLocalToCloud,
  onSubmitLocalDiffs,
  onToggleOpenAccess,
  onToggleRequireApproval,
  onAddInvite,
  onRemoveInvite,
  onRetryAccess,
  onForceRefreshCloud,
  onOpenAdminQueue,
  onExportTransferFile,
  onImportTransferFile,
}) => {
  const [inviteInput, setInviteInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [localError, setLocalError] = useState('');
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferNotice, setTransferNotice] = useState('');

  if (!open) return null;

  const isQuotaError = Boolean(
    cloudErrorMessage &&
      (isQuotaExceededError(new Error(cloudErrorMessage)) ||
        cloudErrorMessage.includes('hạn mức') ||
        cloudErrorMessage.includes('00:00 Pacific') ||
        cloudErrorMessage.includes('15:00 giờ VN'))
  );
  const firestoreUpgradeUrl = getFirestoreQuotaUpgradeUrl();

  const currentHref = typeof window !== 'undefined' ? window.location.href : '';
  const isDevOrigin = currentHref ? isDevPreviewUrl(currentHref) : false;
  const shareUrl = currentHref
    ? buildShareableStudioUrl(currentHref, workspaceId)
    : `/?studio=${encodeURIComponent(workspaceId)}`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setLocalError('Không sao chép tự động được, bạn hãy bôi đen link để copy.');
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (!inviteInput.trim()) {
      setLocalError('Vui lòng nhập Gmail bạn bè cần mời.');
      return;
    }
    try {
      await onAddInvite(inviteInput);
      setInviteInput('');
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Không thể thêm Gmail này.'
      );
    }
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportTransferFile) return;
    setLocalError('');
    setTransferNotice('');
    setTransferBusy(true);
    try {
      const rawText = await file.text();
      await onImportTransferFile(rawText);
      setTransferNotice(`Đã gộp dữ liệu từ tệp "${file.name}" vào máy này!`);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Không đọc được tệp đồng bộ Studio (.json).'
      );
    } finally {
      setTransferBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-share-title"
      data-testid="cloud-share-modal"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-700 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="cloud-share-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                Chia Sẻ & Đồng Bộ Đám Mây
              </h2>
              <p className="text-xs text-slate-500">
                Đồng bộ Skin, Nhân vật, Bond, Ảnh E6 và duyệt nội dung từ bạn bè
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại chia sẻ"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Local Snapshot Bar (Always Visible Even When Offline / Quota Exhausted) */}
          <div
            data-testid="cloud-local-summary"
            className="rounded-xl border border-slate-200 bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-200">
                Dữ liệu an toàn trên máy này
              </span>
              <span
                data-testid="cloud-studio-id-badge"
                className="rounded border border-slate-600 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-200"
              >
                Studio: {workspaceId}
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold text-amber-300">
              {localStats.skinCount} skin · {localStats.charCount} char · {localStats.weaponCount}{' '}
              Odoramenta · {localStats.e6Count} E6 · {localStats.totalBondCount} Bond
              {localPlotCounts ? ` · ${localPlotCounts.arcs} hồi · ${localPlotCounts.nodes} chương` : ''}
            </span>
          </div>

          {/* Account Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
            {!authReady ? (
              <p className="text-xs font-medium text-slate-500">
                Đang kiểm tra trạng thái đăng nhập...
              </p>
            ) : user ? (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Avatar'}
                      className="w-10 h-10 rounded-full border border-slate-200 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold shrink-0">
                      {(user.email || 'U').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {user.displayName || 'Tài khoản Google'}
                      </p>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                          isOwnerOrAdmin
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {isOwnerOrAdmin ? 'QTV Studio' : 'Cộng tác viên'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-slate-900">
                    Đăng nhập Google để bật đồng bộ
                  </p>
                  <p className="text-xs text-slate-500">
                    Nếu chưa đăng nhập, mọi thay đổi chỉ nằm trên máy cá nhân chứ không qua máy bạn bè
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="cloud-google-signin-btn"
                  onClick={() => void onSignIn()}
                  disabled={isBusy}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white shrink-0"
                >
                  <LogIn className="w-4 h-4" />
                  Đăng nhập Google
                </button>
              </>
            )}
          </div>

          {/* Sync Status & Initial Push */}
          {user && cloudStatus === 'checking' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center gap-2.5 text-xs font-medium text-slate-600">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-600" />
              Đang kết nối Studio đám mây...
            </div>
          )}

          {user && cloudStatus === 'missing' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-amber-950">
                  Studio đám mây chưa có dữ liệu
                </p>
                {isOwnerOrAdmin || workspaceId !== 'main-studio' ? (
                  <p className="text-xs text-amber-800 leading-relaxed">
                    Bạn đang có sẵn <strong>{skinCount} skin</strong> và{' '}
                    <strong>{charCount} nhân vật</strong> ({localStats.e6Count} ảnh E6 ·{' '}
                    {localStats.totalBondCount} Bond) trên máy này. Bấm nút bên dưới để
                    đẩy toàn bộ lên đám mây cho bạn bè cùng xem và gửi đề xuất.
                  </p>
                ) : (
                  <p className="text-xs text-amber-800 leading-relaxed">
                    QTV chủ Studio chưa khởi tạo kho dữ liệu trên Đám Mây. Nhờ QTV mở
                    nút Chia sẻ trên máy QTV và bấm <strong>Tạo Studio Đám Mây</strong>,
                    sau đó bạn bấm Kiểm tra lại.
                  </p>
                )}
              </div>
              {isOwnerOrAdmin || workspaceId !== 'main-studio' ? (
                <button
                  type="button"
                  data-testid="cloud-push-local-btn"
                  disabled={isBusy}
                  onClick={() => void onPushLocalToCloud()}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 px-4 py-2.5 text-xs font-bold text-slate-950"
                >
                  <Cloud className="w-4 h-4" />
                  {isBusy && pushProgress
                    ? `Đang đồng bộ ${pushProgress.done}/${pushProgress.total} mục...`
                    : isBusy
                      ? 'Đang nén ảnh & chia gói dữ liệu...'
                      : 'Tạo Studio Đám Mây & Đồng Bộ Ngay'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRetryAccess}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Kiểm tra lại
                </button>
              )}
            </div>
          )}

          {user && cloudStatus === 'denied' && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <CloudOff className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-red-900">
                    Tài khoản chưa được cấp quyền truy cập Studio này
                  </p>
                  <p className="text-xs text-red-700 leading-relaxed">
                    Gmail <strong>{user.email}</strong> chưa nằm trong danh sách mời. Hãy gửi Gmail này cho QTV chủ Studio để thêm vào (hoặc nhờ QTV bật chế độ &ldquo;Mọi bạn bè đã đăng nhập&rdquo;), rồi bấm Kiểm tra lại.
                  </p>
                  {cloudErrorMessage && (
                    <p className="text-[11px] text-red-600">{cloudErrorMessage}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={onRetryAccess}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-red-200 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Kiểm tra lại quyền
              </button>
            </div>
          )}

          {user && cloudStatus === 'error' && (
            <div
              data-testid="cloud-error-banner"
              className="rounded-xl border border-rose-300 bg-rose-50 p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <CloudOff className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="text-sm font-bold text-rose-950">
                    {isQuotaError
                      ? 'Đám Mây tạm chạm hạn mức đọc miễn phí hôm nay (429)'
                      : 'Kết nối Đám Mây tạm thời bị gián đoạn'}
                  </p>
                  <p className="text-xs text-rose-800 leading-relaxed">
                    {cloudErrorMessage ||
                      'Không thể duy trì đồng bộ thời gian thực với Đám Mây. Các thay đổi bạn vừa sửa vẫn được lưu an toàn trên trình duyệt này.'}
                  </p>
                  {isQuotaError && (
                    <p className="text-[11px] text-rose-700 leading-relaxed">
                      Hạn mức miễn phí của Firestore (50.000 lượt đọc / ngày) sẽ tự động làm mới vào{' '}
                      <strong>00:00 giờ Pacific (~15:00 giờ Việt Nam)</strong>. Trong lúc chờ, bạn hãy dùng mục{' '}
                      <strong>Chia sẻ &amp; Gộp Tệp (.json)</strong> ngay bên dưới để đồng bộ trực tiếp với bạn bè mà không bị mất Skin, E6 hay Bond.
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="cloud-retry-connect-btn"
                  onClick={onRetryAccess}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Thử kết nối lại Đám Mây
                </button>
                {isQuotaError && (
                  <a
                    href={firestoreUpgradeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white hover:bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-900"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Xem Firestore Console
                  </a>
                )}
              </div>
            </div>
          )}

          {user && cloudStatus === 'ready' && workspaceMeta && (
            <>
              {/* Active Sync Banner + Manual Resync */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600" />
                      Đang đồng bộ thời gian thực ({skinCount} skin · {charCount} char)
                    </p>
                    <p className="text-xs text-emerald-800">
                      {isOwnerOrAdmin
                        ? pendingApprovalCount > 0
                          ? `Có ${pendingApprovalCount} đề xuất từ bạn bè đang chờ bạn duyệt hiển thị.`
                          : 'Bạn là QTV: mọi chỉnh sửa xuất bản ngay cho bạn bè.'
                        : workspaceMeta.requireApproval
                          ? 'Chế độ Cộng tác viên: mục bạn thêm/sửa sẽ lưu trên máy & gửi QTV duyệt hiển thị.'
                          : 'Chế độ sửa trực tiếp: thay đổi của bạn hiển thị ngay.'}
                    </p>
                    {isOwnerOrAdmin && pendingByAuthor.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pendingByAuthor.map((entry) => (
                          <span
                            key={entry.authorName}
                            className="rounded border border-amber-300 bg-amber-100/90 px-2 py-0.5 text-[11px] font-semibold text-amber-950"
                          >
                            {entry.authorName}: {entry.total} chờ duyệt
                            {entry.charCount > 0 ? ` (${entry.charCount} char)` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {pendingApprovalCount > 0 && isOwnerOrAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdminQueue();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-bold text-slate-950"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Duyệt ({pendingApprovalCount})
                      </button>
                    )}
                    {isOwnerOrAdmin ? (
                      <>
                        {onForceRefreshCloud && (
                          <button
                            type="button"
                            data-testid="cloud-force-refresh-btn"
                            disabled={isBusy}
                            onClick={() => void onForceRefreshCloud()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-900 disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                            Tải từ Đám Mây
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="cloud-resync-local-btn"
                          disabled={isBusy}
                          onClick={() => void onPushLocalToCloud()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-900 disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          {isBusy && pushProgress
                            ? `Đang đẩy ${pushProgress.done}/${pushProgress.total}...`
                            : 'Đẩy Toàn Bộ Máy Này Lên Mây'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid="cloud-force-refresh-btn"
                        disabled={isBusy}
                        onClick={() =>
                          onForceRefreshCloud ? void onForceRefreshCloud() : onRetryAccess()
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-900 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                        Làm mới đồng bộ
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Local vs Cloud Comparison */}
                <div
                  data-testid="cloud-sync-comparison"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-emerald-200/70 text-[11px]"
                >
                  <div className="rounded-lg bg-white/80 border border-emerald-200/70 px-3 py-2">
                    <p className="font-bold text-slate-800">Trên máy này</p>
                    <p className="text-slate-600 mt-0.5">
                      {localStats.skinCount} skin · {localStats.charCount} char ·{' '}
                      {localStats.weaponCount} Odoramenta · {localStats.e6Count} E6 ·{' '}
                      {localStats.totalBondCount} Bond
                      {localPlotCounts
                        ? ` · ${localPlotCounts.arcs} hồi · ${localPlotCounts.nodes} chương`
                        : ''}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/80 border border-emerald-200/70 px-3 py-2">
                    <p className="font-bold text-slate-800">Trên Đám Mây chung</p>
                    <p className="text-slate-600 mt-0.5">
                      {cloudStats
                        ? `${cloudStats.skinCount} skin · ${cloudStats.charCount} char · ${cloudStats.weaponCount} Odoramenta · ${cloudStats.e6Count} E6 · ${cloudStats.totalBondCount} Bond${
                            cloudPlotCounts
                              ? ` · ${cloudPlotCounts.arcs} hồi · ${cloudPlotCounts.nodes} chương`
                              : ''
                          }`
                        : 'Đang tải thống kê...'}
                    </p>
                  </div>
                </div>
                {isOwnerOrAdmin &&
                  localPlotCounts &&
                  cloudPlotCounts &&
                  (localPlotCounts.arcs > cloudPlotCounts.arcs ||
                    localPlotCounts.nodes > cloudPlotCounts.nodes) && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-950 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Biên Niên trên máy này ({localPlotCounts.arcs} hồi · {localPlotCounts.nodes}{' '}
                        chương) nhiều hơn trên Đám Mây ({cloudPlotCounts.arcs} hồi ·{' '}
                        {cloudPlotCounts.nodes} chương). Bấm{' '}
                        <strong>Đẩy Toàn Bộ Máy Này Lên Mây</strong> để đồng bộ sang mọi máy khác.
                      </span>
                    </div>
                  )}
              </div>

              {cloudErrorMessage && (
                <div
                  data-testid="cloud-ready-error-alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{cloudErrorMessage}</p>
                </div>
              )}

              {/* Unsubmitted Local Diffs Recovery Banner */}
              {localPendingCount > 0 && (
                <div
                  data-testid="cloud-local-diff-banner"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <p className="text-xs font-bold text-amber-950">
                      Phát hiện {localPendingCount} mục trên máy này chưa gửi lên Đám Mây
                    </p>
                    <p className="text-[11px] text-amber-800">
                      {isOwnerOrAdmin || !workspaceMeta.requireApproval
                        ? 'Bấm để gộp và đồng bộ trực tiếp lên Đám Mây cho bạn bè cùng thấy.'
                        : 'Skin, Bond hoặc Ảnh E6 bạn đã tạo sẵn trên trình duyệt này sẽ được giữ lại và gửi lên hàng chờ QTV duyệt.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void onSubmitLocalDiffs()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-bold text-white shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isBusy && pushProgress
                      ? `Đang gửi ${pushProgress.done}/${pushProgress.total}...`
                      : isOwnerOrAdmin || !workspaceMeta.requireApproval
                        ? 'Gộp & Đồng Bộ'
                        : 'Gửi QTV Duyệt'}
                  </button>
                </div>
              )}

              {/* Collaboration Access & Moderation Controls (Owner/Admin only) */}
              {isOwnerOrAdmin && (
                <div className="rounded-xl border border-slate-200 p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Cơ Chế Duyệt Nội Dung (QTV)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid="cloud-mode-approval-required"
                      disabled={isBusy}
                      onClick={() => void onToggleRequireApproval(true)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        workspaceMeta.requireApproval
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Bạn bè up → QTV duyệt hiển thị
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          workspaceMeta.requireApproval ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        Khuyên dùng: skin, Bond, E6 bạn bè thêm vào hàng chờ để QTV bấm duyệt mới hiện chung
                      </p>
                    </button>

                    <button
                      type="button"
                      data-testid="cloud-mode-direct-edit"
                      disabled={isBusy}
                      onClick={() => void onToggleRequireApproval(false)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        !workspaceMeta.requireApproval
                          ? 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <CheckCheck className="w-3.5 h-3.5" />
                        Sửa trực tiếp không cần duyệt
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        Bạn bè có quyền chỉnh sửa sẽ đẩy thẳng thay đổi lên Studio chung ngay lập tức
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <Users className="w-4 h-4 text-amber-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Ai được phép xem & gửi nội dung vào Studio này?
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onToggleOpenAccess(false)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        !workspaceMeta.openEditForSignedIn
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Lock className="w-3.5 h-3.5" />
                        Chỉ Gmail được mời
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          !workspaceMeta.openEditForSignedIn
                            ? 'text-slate-300'
                            : 'text-slate-500'
                        }`}
                      >
                        An toàn hơn: chỉ bạn bè trong danh sách bên dưới mới xem và gửi đề xuất
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onToggleOpenAccess(true)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        workspaceMeta.openEditForSignedIn
                          ? 'border-amber-500 bg-amber-50 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <Globe className="w-3.5 h-3.5" />
                        Mọi bạn bè đã đăng nhập
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        Ai có link & đăng nhập Google đều vào xem đồng bộ và gửi đề xuất không cần mời từng người
                      </p>
                    </button>
                  </div>

                  {/* Invite specific friend Gmails */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <form onSubmit={handleInviteSubmit} className="flex items-center gap-2">
                      <input
                        type="email"
                        value={inviteInput}
                        onChange={(e) => setInviteInput(e.target.value)}
                        placeholder="Nhập Gmail bạn bè (vd: banbe@gmail.com)"
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white shrink-0"
                      >
                        <MailPlus className="w-3.5 h-3.5" />
                        Mời sửa
                      </button>
                    </form>

                    {invites.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Danh sách Gmail bạn bè đã mời ({invites.length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {invites.map((inv) => (
                            <span
                              key={inv.email}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                            >
                              {inv.email}
                              <button
                                type="button"
                                onClick={() => void onRemoveInvite(inv.email)}
                                aria-label={`Gỡ quyền ${inv.email}`}
                                className="text-slate-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p
                        className={`text-[11px] ${
                          !workspaceMeta.openEditForSignedIn
                            ? 'rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-medium text-amber-900'
                            : 'text-slate-400'
                        }`}
                      >
                        {!workspaceMeta.openEditForSignedIn
                          ? 'Chưa mời Gmail bạn bè nào. Khi đang tắt "Mọi bạn bè đã đăng nhập", bạn bè chưa được mời sẽ không thể gửi dữ liệu lên Studio này.'
                          : 'Chưa thêm Gmail bạn bè nào.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Offline File Transfer & Smart Merge (.json) */}
          <div
            data-testid="offline-file-sync-card"
            className="rounded-xl border border-amber-300/80 bg-amber-50/70 p-4 space-y-3"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-amber-950">
                Chia sẻ &amp; Gộp Dữ Liệu Qua Tệp (.json) — Dùng Ngay Khi Mất Kết Nối
              </h3>
              <p className="text-xs text-amber-900 leading-relaxed">
                Xuất toàn bộ Skin, Nhân vật, Odoramenta, Đội hình, Ảnh E6, Bond và Banner thành 1 tệp để
                gửi cho bạn bè, hoặc nhập tệp của bạn bè để <strong>gộp thông minh</strong> (không
                làm mất dữ liệu đang có trên máy).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="export-transfer-btn"
                disabled={isBusy || transferBusy || !onExportTransferFile}
                onClick={() => {
                  setLocalError('');
                  onExportTransferFile?.();
                  setTransferNotice('Đã tạo tệp đồng bộ Studio (.json) để bạn gửi cho bạn bè.');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white"
              >
                <Download className="w-3.5 h-3.5" />
                Xuất tệp Studio (.json)
              </button>

              <label
                className={`inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-white hover:bg-amber-100 px-4 py-2 text-xs font-bold text-amber-950 cursor-pointer ${
                  isBusy || transferBusy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{transferBusy ? 'Đang gộp dữ liệu...' : 'Nhập & Gộp tệp (.json)'}</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  data-testid="import-transfer-input"
                  onChange={(e) => void handleImportChange(e)}
                  className="sr-only"
                />
              </label>
            </div>
            {transferNotice && (
              <p className="text-xs font-semibold text-emerald-700">{transferNotice}</p>
            )}
          </div>

          {/* Share Link (Unified single URL guidance) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="cloud-share-url"
                className="block text-xs font-semibold text-slate-800"
              >
                1 Link Thống Nhất (Cả bạn và bạn bè dùng chung)
              </label>
              {isDevOrigin && (
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="cloud-open-unified-link-btn"
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-950"
                >
                  <ExternalLink className="w-3 h-3" />
                  Mở link dùng chung
                </a>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                id="cloud-share-url"
                data-testid="cloud-share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-700"
              />
              <button
                type="button"
                data-testid="cloud-copy-share-url-btn"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Đã chép
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Sao chép
                  </>
                )}
              </button>
            </div>
            <div className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <p>
                {isDevOrigin ? (
                  <>
                    Link <span className="font-mono">ais-dev-</span> và <span className="font-mono">ais-pre-</span> tách riêng bộ nhớ trình duyệt. Để thống nhất <strong>1 link duy nhất</strong>, hãy bấm <strong>Publish</strong> (hoặc mở chính link <span className="font-mono">ais-pre-</span> ở trên) rồi cả bạn lẫn bạn bè cùng lưu và làm việc trên đúng link đó.
                  </>
                ) : (
                  <>
                    Hãy lưu dấu trang đúng link này để cả bạn và bạn bè mở chung <strong>1 link duy nhất</strong>, tránh bị tách dữ liệu giữa bản chỉnh sửa (<span className="font-mono">ais-dev-</span>) và bản chia sẻ (<span className="font-mono">ais-pre-</span>).
                  </>
                )}
              </p>
            </div>
          </div>

          {localError && (
            <p className="text-xs font-semibold text-red-600">{localError}</p>
          )}
        </div>
      </div>
    </div>
  );
};

