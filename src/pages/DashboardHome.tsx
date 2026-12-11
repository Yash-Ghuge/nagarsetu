import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  PieChart,
  RefreshCw,
  Search,
  Video,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ALL_DEPARTMENT_IDS, DEPARTMENTS } from '../auth/departments';
import { filterComplaintsForUser } from '../auth/rbac';
import { ConfirmStatusModal } from '../components/ConfirmStatusModal';
import { auth } from '../firebase';
import { dataService } from '../services/dataService';
import type { Complaint, ComplaintStatus } from '../services/types';

const STATUS_BADGE: Record<ComplaintStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200/80',
  'In Progress': 'text-sky-700 bg-sky-50 border-sky-200/80',
  Resolved: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  Rejected: 'text-rose-700 bg-rose-50 border-rose-200/80',
};

const STATUS_DOT: Record<ComplaintStatus, string> = {
  Pending: 'bg-amber-500',
  'In Progress': 'bg-sky-500',
  Resolved: 'bg-emerald-500',
  Rejected: 'bg-rose-500',
};

const ALL_STATUSES: ComplaintStatus[] = [
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
];

export function DashboardHome() {
  const { user, can } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    docId: string;
    issueId: string;
    category: string;
    currentStatus: ComplaintStatus;
    nextStatus: ComplaintStatus;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [reloadKey, setReloadKey] = useState(0);

  const canViewAllDepartments = can('departments:view_all');
  const canUpdateStatus = can('complaints:update_status');
  const deptScope = canViewAllDepartments ? null : user?.departmentId ?? null;

  useEffect(() => {
    setLoadingData(true);
    setErrorMsg(null);

    const unsubscribe = dataService.subscribeToComplaints(
      deptScope,
      (records) => {
        setComplaints(records);
        setLoadingData(false);
        setErrorMsg(null);
      },
      (err) => {
        setErrorMsg(err.message || 'Failed to fetch issues from Cloud Firestore.');
        setLoadingData(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [deptScope, reloadKey]);

  const handleManualRetry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  const scopedComplaints = useMemo(
    () => filterComplaintsForUser(user, complaints),
    [user, complaints]
  );

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedComplaints.filter((c) => {
      if (
        canViewAllDepartments &&
        departmentFilter !== 'ALL' &&
        c.departmentId !== departmentFilter
      ) {
        return false;
      }
      if (statusFilter !== 'ALL' && c.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [scopedComplaints, canViewAllDepartments, departmentFilter, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = scopedComplaints.length;
    const pending = scopedComplaints.filter((c) => c.status === 'Pending').length;
    const inProgress = scopedComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = scopedComplaints.filter((c) => c.status === 'Resolved').length;
    const rejected = scopedComplaints.filter((c) => c.status === 'Rejected').length;
    return { total, pending, inProgress, resolved, rejected };
  }, [scopedComplaints]);

  function requestQuickStatusChange(item: Complaint, nextStatus: ComplaintStatus) {
    if (item.status === nextStatus) return;
    setPendingStatusChange({
      docId: item.docId,
      issueId: item.id,
      category: item.category,
      currentStatus: item.status,
      nextStatus,
    });
  }

  async function confirmQuickStatusChange(rejectionReason?: string) {
    if (!pendingStatusChange) return;
    const { docId, nextStatus } = pendingStatusChange;
    setUpdatingId(docId);
    setErrorMsg(null);
    try {
      await dataService.updateComplaintStatus(docId, nextStatus, user?.email, rejectionReason);
      setPendingStatusChange(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update status in Firestore.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const resolvedPct =
    stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;

  // SVG Donut Chart calculations (radius 36, circumference ~ 226.19)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = useMemo(() => {
    if (stats.total === 0) return [];
    const items = [
      { label: 'Pending', value: stats.pending, color: '#f59e0b' },
      { label: 'In Progress', value: stats.inProgress, color: '#0ea5e9' },
      { label: 'Resolved', value: stats.resolved, color: '#10b981' },
      { label: 'Rejected', value: stats.rejected, color: '#f43f5e' },
    ];
    let offset = 0;
    return items
      .filter((item) => item.value > 0)
      .map((item) => {
        const length = (item.value / stats.total) * circumference;
        const segment = {
          ...item,
          dashArray: `${length} ${circumference - length}`,
          dashOffset: -offset,
        };
        offset += length;
        return segment;
      });
  }, [stats, circumference]);

  return (
    <div className="space-y-5">
      {/* Page Title & Live Sync */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {canViewAllDepartments
              ? 'Municipal Authority Dashboard'
              : `${user?.departmentName} Dashboard`}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor, manage and resolve urban infrastructure issues efficiently.
          </p>
        </div>

        <button
          type="button"
          onClick={handleManualRetry}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${loadingData ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600" />
            <div className="space-y-1">
              <p className="font-medium">{errorMsg}</p>
              {errorMsg.toLowerCase().includes('permission') && !auth.currentUser && (
                <p className="text-xs text-rose-700">
                  Firebase Auth is not signed in. Click <strong>Logout</strong> and sign in again.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleManualRetry}
            className="self-start shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4 Soft-Tinted KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left rounded-2xl border p-4 bg-gradient-to-br from-indigo-50/70 via-white to-white transition-all cursor-pointer flex items-center gap-3.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] ${
            statusFilter === 'ALL'
              ? 'border-indigo-300 ring-2 ring-indigo-500/15'
              : 'border-slate-200/80 hover:border-indigo-200'
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100/80 text-indigo-600">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Reports</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">
              {stats.total}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Pending')}
          className={`text-left rounded-2xl border p-4 bg-gradient-to-br from-amber-50/70 via-white to-white transition-all cursor-pointer flex items-center gap-3.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] ${
            statusFilter === 'Pending'
              ? 'border-amber-300 ring-2 ring-amber-500/15'
              : 'border-slate-200/80 hover:border-amber-200'
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100/80 text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Pending</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">
              {stats.pending}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('In Progress')}
          className={`text-left rounded-2xl border p-4 bg-gradient-to-br from-sky-50/70 via-white to-white transition-all cursor-pointer flex items-center gap-3.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] ${
            statusFilter === 'In Progress'
              ? 'border-sky-300 ring-2 ring-sky-500/15'
              : 'border-slate-200/80 hover:border-sky-200'
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100/80 text-sky-600">
            <RefreshCw className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">
              {stats.inProgress}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('Resolved')}
          className={`text-left rounded-2xl border p-4 bg-gradient-to-br from-emerald-50/70 via-white to-white transition-all cursor-pointer flex items-center gap-3.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] ${
            statusFilter === 'Resolved'
              ? 'border-emerald-300 ring-2 ring-emerald-500/15'
              : 'border-slate-200/80 hover:border-emerald-200'
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Resolved</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">
              {stats.resolved}
            </p>
          </div>
        </button>
      </div>

      {/* Middle Row: Resolution Progress + Report Overview Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Resolution Progress Card */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] flex flex-col justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            <span>Resolution Progress</span>
          </div>

          <div className="my-5 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-3 rounded-full bg-indigo-50 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-500"
                  style={{ width: `${resolvedPct}%` }}
                />
              </div>
              <span className="text-xs font-semibold tabular-nums text-slate-700 shrink-0">
                {resolvedPct}% Resolved
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {stats.resolved} of {stats.total} reported issues marked as resolved.
            </p>
          </div>
        </div>

        {/* Report Overview Donut Card */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 mb-3">
            <PieChart className="h-4 w-4 text-indigo-600" />
            <span>Report Overview</span>
          </div>

          <div className="flex items-center justify-between gap-4">
            {/* SVG Donut */}
            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
              <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="12"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.label}
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-lg font-bold tabular-nums text-slate-900 leading-none">
                  {stats.total}
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">Reports</span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 space-y-1.5 text-xs">
              {[
                { label: 'Pending', value: stats.pending, dot: 'bg-amber-500' },
                { label: 'In Progress', value: stats.inProgress, dot: 'bg-sky-500' },
                { label: 'Resolved', value: stats.resolved, dot: 'bg-emerald-500' },
                { label: 'Rejected', value: stats.rejected, dot: 'bg-rose-500' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-slate-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${row.dot}`} />
                    {row.label}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Feed Card: Tabs + Search + List/Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Pill Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { key: 'ALL', label: 'All', count: stats.total },
              { key: 'Pending', label: 'Pending', count: stats.pending },
              { key: 'In Progress', label: 'In Progress', count: stats.inProgress },
              { key: 'Resolved', label: 'Resolved', count: stats.resolved },
              { key: 'Rejected', label: 'Rejected', count: stats.rejected },
            ].map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Department Select & View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by ID, location or issue..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-400 focus:outline-none transition-colors"
              />
            </div>

            {canViewAllDepartments && (
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                aria-label="Filter by department"
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Departments</option>
                {ALL_DEPARTMENT_IDS.map((deptId) => (
                  <option key={deptId} value={deptId}>
                    {DEPARTMENTS[deptId].name}
                  </option>
                ))}
              </select>
            )}

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Feed Body */}
        {loadingData ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((n) => (
              <div key={n} className="p-4 flex items-center gap-4 animate-pulse">
                <div className="h-14 w-14 rounded-xl bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-44 rounded bg-slate-200" />
                  <div className="h-3 w-3/4 rounded bg-slate-100" />
                </div>
                <div className="h-7 w-24 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <XCircle className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-800">No reports found</p>
            <p className="mt-1 text-xs text-slate-500">
              {scopedComplaints.length === 0
                ? 'No citizen complaints have been submitted to this scope yet.'
                : 'Try adjusting your search or filter criteria.'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredComplaints.map((item) => {
              const isUpdating = updatingId === item.docId;
              return (
                <div
                  key={item.docId}
                  onClick={() => navigate(`/dashboard/issues/${item.docId}`)}
                  className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-40 bg-slate-100 overflow-hidden">
                      {item.mediaUrl && item.mediaType === 'image' ? (
                        <img
                          src={item.mediaUrl}
                          alt={item.category}
                          className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : item.mediaUrl && item.mediaType === 'video' ? (
                        <div className="h-full w-full flex flex-col items-center justify-center bg-slate-900 text-slate-300">
                          <Video className="h-7 w-7" />
                          <span className="mt-1 text-xs">Video Attached</span>
                        </div>
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center text-slate-400">
                          <ImageIcon className="h-6 w-6" />
                          <span className="mt-1 text-[11px]">No media</span>
                        </div>
                      )}
                      <span
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-xs ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[item.status]}`} />
                        {item.status}
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium text-slate-500">
                          {item.id}
                        </span>
                        <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 rounded-md px-2 py-0.5">
                          {item.departmentLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900">{item.category}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 pt-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </p>
                    </div>
                  </div>

                  <div
                    className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canUpdateStatus ? (
                      <select
                        value={item.status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          requestQuickStatusChange(item, e.target.value as ComplaintStatus)
                        }
                        aria-label={`Quick status update for ${item.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none disabled:opacity-50 cursor-pointer"
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-[11px] text-slate-400">{item.submittedAt}</span>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/issues/${item.docId}`)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredComplaints.map((item) => {
              const isUpdating = updatingId === item.docId;
              return (
                <div
                  key={item.docId}
                  onClick={() => navigate(`/dashboard/issues/${item.docId}`)}
                  className="group px-4 py-3.5 hover:bg-slate-50/80 transition-colors cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  {/* Thumbnail + Info */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <div className="h-14 w-14 rounded-xl border border-slate-200/90 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.mediaUrl && item.mediaType === 'image' ? (
                        <img
                          src={item.mediaUrl}
                          alt={item.category}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : item.mediaUrl && item.mediaType === 'video' ? (
                        <Video className="h-5 w-5 text-slate-500" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-medium text-slate-500">
                          {item.id}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {item.category}
                        </span>
                        <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 rounded-md px-2 py-0.5">
                          {item.departmentLabel}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </p>
                    </div>
                  </div>

                  {/* Date + Status + Open */}
                  <div
                    className="flex items-center justify-between md:justify-end gap-3 shrink-0 pl-17 md:pl-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="hidden xl:inline-flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {item.submittedAt}
                    </span>

                    {canUpdateStatus ? (
                      <select
                        value={item.status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          requestQuickStatusChange(item, e.target.value as ComplaintStatus)
                        }
                        aria-label={`Update status for ${item.id}`}
                        className={`rounded-full border px-3 py-1 text-xs font-medium focus:outline-none disabled:opacity-50 cursor-pointer ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        {ALL_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[item.status]
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[item.status]}`} />
                        {item.status}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/issues/${item.docId}`)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-colors cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmStatusModal
        open={Boolean(pendingStatusChange)}
        issueId={pendingStatusChange?.issueId ?? ''}
        category={pendingStatusChange?.category ?? ''}
        currentStatus={pendingStatusChange?.currentStatus ?? 'Pending'}
        nextStatus={pendingStatusChange?.nextStatus ?? 'Pending'}
        saving={Boolean(updatingId)}
        onConfirm={confirmQuickStatusChange}
        onCancel={() => setPendingStatusChange(null)}
      />
    </div>
  );
}
