import { useAuth } from '../auth/AuthContext';
import { ROLE_PERMISSIONS } from '../auth/rbac';

export function SystemOverviewPage() {
  const { session } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">System Overview & Auth Status</h2>
        <p className="text-sm text-slate-600 mt-1">
          Centralized platform configuration, active authentication adapter, and RBAC matrix.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Authentication Provider
          </p>
          <p className="text-lg font-bold text-slate-900">
            Modular Demo Auth ({session?.provider})
          </p>
          <p className="text-sm text-slate-600">
            Preserves one-click department login while Cloud Firestore handles live complaint
            records from <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">nagar-setu-abeae</code>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Cloud Firestore Sync
          </p>
          <p className="text-lg font-bold text-slate-900">Connected (Live Complaints Feed)</p>
          <p className="text-sm text-slate-600">
            Real-time <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">onSnapshot</code>{' '}
            sync on <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">issues</code>{' '}
            with department-level Firestore Security Rules in <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">firestore.rules</code>.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900 mb-3">
          Centralized Role-Permission Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(ROLE_PERMISSIONS).map(([role, permissions]) => (
            <div key={role} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-900 mb-2 font-mono">{role}</p>
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
