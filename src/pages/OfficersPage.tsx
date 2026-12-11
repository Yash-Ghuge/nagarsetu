import { useEffect, useState } from 'react';
import { AlertCircle, Database } from 'lucide-react';
import { DEPARTMENTS } from '../auth/departments';
import { dataService } from '../services/dataService';
import type { MunicipalOfficer } from '../services/types';

export function OfficersPage() {
  const [officers, setOfficers] = useState<MunicipalOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    dataService
      .fetchOfficers()
      .then((records) => {
        if (active) setOfficers(records);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Failed to load officers from Firestore.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Municipal Officers Directory</h2>
        <p className="text-sm text-slate-600 mt-1">
          Manage and monitor department officers across all municipal zones.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Officer</th>
                <th className="py-3.5 px-4 font-semibold">Department</th>
                <th className="py-3.5 px-4 font-semibold">Assigned Zone</th>
                <th className="py-3.5 px-4 font-semibold">Active Cases</th>
                <th className="py-3.5 px-4 font-semibold">Resolved (Month)</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    Loading officers from Cloud Firestore...
                  </td>
                </tr>
              ) : officers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center">
                    <div className="mx-auto max-w-md flex flex-col items-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500 mb-3">
                        <Database className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        No officers found in Firestore
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Add officer records to the <code className="font-mono">officers</code>{' '}
                        collection in Firestore to display them here.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                officers.map((officer) => {
                  const dept = DEPARTMENTS[officer.departmentId];
                  return (
                    <tr key={officer.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-4">
                        <p className="font-semibold text-slate-900">{officer.name}</p>
                        <p className="text-xs text-slate-500 font-mono">
                          {officer.badgeId} • {officer.email}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-medium ${dept.badgeClass}`}
                        >
                          {dept.name}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-700">{officer.zone}</td>
                      <td className="py-4 px-4 font-semibold text-slate-900">
                        {officer.activeCases}
                      </td>
                      <td className="py-4 px-4 font-semibold text-emerald-700">
                        {officer.resolvedThisMonth}
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          {officer.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
