import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { ComplaintStatus } from '../services/types';

const STATUS_PILL: Record<ComplaintStatus, string> = {
  Pending: 'text-amber-700 bg-amber-50 border-amber-200',
  'In Progress': 'text-sky-700 bg-sky-50 border-sky-200',
  Resolved: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Rejected: 'text-rose-700 bg-rose-50 border-rose-200',
};

const REJECTION_PRESETS = [
  'Duplicate report',
  'Insufficient or unclear evidence',
  'Outside municipal jurisdiction',
  'Issue already resolved',
];

interface ConfirmStatusModalProps {
  open: boolean;
  issueId: string;
  category: string;
  currentStatus: ComplaintStatus;
  nextStatus: ComplaintStatus;
  saving?: boolean;
  onConfirm: (rejectionReason?: string) => void;
  onCancel: () => void;
}

export function ConfirmStatusModal({
  open,
  issueId,
  category,
  currentStatus,
  nextStatus,
  saving = false,
  onConfirm,
  onCancel,
}: ConfirmStatusModalProps) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);

  const isRejecting = nextStatus === 'Rejected';
  const trimmedReason = reason.trim();
  const canSubmit = !isRejecting || trimmedReason.length > 0;

  useEffect(() => {
    if (open) {
      setReason('');
      setTouched(false);
    }
  }, [open, issueId, nextStatus]);

  if (!open) return null;

  function handleConfirmClick() {
    if (isRejecting && !trimmedReason) {
      setTouched(true);
      return;
    }
    onConfirm(isRejecting ? trimmedReason : undefined);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4 animate-[fadeIn_150ms_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isRejecting ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'
                }`}
            >
              <RefreshCw className={`h-5 w-5 ${saving ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {isRejecting ? 'Reject Issue & Provide Reason' : 'Confirm Status Update'}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-700">{issueId}</span> •{' '}
                {category}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 flex items-center justify-center gap-3">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${STATUS_PILL[currentStatus]}`}
            >
              {currentStatus}
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_PILL[nextStatus]}`}
            >
              {nextStatus}
            </span>
          </div>

          {isRejecting ? (
            <div className="space-y-2.5">
              <label
                htmlFor="rejection-reason"
                className="block text-xs font-semibold text-slate-800"
              >
                Reason for Rejection <span className="text-rose-600">*</span>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {REJECTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setReason(preset);
                      setTouched(false);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${reason === preset
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <textarea
                id="rejection-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="Explain why this complaint is being rejected"
                className={`w-full rounded-xl border bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${touched && !trimmedReason
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-500/15'
                  }`}
              />
              {touched && !trimmedReason && (
                <p className="text-[11px] text-rose-600">
                  Please enter a rejection reason before confirming.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-500">
              Are you sure you want to update this issue status? This change will be saved to
              Firestore and synced with the citizen&apos;s Android app.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !canSubmit}
              onClick={handleConfirmClick}
              className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isRejecting
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
            >
              {saving
                ? 'Updating...'
                : isRejecting
                  ? 'Confirm Rejection'
                  : 'Confirm Change'}
            </button>
          </div>
        </div>
      </div>
      );
}
