import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Construction,
  Download,
  Droplets,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Shield,
  Trash2,
  Zap,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { DEMO_ACCOUNTS } from '../auth/demoCredentials';

const ROLE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'demo-super-admin': Shield,
  'demo-road': Construction,
  'demo-water': Droplets,
  'demo-electricity': Zap,
  'demo-sanitation': Trash2,
};

const ROLE_SHORT_NAMES: Record<string, string> = {
  'demo-super-admin': 'Super Admin',
  'demo-road': 'Road Dept.',
  'demo-water': 'Water Dept.',
  'demo-electricity': 'Electricity Dept.',
  'demo-sanitation': 'Sanitation Dept.',
};

export function LoginPage() {
  const { isAuthenticated, isLoading, loginWithCredentials, loginWithDemoAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [selectedDemoId, setSelectedDemoId] = useState<string>(DEMO_ACCOUNTS[0].id);
  const [loginMode, setLoginMode] = useState<'quick' | 'credentials'>('quick');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCredentialsTable, setShowCredentialsTable] = useState(false);
  const [error, setError] = useState<{
    message: string;
    field?: 'email' | 'password' | 'general';
  } | null>(null);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleOneClickLogin() {
    setError(null);
    setSubmitting(true);

    const result = await loginWithDemoAccount(selectedDemoId);
    setSubmitting(false);

    if (!result.ok) {
      setError({ message: result.error, field: 'general' });
      return;
    }

    navigate(from, { replace: true });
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

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col lg:flex-row">
      {/* Left Light Brand Panel */}
      <div className="relative lg:w-[44%] bg-gradient-to-b from-[#f5f3ff] via-[#f8f8fc] to-[#ede9fe]/80 px-8 py-12 sm:px-14 flex flex-col items-center justify-center text-center overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200/70">
        <div className="relative z-10 max-w-md mx-auto flex flex-col items-center">
          {/* Very Big Centered Logo */}
          <img
            src="/Nagar Setu Logo.png"
            alt="Nagar Setu Logo"
            className="h-32 w-32 sm:h-40 sm:w-40 rounded-3xl object-contain bg-white p-3 shadow-md border border-indigo-100"
          />

          <div className="mt-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Nagar Setu
            </h1>
            <p className="mt-1 text-xs sm:text-sm font-medium text-indigo-600">
              Municipal Authority Portal
            </p>
          </div>

          <h2 className="mt-6 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug">
            Civic Infrastructure Management
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-500 max-w-sm">
            A unified platform to report, track and resolve urban infrastructure issues.
          </p>

          <a
            href="https://github.com/Yash-Ghuge/Nagar-Setu-Android/releases/latest/download/nagar-setu.apk"
            download="nagar-setu.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex items-center gap-2 rounded-xl border border-indigo-200/90 bg-white/90 px-4 py-2.5 text-xs font-semibold text-indigo-700 shadow-xs hover:bg-white hover:border-indigo-300 active:scale-[0.99] transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Citizen App (APK)</span>
          </a>
        </div>

        {/* Subtle Minimal Skyline Accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 140"
          className="pointer-events-none hidden lg:block absolute bottom-0 left-0 w-full text-indigo-200/55"
          fill="currentColor"
        >
          <path d="M0 140V112C85 96 165 92 245 102C340 114 450 96 600 84V140H0Z" />
          <rect x="64" y="64" width="32" height="58" rx="2" opacity="0.55" />
          <rect x="112" y="42" width="44" height="80" rx="2" opacity="0.7" />
          <rect x="168" y="56" width="30" height="66" rx="2" opacity="0.5" />
          <rect x="216" y="72" width="38" height="50" rx="2" opacity="0.45" />
          <rect x="278" y="48" width="28" height="74" rx="2" opacity="0.55" />
          <circle cx="46" cy="96" r="14" opacity="0.45" />
          <circle cx="330" cy="96" r="16" opacity="0.45" />
        </svg>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 bg-white px-6 py-12 sm:px-12 flex items-center justify-center">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Authority Sign In
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {loginMode === 'quick'
                ? 'Select your role to access the dashboard'
                : 'Enter your official municipal credentials'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error.message}</span>
            </div>
          )}

          {loginMode === 'quick' ? (
            <div className="space-y-5 animate-[fadeIn_150ms_ease-out]">
              {/* 2-Column Role Selector Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = ROLE_ICONS[account.id] ?? Shield;
                  const isSelected = selectedDemoId === account.id;
                  const label = ROLE_SHORT_NAMES[account.id] ?? account.label;

                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => {
                        setSelectedDemoId(account.id);
                        setError(null);
                      }}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'border-indigo-400 bg-indigo-50/70 text-slate-900 shadow-xs ring-1 ring-indigo-500/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-indigo-600' : 'text-indigo-500/80'
                        }`}
                      />
                      <span className="text-sm font-semibold truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Primary One-Click Login Button */}
              <button
                type="button"
                disabled={submitting}
                onClick={handleOneClickLogin}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-700 py-3 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>{submitting ? 'Signing in...' : 'One-Click Login'}</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink text-xs text-slate-400">or</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              {/* Normal Login & Password Button */}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setLoginMode('credentials');
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer"
              >
                <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                <span>Sign in with Email &amp; Password</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleFormSubmit}
              noValidate
              className="space-y-4 animate-[fadeIn_150ms_ease-out]"
            >
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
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
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700">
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
                        : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/15'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-700 py-3 px-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-800 active:scale-[0.99] disabled:opacity-60 transition-all cursor-pointer"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setLoginMode('quick');
                  }}
                  className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  ← Back to One-Click Role Login
                </button>
                <button
                  type="button"
                  onClick={() => setShowCredentialsTable((prev) => !prev)}
                  className="font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  {showCredentialsTable ? 'Hide demo credentials' : 'Demo credentials'}
                </button>
              </div>

              {showCredentialsTable && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">Role</th>
                        <th className="py-1.5 pr-2 font-medium">Email</th>
                        <th className="py-1.5 font-medium">Password</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 text-slate-700">
                      {DEMO_ACCOUNTS.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-1.5 pr-2 font-medium">{acc.shortLabel}</td>
                          <td className="py-1.5 pr-2 font-mono text-[11px]">{acc.email}</td>
                          <td className="py-1.5 font-mono text-[11px]">{acc.password}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
