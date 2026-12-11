import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  MapPin,
  RefreshCw,
  Search,
  Video,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { ALL_DEPARTMENT_IDS, DEPARTMENTS } from '../auth/departments';
import type { DepartmentId } from '../auth/types';
import { ConfirmStatusModal } from '../components/ConfirmStatusModal';
import { dataService } from '../services/dataService';
import type { Complaint, ComplaintStatus } from '../services/types';

const STATUS_BADGE: Record<ComplaintStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200/80',
  'In Progress': 'text-sky-700 bg-sky-50 border-sky-200/80',
  Resolved: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  Rejected: 'text-rose-700 bg-rose-50 border-rose-200/80',
};

const ALL_STATUSES: ComplaintStatus[] = [
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
];

export function DepartmentsPage() {
  const { user, can } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    docId: string;
    issueId: string;
    category: string;
    currentStatus: ComplaintStatus;
    nextStatus: ComplaintStatus;
  } | null>(null);

  const [selectedDept, setSelectedDept] = useState<DepartmentId | 'ALL'>('road');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const canUpdateStatus = can('complaints:update_status');
  const canAssignDepartment = can('complaints:assign_department');

  useEffect(() => {
    setLoading(true);
    setErrorMsg(null);

    const unsubscribe = dataService.subscribeToComplaints(
      null,
      (records) => {
        setComplaints(records);
        setLoading(false);
        setErrorMsg(null);
      },
      (err) => {
        setErrorMsg(err.message || 'Failed to load department complaints.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const deptComplaints = useMemo(() => {
    if (selectedDept === 'ALL') return complaints;
    return complaints.filter((c) => c.departmentId === selectedDept);
  }, [complaints, selectedDept]);

  const deptStats = useMemo(() => {
    const total = deptComplaints.length;
    const pending = deptComplaints.filter((c) => c.status === 'Pending').length;
    const inProgress = deptComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = deptComplaints.filter((c) => c.status === 'Resolved').length;
    const rejected = deptComplaints.filter((c) => c.status === 'Rejected').length;
    const resolvedPct = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, pending, inProgress, resolved, rejected, resolvedPct };
  }, [deptComplaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deptComplaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    });
  }, [deptComplaints, statusFilter, searchQuery]);

  function requestStatusChange(item: Complaint, nextStatus: ComplaintStatus) {
    if (item.status === nextStatus) return;
    setPendingStatusChange({
      docId: item.docId,
      issueId: item.id,
      category: item.category,
      currentStatus: item.status,
      nextStatus,
    });
  }

  async function confirmStatusChange(rejectionReason?: string) {
    if (!pendingStatusChange) return;
    const { docId, nextStatus } = pendingStatusChange;
    setUpdatingId(docId);
    setErrorMsg(null);
    try {
      await dataService.updateComplaintStatus(docId, nextStatus, user?.email, rejectionReason);
      setPendingStatusChange(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update complaint status.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDepartmentReassign(docId: string, nextDept: DepartmentId) {
    setUpdatingId(docId);
    setErrorMsg(null);
    try {
      await dataService.assignComplaintDepartment(docId, nextDept, user?.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to reassign department.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Departments Control Center
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Select any municipal department to inspect live stats, update complaint statuses, or reassign issues.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedDept('ALL');
            setStatusFilter('ALL');
          }}
          className={`self-start sm:self-auto rounded-xl border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
            selectedDept === 'ALL'
              ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          View All Departments ({complaints.length})
        </button>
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

      {/* Interactive Department Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {ALL_DEPARTMENT_IDS.map((deptId) => {
          const dept = DEPARTMENTS[deptId];
          const items = complaints.filter((c) => c.departmentId === deptId);
          const pendingCount = items.filter((c) => c.status === 'Pending').length;
          const inProgressCount = items.filter((c) => c.status === 'In Progress').length;
          const resolvedCount = items.filter((c) => c.status === 'Resolved').length;
          const active = selectedDept === deptId;

          return (
            <button
              key={dept.id}
              type="button"
              onClick={() => {
                setSelectedDept(dept.id);
                setStatusFilter('ALL');
              }}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between bg-white shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] ${
                active
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                  : 'border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${dept.badgeClass}`}
                  >
                    {dept.shortName}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    SLA {dept.slaHours}h
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-semibold text-slate-900">{dept.name}</p>
                <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{dept.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-base font-bold tabular-nums text-slate-900">
                    {loading ? '—' : items.length}
                  </p>
                  <p className="text-[10px] text-slate-500">Total</p>
                </div>
                <div>
                  <p className="text-base font-bold tabular-nums text-amber-600">
                    {loading ? '—' : pendingCount + inProgressCount}
                  </p>
                  <p className="text-[10px] text-slate-500">Active</p>
                </div>
                <div>
                  <p className="text-base font-bold tabular-nums text-emerald-600">
                    {loading ? '—' : resolvedCount}
                  </p>
                  <p className="text-[10px] text-slate-500">Resolved</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Department Stats Strip */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {selectedDept === 'ALL'
                ? 'All Municipal Departments'
                : DEPARTMENTS[selectedDept].name}
            </p>
            <p className="text-xs text-slate-500">
              {deptStats.total} total • {deptStats.pending} pending • {deptStats.inProgress} in progress • {deptStats.resolved} resolved • {deptStats.rejected} rejected
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 lg:w-72">
          <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-300"
              style={{ width: `${deptStats.resolvedPct}%` }}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums text-slate-700 shrink-0">
            {deptStats.resolvedPct}% Resolved
          </span>
        </div>
      </div>

      {/* Department Complaints List with Full Status & Reassign Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_-3px_rgba(15,23,42,0.05)] overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { key: 'ALL', label: 'All', count: deptStats.total, icon: null },
              { key: 'Pending', label: 'Pending', count: deptStats.pending, icon: Clock },
              { key: 'In Progress', label: 'In Progress', count: deptStats.inProgress, icon: RefreshCw },
              { key: 'Resolved', label: 'Resolved', count: deptStats.resolved, icon: CheckCircle2 },
              { key: 'Rejected', label: 'Rejected', count: deptStats.rejected, icon: XCircle },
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
                    className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, category, address..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Rows */}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading department issues...
          </div>
        ) : filteredComplaints.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <p className="text-sm font-semibold text-slate-800">No complaints in this view</p>
            <p className="mt-1 text-xs text-slate-500">
              Try selecting another department or status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredComplaints.map((item) => {
              const isUpdating = updatingId === item.docId;
              return (
                <div
                  key={item.docId}
                  onClick={() => navigate(`/dashboard/issues/${item.docId}`)}
                  className="group px-4 py-3.5 hover:bg-slate-50/80 transition-colors cursor-pointer flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <div className="h-12 w-12 rounded-xl border border-slate-200/90 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.mediaUrl && item.mediaType === 'image' ? (
                        <img
                          src={item.mediaUrl}
                          alt={item.category}
                          className="h-full w-full object-cover"
                        />
                      ) : item.mediaUrl && item.mediaType === 'video' ? (
                        <Video className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-slate-400" />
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

                  {/* Admin Controls: Reassign Dept + Update Status + Open */}
                  <div
                    className="flex flex-wrap items-center gap-2.5 shrink-0 pl-15 lg:pl-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="hidden xl:inline-flex items-center gap-1 text-xs text-slate-400 mr-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {item.submittedAt}
                    </span>

                    {canAssignDepartment && (
                      <select
                        value={item.departmentId}
                        disabled={isUpdating}
                        onChange={(e) =>
                          handleDepartmentReassign(item.docId, e.target.value as DepartmentId)
                        }
                        aria-label={`Reassign department for ${item.id}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-indigo-400 focus:outline-none disabled:opacity-50 cursor-pointer"
                      >
                        {ALL_DEPARTMENT_IDS.map((dId) => (
                          <option key={dId} value={dId}>
                            {DEPARTMENTS[dId].name}
                          </option>
                        ))}
                      </select>
                    )}

                    {canUpdateStatus && (
                      <select
                        value={item.status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          requestStatusChange(item, e.target.value as ComplaintStatus)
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
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingStatusChange(null)}
      />
    </div>
  );
}
