import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Cloud,
  CloudOff,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { WorkspaceSubmission } from '../types';
import {
  summarizePendingSubmissionsByAuthor,
  UnsubmittedLocalDiffs,
} from '../utils/cloudMerge';
import { CloudSyncStatus } from './CloudShareModal';

interface ApprovalQueueSectionProps {
  cloudStatus: CloudSyncStatus;
  cloudErrorMessage?: string | null;
  cloudUserEmail: string | null;
  isOwnerOrAdmin: boolean;
  requireApproval: boolean;
  isBusy: boolean;
  pushProgress?: { done: number; total: number } | null;
  workspaceId?: string;
  submissions: WorkspaceSubmission[];
  localPendingDiffs: UnsubmittedLocalDiffs | null;
  onOpenCloudShare: () => void;
  onRetryCloudAccess?: () => void;
  onForceRefreshQueue?: () => Promise<void>;
  onApproveSubmission: (sub: WorkspaceSubmission) => Promise<void>;
  onApproveAllSubmissions: () => Promise<void>;
  onRejectSubmission: (sub: WorkspaceSubmission, note: string) => Promise<void>;
  onDeleteSubmission: (subId: string) => Promise<void>;
  onSubmitLocalDiffs: () => Promise<void>;
  onDismissLocalDiffs: () => void;
}

const ENTITY_TYPE_LABEL: Record<WorkspaceSubmission['entityType'], string> = {
  skin: 'Skin',
  character: 'Nhân vật / Bond / E6',
  weapon: 'Odoramenta',
  combo: 'Combo',
  banner: 'Banner Gacha',
  news: 'Tin tức',
};

function getSubmissionPreviewImage(sub: WorkspaceSubmission): string | null {
  const p = sub.payload || {};
  if (typeof p.imageUrl === 'string' && p.imageUrl) return p.imageUrl;
  if (typeof p.avatarUrl === 'string' && p.avatarUrl) return p.avatarUrl;
  if (typeof p.heroImageUrl === 'string' && p.heroImageUrl) return p.heroImageUrl;
  if (Array.isArray(p.elementForms)) {
    for (const rawForm of p.elementForms) {
      if (!rawForm || typeof rawForm !== 'object') continue;
      const form = rawForm as Record<string, unknown>;
      if (typeof form.avatarUrl === 'string' && form.avatarUrl) return form.avatarUrl;
      if (typeof form.e6ImageUrl === 'string' && form.e6ImageUrl) return form.e6ImageUrl;
    }
  }
  if (Array.isArray(p.duoPartners)) {
    for (const rawPartner of p.duoPartners) {
      if (!rawPartner || typeof rawPartner !== 'object') continue;
      const partner = rawPartner as Record<string, unknown>;
      if (typeof partner.avatarUrl === 'string' && partner.avatarUrl) return partner.avatarUrl;
    }
  }
  if (typeof p.e6ImageUrl === 'string' && p.e6ImageUrl) return p.e6ImageUrl;
  return null;
}

export const ApprovalQueueSection: React.FC<ApprovalQueueSectionProps> = ({
  cloudStatus,
  cloudErrorMessage,
  cloudUserEmail,
  isOwnerOrAdmin,
  requireApproval,
  isBusy,
  pushProgress = null,
  workspaceId,
  submissions,
  localPendingDiffs,
  onOpenCloudShare,
  onRetryCloudAccess,
  onForceRefreshQueue,
  onApproveSubmission,
  onApproveAllSubmissions,
  onRejectSubmission,
  onDeleteSubmission,
  onSubmitLocalDiffs,
  onDismissLocalDiffs,
}) => {
  const [filterTab, setFilterTab] = useState<'pending' | 'history'>('pending');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});

  const pendingSubs = submissions.filter((s) => s.status === 'pending');
  const historySubs = submissions.filter((s) => s.status !== 'pending');
  const authorSummaries = summarizePendingSubmissionsByAuthor(submissions);
  const rawVisibleSubs = filterTab === 'pending' ? pendingSubs : historySubs;
  const visibleSubs =
    authorFilter === 'all'
      ? rawVisibleSubs
      : rawVisibleSubs.filter(
          (s) => ((s.authorName || '').trim() || 'Cộng tác viên').toLowerCase() === authorFilter
        );

  const isLocalOnly = cloudStatus !== 'ready';

  return (
    <section
      data-testid="admin-approval-queue-section"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              cloudStatus === 'error' || cloudStatus === 'denied'
                ? 'bg-rose-100 text-rose-800'
                : isLocalOnly
                  ? 'bg-amber-100 text-amber-800'
                  : isOwnerOrAdmin
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-indigo-100 text-indigo-800'
            }`}
          >
            {isLocalOnly ? (
              <CloudOff className="w-5 h-5" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isOwnerOrAdmin
                  ? 'Hàng Chờ QTV Duyệt & Đồng Bộ'
                  : 'Gửi Đề Xuất Lên QTV Duyệt'}
              </h3>
              <span
                data-testid="admin-sync-role-badge"
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                  cloudStatus === 'error' || cloudStatus === 'denied'
                    ? 'bg-rose-100 text-rose-900'
                    : isLocalOnly
                      ? 'bg-amber-100 text-amber-900'
                      : isOwnerOrAdmin
                        ? 'bg-emerald-100 text-emerald-900'
                        : requireApproval
                          ? 'bg-indigo-100 text-indigo-900'
                          : 'bg-slate-100 text-slate-800'
                }`}
              >
                {cloudStatus === 'signed_out'
                  ? 'Lưu máy cá nhân (Chưa đăng nhập)'
                  : cloudStatus === 'missing'
                    ? 'Chưa đẩy Studio lên Đám Mây'
                    : cloudStatus === 'denied'
                      ? 'Chưa được cấp quyền Studio'
                      : cloudStatus === 'error'
                        ? 'Mất kết nối Đám Mây'
                        : cloudStatus !== 'ready'
                          ? 'Đang kết nối Đám Mây...'
                          : isOwnerOrAdmin
                            ? 'QTV · Đồng bộ trực tiếp'
                            : requireApproval
                              ? 'Cộng tác viên · Chờ QTV duyệt'
                              : 'Cộng tác viên · Sửa trực tiếp'}
              </span>
              {workspaceId && (
                <span
                  data-testid="admin-studio-id-badge"
                  className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-700"
                >
                  Studio: {workspaceId}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {cloudStatus === 'error'
                ? cloudErrorMessage ||
                  'Kết nối Đám Mây tạm bị gián đoạn. Mọi dữ liệu bạn sửa vẫn được giữ trên máy này.'
                : isLocalOnly
                  ? 'Nếu chưa kết nối Đám Mây, skin/Bond/E6 bạn thêm chỉ lưu trên trình duyệt này và chưa hiện sang máy bạn bè.'
                  : isOwnerOrAdmin
                    ? `Đang đồng bộ với ${cloudUserEmail || 'QTV'}. Bạn có thể duyệt nội dung từ bạn bè để hiển thị chung ngay.`
                    : requireApproval
                      ? `Đang kết nối (${cloudUserEmail || 'Google'}). Mọi skin, Bond, ảnh E6 bạn thêm/sửa sẽ lưu trên máy và gửi vào hàng chờ QTV duyệt.`
                      : `Đang kết nối (${cloudUserEmail || 'Google'}). Thay đổi của bạn đồng bộ trực tiếp với Studio.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cloudStatus === 'error' && onRetryCloudAccess && (
            <button
              type="button"
              onClick={onRetryCloudAccess}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-bold text-white"
            >
              Thử kết nối lại
            </button>
          )}
          {cloudStatus === 'ready' && onForceRefreshQueue && (
            <button
              type="button"
              data-testid="admin-refresh-queue-btn"
              disabled={isBusy}
              onClick={() => void onForceRefreshQueue()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-600 ${isBusy ? 'animate-spin' : ''}`} />
              Làm mới hàng chờ
            </button>
          )}
          {isOwnerOrAdmin && pendingSubs.length > 1 && cloudStatus === 'ready' && (
            <button
              type="button"
              data-testid="admin-approve-all-btn"
              disabled={isBusy}
              onClick={() => void onApproveAllSubmissions()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white"
            >
              <CheckCheck className="w-4 h-4" />
              {isBusy && pushProgress
                ? `Đang duyệt ${pushProgress.done}/${pushProgress.total}...`
                : `Duyệt Tất Cả (${pendingSubs.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCloudShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800"
          >
            <Cloud className="w-3.5 h-3.5 text-amber-600" />
            {cloudStatus === 'error'
              ? 'Kiểm tra kết nối'
              : isLocalOnly
                ? 'Đăng Nhập & Bật Đồng Bộ'
                : 'Cài Đặt Chia Sẻ'}
          </button>
        </div>
      </div>

      {/* Cloud write/sync error callout if latest push/submit failed */}
      {cloudStatus === 'ready' && cloudErrorMessage && (
        <div
          data-testid="admin-cloud-error-alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 leading-relaxed"
        >
          {cloudErrorMessage}
        </div>
      )}

      {/* Recovery Banner for Existing Unsubmitted Local Skin / Bond / E6 Items */}
      {cloudStatus === 'ready' && localPendingDiffs && localPendingDiffs.totalCount > 0 && (
        <div
          data-testid="admin-local-diff-recovery"
          className="rounded-xl border-2 border-amber-300 bg-amber-50/90 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Phát hiện {localPendingDiffs.totalCount} mục đã tạo trên máy này chưa đồng bộ Đám Mây!
              </p>
              <p className="text-xs text-amber-900">
                Bao gồm:{' '}
                {[
                  localPendingDiffs.skins.length > 0
                    ? `${localPendingDiffs.skins.length} Skin`
                    : null,
                  localPendingDiffs.characters.length > 0
                    ? `${localPendingDiffs.characters.length} Nhân vật (Bond/Ảnh E6)`
                    : null,
                  localPendingDiffs.weapons.length > 0
                    ? `${localPendingDiffs.weapons.length} Odoramenta`
                    : null,
                  localPendingDiffs.banners.length > 0
                    ? `${localPendingDiffs.banners.length} Banner`
                    : null,
                  localPendingDiffs.combos.length > 0
                    ? `${localPendingDiffs.combos.length} Combo`
                    : null,
                  localPendingDiffs.newsSlides.length > 0
                    ? `${localPendingDiffs.newsSlides.length} Tin tức`
                    : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="admin-submit-local-diffs-btn"
                disabled={isBusy}
                onClick={() => void onSubmitLocalDiffs()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white"
              >
                <Send className="w-3.5 h-3.5" />
                {isBusy && pushProgress
                  ? `Đang gửi ${pushProgress.done}/${pushProgress.total}...`
                  : isOwnerOrAdmin || !requireApproval
                    ? 'Gộp & Đồng Bộ Lên Mây'
                    : 'Gửi Tất Cả Lên QTV Duyệt'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={onDismissLocalDiffs}
                className="rounded-lg border border-amber-300 bg-white hover:bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950"
              >
                Bỏ qua
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {localPendingDiffs.skins.slice(0, 6).map((sk) => (
              <span
                key={sk.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                <img
                  src={sk.imageUrl}
                  alt=""
                  className="w-4 h-4 rounded object-contain"
                />
                Skin: {sk.name}
              </span>
            ))}
            {localPendingDiffs.characters.slice(0, 6).map((ch) => {
              const firstThumb =
                ch.avatarUrl ||
                ch.elementForms?.find((f) => Boolean(f.avatarUrl))?.avatarUrl ||
                ch.duoPartners?.find((p) => Boolean(p.avatarUrl))?.avatarUrl ||
                '';
              const formCount = ch.elementForms?.length || 0;
              const hasAnyE6 =
                Boolean(ch.e6ImageUrl) ||
                Boolean(ch.elementForms?.some((f) => Boolean(f.e6ImageUrl)));
              return (
                <span
                  key={ch.name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-medium text-slate-800"
                >
                  {firstThumb ? (
                    <img
                      src={firstThumb}
                      alt=""
                      className="w-4 h-4 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-300 text-[8px] font-bold flex items-center justify-center">
                      {ch.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  Char: {ch.name}
                  {formCount > 0 ? ` (${formCount} Form)` : ''}
                  {hasAnyE6 ? ' (E6)' : ''}
                  {ch.bonds && ch.bonds.length > 0 ? ` (${ch.bonds.length} Bond)` : ''}
                </span>
              );
            })}
            {localPendingDiffs.weapons.slice(0, 6).map((wp) => (
              <span
                key={wp.id}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-amber-200 px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                Odoramenta: {wp.name} ({wp.rarity}★)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Submissions Tabs & Cards (when connected) */}
      {cloudStatus === 'ready' && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-2.5">
            <button
              type="button"
              data-testid="queue-tab-pending"
              onClick={() => setFilterTab('pending')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                filterTab === 'pending'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Chờ QTV duyệt ({pendingSubs.length})
            </button>
            <button
              type="button"
              data-testid="queue-tab-history"
              onClick={() => setFilterTab('history')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                filterTab === 'history'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Đã xử lý ({historySubs.length})
            </button>

            {authorSummaries.length > 0 && filterTab === 'pending' && (
              <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setAuthorFilter('all')}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                    authorFilter === 'all'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Tất cả ({pendingSubs.length})
                </button>
                {authorSummaries.map((entry) => {
                  const key = entry.authorName.toLowerCase();
                  const active = authorFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`queue-author-chip-${key}`}
                      onClick={() => setAuthorFilter(active ? 'all' : key)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-100 text-amber-950'
                          : 'border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      {entry.authorName} · {entry.total} chờ duyệt
                      {entry.charCount > 0 ? ` (${entry.charCount} char)` : ''}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {visibleSubs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
              {filterTab === 'pending'
                ? isOwnerOrAdmin
                  ? 'Hiện chưa có đề xuất nào từ bạn bè đang chờ duyệt.'
                  : 'Bạn chưa có đề xuất nào đang chờ duyệt. Khi bạn thêm/sửa Skin, Bond hoặc Ảnh E6 ở bên dưới, đề xuất sẽ xuất hiện tại đây.'
                : 'Chưa có lịch sử duyệt hoặc từ chối nào.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleSubs.map((sub) => {
                const preview = getSubmissionPreviewImage(sub);
                const payloadForms =
                  sub.entityType === 'character' && Array.isArray(sub.payload?.elementForms)
                    ? (sub.payload.elementForms as Array<Record<string, unknown>>)
                    : [];
                const formCount = payloadForms.length;
                const e6Preview =
                  sub.entityType === 'character' &&
                  ((typeof sub.payload?.e6ImageUrl === 'string' && sub.payload.e6ImageUrl) ||
                    payloadForms.some((f) => typeof f?.e6ImageUrl === 'string' && f.e6ImageUrl))
                    ? true
                    : false;
                const bondCount =
                  sub.entityType === 'character' && Array.isArray(sub.payload?.bonds)
                    ? sub.payload.bonds.length
                    : 0;
                const teamCount =
                  sub.entityType === 'character' && Array.isArray(sub.payload?.recommendedTeams)
                    ? sub.payload.recommendedTeams.length
                    : 0;
                const timeStr = sub.updatedAtMs
                  ? new Date(sub.updatedAtMs).toLocaleString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit',
                    })
                  : 'Vừa gửi';

                return (
                  <div
                    key={sub.id}
                    data-testid={`submission-card-${sub.id}`}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      {preview ? (
                        <img
                          src={preview}
                          alt={sub.title}
                          className="w-14 h-14 rounded-lg border border-slate-200 bg-white object-contain shrink-0 p-0.5"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-400 text-xs shrink-0">
                          {ENTITY_TYPE_LABEL[sub.entityType]}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-900 text-white px-1.5 py-0.5 text-[10px] font-bold">
                            {ENTITY_TYPE_LABEL[sub.entityType]}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              sub.status === 'pending'
                                ? 'bg-amber-100 text-amber-900'
                                : sub.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {sub.status === 'pending'
                              ? 'Chờ duyệt'
                              : sub.status === 'approved'
                                ? 'Đã duyệt'
                                : 'Từ chối'}
                          </span>
                          {formCount > 0 && (
                            <span className="rounded bg-sky-100 text-sky-900 px-1.5 py-0.5 text-[10px] font-bold">
                              {formCount} Form Hệ
                            </span>
                          )}
                          {e6Preview && (
                            <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                              +E6
                            </span>
                          )}
                          {bondCount > 0 && (
                            <span className="rounded bg-indigo-100 text-indigo-800 px-1.5 py-0.5 text-[10px] font-semibold">
                              {bondCount} Bond
                            </span>
                          )}
                          {teamCount > 0 && (
                            <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px] font-semibold">
                              {teamCount} Đội hình
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold text-slate-900 truncate">
                          {sub.title}
                        </p>
                        {sub.summary && (
                          <p className="text-xs text-slate-600 line-clamp-2">{sub.summary}</p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          Gửi bởi <strong className="text-slate-700">{sub.authorName}</strong> ·{' '}
                          {timeStr}
                        </p>
                        {sub.reviewNote && sub.status !== 'pending' && (
                          <p className="text-[11px] text-slate-600 italic">
                            Ghi chú QTV: {sub.reviewNote}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Controls */}
                    {sub.status === 'pending' && isOwnerOrAdmin ? (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void onApproveSubmission(sub)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Duyệt & Hiển Thị
                        </button>
                        <input
                          type="text"
                          value={rejectNotes[sub.id] || ''}
                          onChange={(e) =>
                            setRejectNotes((prev) => ({
                              ...prev,
                              [sub.id]: e.target.value,
                            }))
                          }
                          placeholder="Lý do nếu từ chối..."
                          className="flex-1 min-w-[120px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void onRejectSubmission(sub, rejectNotes[sub.id] || '')
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white hover:bg-red-50 disabled:opacity-50 px-2.5 py-1.5 text-xs font-semibold text-red-700"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Từ chối
                        </button>
                      </div>
                    ) : (
                      (isOwnerOrAdmin || sub.status !== 'approved') && (
                        <div className="flex justify-end pt-1 border-t border-slate-200/70">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onDeleteSubmission(sub.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {sub.status === 'pending' ? 'Thu hồi đề xuất' : 'Xóa khỏi danh sách'}
                          </button>
                        </div>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
