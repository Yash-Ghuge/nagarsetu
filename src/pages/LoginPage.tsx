import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Droplets,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { DEMO_ACCOUNTS, type DemoAccount } from '../auth/demoCredentials';

const ACCOUNT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'demo-super-admin': ShieldCheck,
  'demo-road': HardHat,
  'demo-water': Droplets,
  'demo-electricity': Zap,
  'demo-sanitation': Trash2,
};

const ACCOUNT_BUTTON_STYLES: Record<string, string> = {
  indigo: 'border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-950',
  amber: 'border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-950',
  sky: 'border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-sky-950',
  violet: 'border-violet-200 bg-violet-50/70 hover:bg-violet-100/80 text-violet-950',
  emerald: 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-950',
};

const ACCOUNT_ICON_STYLES: Record<string, string> = {
  indigo: 'bg-indigo-600 text-white',
  amber: 'bg-amber-500 text-white',
  sky: 'bg-sky-600 text-white',
  violet: 'bg-violet-600 text-white',
  emerald: 'bg-emerald-600 text-white',
};

export function LoginPage() {
  const { isAuthenticated, isLoading, loginWithCredentials, loginWithDemoAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; field?: 'email' | 'password' | 'general' } | null>(
    null
  );
  const [showCredentialsTable, setShowCredentialsTable] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = await loginWithCredentials({ email, password });
    setSubmitting(false);

    if (!result.ok) {
      setError({ message: result.error, field: result.field });
      return;
    }

    navigate(from, { replace: true });
  }

  async function handleOneClickLogin(account: DemoAccount) {
    setError(null);
    setActiveDemoId(account.id);

    const result = await loginWithDemoAccount(account.id);
    setActiveDemoId(null);

    if (!result.ok) {
      setError({ message: result.error, field: 'general' });
      return;
    }

    navigate(from, { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Left Brand & Platform Context Panel */}
      <div className="relative lg:w-[44%] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-8 sm:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            AI-Powered Civic Infrastructure Platform
          </div>

          <div className="mt-8 flex items-center gap-3.5">
            <img
              src="/Nagar Setu Logo.png"
              alt="Nagar Setu Logo"
              className="h-12 w-12 rounded-xl object-contain bg-white p-1 shadow-lg shadow-indigo-600/20"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Nagar Setu</h1>
              <p className="text-sm text-slate-400">Municipal Authority Web Dashboard</p>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-slate-300 max-w-md">
            Centralized command center for reviewing citizen-reported urban issues, monitoring
            AI-classified complaints, assigning municipal departments, tracking SLA deadlines, and
            verifying on-ground resolution.
          </p>

          <div className="mt-8 space-y-3 max-w-md">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Role-Scoped Access Control
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                <strong className="text-slate-200">Super Admin</strong> oversees all departments,
                officers, and escalations. <strong className="text-slate-200">Department Officers</strong>{' '}
                only view and manage complaints assigned to their department.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Demo Auth Mode (Firebase-Ready)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Currently running with modular frontend demo authentication. Use one-click role
                buttons or enter demo credentials to test scoped dashboards.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-500">
          Nagar Setu Civic Governance Suite • Authority Access Only
        </p>
      </div>

      {/* Right Login & One-Click Demo Access Panel */}
      <div className="flex-1 bg-slate-50 text-slate-900 p-6 sm:p-10 lg:p-12 flex items-center justify-center">
        <div className="w-full max-w-xl space-y-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Authority Sign In
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Sign in with your municipal credentials or use one-click demo access below.
            </p>
          </div>

          {/* Standard Credential Form */}
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error.message}</span>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Official Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer@nagarsetu.gov.in"
                  className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    error?.field === 'email'
                      ? 'border-rose-400 focus:ring-rose-500/20'
                      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    error?.field === 'password'
                      ? 'border-rose-400 focus:ring-rose-500/20'
                      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || activeDemoId !== null}
              className="w-full rounded-xl bg-slate-900 py-2.5 px-4 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign In with Credentials'}
            </button>
          </form>

          {/* One-Click Demo Login Section */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-indigo-600" />
                  One-Click Demo Department Login
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Instantly sign in as any municipal role without typing credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCredentialsTable((prev) => !prev)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 shrink-0"
              >
                {showCredentialsTable ? 'Hide credentials' : 'View credentials'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((account, idx) => {
                const Icon = ACCOUNT_ICONS[account.id] ?? ShieldCheck;
                const isFirst = idx === 0;
                const isBusy = activeDemoId === account.id;

                return (
                  <button
                    key={account.id}
                    type="button"
                    disabled={submitting || activeDemoId !== null}
                    onClick={() => handleOneClickLogin(account)}
                    className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer disabled:opacity-60 ${
                      isFirst ? 'sm:col-span-2' : ''
                    } ${ACCOUNT_BUTTON_STYLES[account.accentColor]}`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg shadow-xs ${
                        ACCOUNT_ICON_STYLES[account.accentColor]
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold truncate">{account.label}</span>
                        <span className="text-[11px] font-medium opacity-75 shrink-0">
                          {isBusy ? 'Signing in...' : 'One-click →'}
                        </span>
                      </div>
                      <p className="text-xs opacity-80 truncate">{account.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {showCredentialsTable && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Predefined Demo Credentials (for manual login testing)
                </p>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 pr-3 font-medium">Role</th>
                      <th className="py-1.5 pr-3 font-medium">Email</th>
                      <th className="py-1.5 font-medium">Password</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 text-slate-700">
                    {DEMO_ACCOUNTS.map((acc) => (
                      <tr key={acc.id}>
                        <td className="py-1.5 pr-3 font-medium">{acc.label}</td>
                        <td className="py-1.5 pr-3 font-mono text-[11px]">{acc.email}</td>
                        <td className="py-1.5 font-mono text-[11px]">{acc.password}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
