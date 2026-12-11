import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  ImageOff,
  Layers,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  User,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ALL_DEPARTMENT_IDS, DEPARTMENTS } from '../auth/departments';
import type { DepartmentId } from '../auth/types';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmStatusModal } from '../components/ConfirmStatusModal';
import { dataService } from '../services/dataService';
import type { CitizenProfile, Complaint, ComplaintStatus } from '../services/types';

const STATUS_DOT: Record<ComplaintStatus, string> = {
  Pending: 'bg-amber-500',
  'In Progress': 'bg-sky-500',
  Resolved: 'bg-emerald-500',
  Rejected: 'bg-rose-500',
};

const STATUS_BADGE: Record<ComplaintStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200/80',
  'In Progress': 'text-sky-700 bg-sky-50 border-sky-200/80',
  Resolved: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  Rejected: 'text-rose-700 bg-rose-50 border-rose-200/80',
};

const STATUS_OPTIONS: {
  value: ComplaintStatus;
  hint: string;
  dot: string;
  buttonClass: string;
}[] = [
  {
    value: 'Pending',
    hint: 'Awaiting inspection or action',
    dot: 'bg-amber-500',
    buttonClass: 'border-amber-200 bg-amber-50/90 text-amber-800 hover:bg-amber-100/80',
  },
  {
    value: 'In Progress',
    hint: 'Field team is actively working',
    dot: 'bg-sky-500',
    buttonClass: 'border-sky-200 bg-sky-50/90 text-sky-800 hover:bg-sky-100/80',
  },
  {
    value: 'Resolved',
    hint: 'Issue fixed and verified',
    dot: 'bg-emerald-500',
    buttonClass: 'border-emerald-200 bg-emerald-50/90 text-emerald-800 hover:bg-emerald-100/80',
  },
  {
    value: 'Rejected',
    hint: 'Duplicate or invalid report',
    dot: 'bg-rose-500',
    buttonClass: 'border-rose-200 bg-rose-50/90 text-rose-800 hover:bg-rose-100/80',
  },
];

export function IssueDetailPage() {
  const { docId } = useParams<{ docId: string }>();
  const navigate = useNavigate();
  const { user, can, canViewDepartmentComplaint } = useAuth();

  const [issue, setIssue] = useState<Complaint | null>(null);
  const [citizenProfile, setCitizenProfile] = useState<CitizenProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [pendingNextStatus, setPendingNextStatus] = useState<ComplaintStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const canUpdateStatus = can('complaints:update_status');
  const canAssignDepartment = can('complaints:assign_department');

  useEffect(() => {
    if (!docId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const unsubscribe = dataService.subscribeToIssue(
      docId,
      (record) => {
        setIssue(record);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err.message || 'Failed to load issue details.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [docId]);

  useEffect(() => {
    if (!issue?.userId) {
      setCitizenProfile(null);
      return;
    }
    let active = true;
    dataService.fetchCitizenProfile(issue.userId).then((profile) => {
      if (active) setCitizenProfile(profile);
    });
    return () => {
      active = false;
    };
  }, [issue?.userId]);

  function requestStatusUpdate(nextStatus: ComplaintStatus) {
    if (!issue) return;
    setStatusMenuOpen(false);
    if (nextStatus === issue.status) return;
    setPendingNextStatus(nextStatus);
  }

  async function confirmStatusUpdate(rejectionReason?: string) {
    if (!issue || !pendingNextStatus) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await dataService.updateComplaintStatus(
        issue.docId,
        pendingNextStatus,
        user?.email,
        rejectionReason
      );
      setPendingNextStatus(null);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 1800);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update status in Firestore.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDepartmentUpdate(nextDepartmentId: DepartmentId) {
    if (!issue) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await dataService.assignComplaintDepartment(issue.docId, nextDepartmentId, user?.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to reassign department in Firestore.'
      );
    } finally {
      setSaving(false);
    }
  }

  function handleCopyId(text: string) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-12 w-64 rounded-xl bg-slate-200" />
        <div className="h-20 rounded-2xl bg-white border border-slate-200/80" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-white border border-slate-200/80" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-white border border-slate-200/80" />
        </div>
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="max-w-lg mx-auto mt-12 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <p className="text-base font-semibold text-slate-900">Report not found</p>
        <p className="mt-1 text-sm text-slate-500">
          {errorMsg || 'This issue may have been removed or you do not have permission to view it.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!canViewDepartmentComplaint(issue.departmentId)) {
    return (
      <div className="max-w-lg mx-auto mt-12 rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
        <p className="mt-3 text-base font-semibold text-slate-900">Access Restricted</p>
        <p className="mt-1 text-sm text-slate-500">
          This report is assigned to {issue.departmentLabel} and cannot be accessed from your
          department account.
        </p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>
      </div>
    );
  }

  const mapsUrl =
    issue.latitude !== null && issue.longitude !== null
      ? `https://www.google.com/maps?q=${issue.latitude},${issue.longitude}`
      : null;

  const isInProgress = issue.status === 'In Progress';
  const isResolved = issue.status === 'Resolved';
  const isRejected = issue.status === 'Rejected';

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="Back to dashboard"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-xs hover:bg-slate-50 hover:text-slate-900 active:scale-[0.97] transition-all cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Issue Details
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              View, analyze and take action on the reported infrastructure issue.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canAssignDepartment && (
            <select
              value={issue.departmentId}
              disabled={saving}
              onChange={(e) => handleDepartmentUpdate(e.target.value as DepartmentId)}
              aria-label="Assign department"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs focus:border-indigo-400 focus:outline-none disabled:opacity-50 cursor-pointer"
            >
              {ALL_DEPARTMENT_IDS.map((deptId) => (
                <option key={deptId} value={deptId}>
                  {DEPARTMENTS[deptId].name}
                </option>
              ))}
            </select>
          )}

          {canUpdateStatus && (
            <div className="relative">
              <button
                type="button"
                disabled={saving}
                onClick={() => setStatusMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xs transition-all duration-200 active:scale-[0.98] cursor-pointer disabled:opacity-60 ${
                  STATUS_OPTIONS.find((o) => o.value === issue.status)?.buttonClass ??
                  'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${STATUS_DOT[issue.status]} ${
                    saving ? 'animate-ping' : ''
                  }`}
                />
                <span>{saving ? 'Updating...' : issue.status}</span>
                {savedFeedback && !saving && (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    statusMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {statusMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setStatusMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl z-30 animate-[fadeIn_150ms_ease-out]">
                    <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Change Issue Status
                    </p>
                    <div className="space-y-0.5">
                      {STATUS_OPTIONS.map((opt) => {
                        const isSelected = issue.status === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => requestStatusUpdate(opt.value)}
                            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-all duration-150 cursor-pointer ${
                              isSelected
                                ? 'bg-slate-100/90 text-slate-900'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${opt.dot}`}
                              />
                              <div>
                                <p className="text-xs font-semibold leading-tight">
                                  {opt.value}
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {opt.hint}
                                </p>
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Summary Strip Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
            <CategoryIcon departmentId={issue.departmentId} className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-slate-900">{issue.category}</h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  STATUS_BADGE[issue.status]
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[issue.status]}`} />
                {issue.status}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <span>Issue ID:</span>
              <span className="font-mono font-semibold text-indigo-600">{issue.id}</span>
              <button
                type="button"
                onClick={() => handleCopyId(issue.id)}
                title="Copy Issue ID"
                className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 lg:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 text-xs">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Reported On</p>
              <p className="font-medium text-slate-800">{issue.submittedAt}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Department</p>
              <p className="font-medium text-slate-800">{issue.departmentLabel}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
            <RefreshCw className="h-4 w-4 text-slate-400 shrink-0" />
            <div>
              <p className="text-slate-400 text-[11px]">Last Updated</p>
              <p className="font-medium text-slate-800">{issue.updatedAt || 'Not updated'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (7 cols): Evidence + Resolution Tracking */}
        <div className="lg:col-span-7 space-y-5">
          {/* Uploaded Evidence Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] space-y-3">
            {(() => {
              const mediaList =
                issue.mediaItems.length > 0
                  ? issue.mediaItems
                  : issue.mediaUrl
                  ? [{ url: issue.mediaUrl, type: issue.mediaType ?? 'image' }]
                  : [];
              const safeIndex =
                activeMediaIndex < mediaList.length ? activeMediaIndex : 0;
              const currentMedia = mediaList[safeIndex] ?? null;

              return (
                <>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white">
                      {currentMedia?.type === 'video'
                        ? 'Video Evidence'
                        : `Photo Evidence${mediaList.length > 1 ? ` (${mediaList.length})` : ''}`}
                    </span>
                    {currentMedia && currentMedia.type === 'image' && (
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        Expand
                      </button>
                    )}
                  </div>

                  {currentMedia ? (
                    <>
                      <div className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-slate-950 flex items-center justify-center max-h-[340px]">
                        {currentMedia.type === 'video' ? (
                          <video
                            src={currentMedia.url}
                            controls
                            className="max-h-[340px] w-full object-contain"
                          />
                        ) : (
                          <img
                            src={currentMedia.url}
                            alt={issue.category}
                            onClick={() => setLightboxOpen(true)}
                            className="max-h-[340px] w-full object-cover cursor-zoom-in hover:opacity-95 transition-opacity"
                          />
                        )}
                      </div>

                      {mediaList.length > 1 && (
                        <div className="flex items-center gap-2 overflow-x-auto pt-1">
                          {mediaList.map((m, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setActiveMediaIndex(idx)}
                              className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                                idx === safeIndex
                                  ? 'border-indigo-600 ring-2 ring-indigo-500/20'
                                  : 'border-slate-200 opacity-70 hover:opacity-100'
                              }`}
                            >
                              <img
                                src={m.url}
                                alt={`${issue.category} ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="py-16 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400">
                      <ImageOff className="h-7 w-7" />
                      <p className="mt-2 text-xs">
                        No photo or video was attached to this report.
                      </p>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Resolution Tracking Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-5">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              <span>Resolution Tracking</span>
            </div>

            <ol className="relative border-l-2 border-slate-200 ml-2.5 space-y-5">
              {/* Step 1: Submitted */}
              <li className="pl-6 relative">
                <span className="absolute -left-[11px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white ring-4 ring-white">
                  <Check className="h-3 w-3" />
                </span>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-slate-900">Report Submitted</p>
                  <span className="text-xs text-slate-400">{issue.submittedAt}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Issue reported and registered in the system.
                </p>
              </li>

              {/* Step 2: Department Assigned */}
              <li className="pl-6 relative">
                <span className="absolute -left-[11px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white ring-4 ring-white">
                  <Check className="h-3 w-3" />
                </span>
                <p className="text-sm font-semibold text-slate-900">
                  Assigned to {issue.departmentLabel}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {issue.hasExplicitDepartment
                    ? 'Explicitly assigned on issue record.'
                    : `Automatically routed based on category (${issue.category}).`}
                </p>
              </li>

              {/* Step 3: Inspection & Repair */}
              <li className="pl-6 relative">
                <span
                  className={`absolute -left-[11px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white ${
                    isResolved
                      ? 'bg-indigo-600 text-white'
                      : isInProgress
                      ? 'bg-sky-600 text-white'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isResolved ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Wrench className="h-2.5 w-2.5" />
                  )}
                </span>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p
                    className={`text-sm font-semibold ${
                      isInProgress || isResolved ? 'text-slate-900' : 'text-slate-500'
                    }`}
                  >
                    Inspection & Repair
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                      isResolved
                        ? STATUS_BADGE.Resolved
                        : isInProgress
                        ? STATUS_BADGE['In Progress']
                        : STATUS_BADGE.Pending
                    }`}
                  >
                    {isResolved ? 'Completed' : isInProgress ? 'In Progress' : 'Pending'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Site inspection and repair work carried out by department team.
                </p>
              </li>

              {/* Step 4: Final Resolution */}
              <li className="pl-6 relative">
                <span
                  className={`absolute -left-[11px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white ${
                    isResolved
                      ? 'bg-emerald-600 text-white'
                      : isRejected
                      ? 'bg-rose-600 text-white'
                      : 'bg-white border-2 border-slate-300 text-slate-400'
                  }`}
                >
                  {isResolved ? (
                    <Check className="h-3 w-3" />
                  ) : isRejected ? (
                    <XCircle className="h-3 w-3" />
                  ) : (
                    <Clock className="h-3 w-3" />
                  )}
                </span>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p
                    className={`text-sm font-semibold ${
                      isResolved
                        ? 'text-emerald-700'
                        : isRejected
                        ? 'text-rose-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {isResolved
                      ? 'Issue Resolved'
                      : isRejected
                      ? 'Issue Rejected'
                      : 'Final Resolution'}
                  </p>
                  {issue.updatedAt && (
                    <span className="text-xs text-slate-400">{issue.updatedAt}</span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {issue.updatedBy
                    ? `Updated by ${issue.updatedBy}`
                    : 'Status updates sync directly with the Android app.'}
                </p>
                {isRejected && issue.rejectionReason && (
                  <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs text-rose-800">
                    <span className="font-semibold">Reason: </span>
                    {issue.rejectionReason}
                  </div>
                )}
              </li>
            </ol>
          </div>
        </div>

        {/* Right Column (5 cols): Location & Map + Report Details */}
        <div className="lg:col-span-5 space-y-5">
          {/* Location & Map Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>Location & Map</span>
              </div>
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200/70 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  Open in Maps
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {issue.latitude !== null && issue.longitude !== null && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <iframe
                  title={`Map for ${issue.id}`}
                  src={`https://maps.google.com/maps?q=${issue.latitude},${issue.longitude}&z=16&output=embed`}
                  className="h-44 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}

            <div className="flex items-start gap-2 text-xs text-slate-700">
              <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <p className="leading-relaxed">{issue.location}</p>
            </div>

            <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span className="text-slate-400">Latitude: </span>
                <span className="font-mono font-medium text-slate-700">
                  {issue.latitude !== null ? `${issue.latitude.toFixed(4)}° N` : 'N/A'}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span className="text-slate-400">Longitude: </span>
                <span className="font-mono font-medium text-slate-700">
                  {issue.longitude !== null ? `${issue.longitude.toFixed(4)}° E` : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Report Details Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-indigo-600" />
              <span>Report Details</span>
            </div>

            <dl className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 grid grid-cols-3 gap-2 items-start">
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Description
                </dt>
                <dd className="col-span-2 text-slate-800 leading-relaxed">
                  {issue.description}
                </dd>
              </div>

              <div className="py-3 grid grid-cols-3 gap-2 items-start">
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Reported By
                </dt>
                <dd className="col-span-2 space-y-1.5">
                  {(citizenProfile?.name || citizenProfile?.username) && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {citizenProfile?.name && (
                        <span className="font-semibold text-slate-900">
                          {citizenProfile.name}
                        </span>
                      )}
                      {citizenProfile?.username && (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                          @{citizenProfile.username}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="flex items-center gap-1.5 text-slate-700 break-all">
                    <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                    <span>{issue.userEmail || citizenProfile?.email || 'No email'}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                    <span>
                      {issue.reporterPhone || citizenProfile?.phoneNumber || 'Not provided'}
                    </span>
                  </p>
                </dd>
              </div>

              <div className="py-2.5 grid grid-cols-3 gap-2 items-center">
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Category
                </dt>
                <dd className="col-span-2">
                  <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {issue.category}
                  </span>
                </dd>
              </div>

              <div className="py-2.5 grid grid-cols-3 gap-2 items-center">
                <dt className="text-slate-500 flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  Last Updated
                </dt>
                <dd className="col-span-2 text-slate-800">
                  {issue.updatedAt || 'Not updated yet'}
                </dd>
              </div>

              {isRejected && issue.rejectionReason && (
                <div className="py-2.5 grid grid-cols-3 gap-2 items-start">
                  <dt className="text-rose-600 font-medium flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5 shrink-0" />
                    Rejection Reason
                  </dt>
                  <dd className="col-span-2 text-rose-700 font-medium leading-relaxed">
                    {issue.rejectionReason}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (() => {
        const mediaList =
          issue.mediaItems.length > 0
            ? issue.mediaItems
            : issue.mediaUrl
            ? [{ url: issue.mediaUrl, type: issue.mediaType ?? 'image' }]
            : [];
        const current = mediaList[activeMediaIndex] ?? mediaList[0];
        if (!current || current.type !== 'image') return null;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close full image"
              className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={current.url}
              alt={issue.category}
              className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        );
      })()}

      <ConfirmStatusModal
        open={Boolean(pendingNextStatus)}
        issueId={issue.id}
        category={issue.category}
        currentStatus={issue.status}
        nextStatus={pendingNextStatus ?? issue.status}
        saving={saving}
        onConfirm={confirmStatusUpdate}
        onCancel={() => setPendingNextStatus(null)}
      />
    </div>
  );
}
