import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  ChevronDown,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import type { Permission } from '../auth/types';

interface NavItem {
  label: string;
  to: string;
  end?: boolean;
  permission: Permission;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/dashboard',
    end: true,
    permission: 'dashboard:view',
    icon: Inbox,
  },
  {
    label: 'Departments',
    to: '/dashboard/departments',
    permission: 'departments:view_all',
    icon: LayoutGrid,
  },
  {
    label: 'Officers',
    to: '/dashboard/officers',
    permission: 'officers:manage',
    icon: Users,
  },
  {
    label: 'System',
    to: '/dashboard/system',
    permission: 'system:overview',
    icon: Activity,
  },
];

export function DashboardLayout() {
  const { user, can, logout } = useAuth();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => can(item.permission));

  function requestLogout() {
    setProfileMenuOpen(false);
    setConfirmLogoutOpen(true);
  }

  async function handleConfirmLogout() {
    setConfirmLogoutOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900 flex">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/25 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Collapsible Icon-Rail / Expanded Sidebar (Viewport-fit, non-scrollable, bottom-anchored Logout) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 h-screen overflow-hidden bg-white border-r border-slate-200/80 flex flex-col justify-between transition-all duration-200 lg:sticky lg:top-0 lg:h-screen ${
          mobileOpen ? 'translate-x-0 w-60' : '-translate-x-full w-60'
        } ${expanded ? 'lg:translate-x-0 lg:w-60' : 'lg:translate-x-0 lg:w-[74px]'}`}
      >
        <div className="p-3 space-y-4">
          {/* Top Hamburger Toggle Inside Sidebar */}
          <div className={`flex items-center ${expanded ? 'justify-between px-1' : 'justify-center'}`}>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
              aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200/80 transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden ml-auto rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Circular Logo Badge (like the ringed avatar in reference) */}
          <div className={`flex items-center ${expanded ? 'gap-3 px-1.5' : 'justify-center'}`}>
            <div className="h-10 w-10 shrink-0 rounded-full ring-2 ring-indigo-500/80 bg-white p-0.5 overflow-hidden flex items-center justify-center">
              <img
                src="/Nagar Setu Logo.png"
                alt="Nagar Setu Logo"
                className="h-full w-full rounded-full object-contain"
              />
            </div>
            {(expanded || mobileOpen) && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {user?.departmentName}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{user?.badgeId}</p>
              </div>
            )}
          </div>

          {/* Navigation Icons / Links */}
          <nav className="pt-2 space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={!expanded ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center rounded-xl transition-all ${
                      expanded || mobileOpen
                        ? 'gap-3 px-3 py-2.5 text-sm'
                        : 'justify-center h-11 w-11 mx-auto'
                    } ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-600 font-semibold ring-1 ring-indigo-200/80'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {(expanded || mobileOpen) && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Divider + Logout */}
        <div className="p-3 border-t border-slate-100 shrink-0">
          <button
            type="button"
            onClick={requestLogout}
            title={!expanded ? 'Logout' : undefined}
            className={`flex items-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer ${
              expanded || mobileOpen
                ? 'w-full gap-3 px-3 py-2.5 text-sm font-medium'
                : 'justify-center h-11 w-11 mx-auto'
            }`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {(expanded || mobileOpen) && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 shadow-xs cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          {/* Right User Profile Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white py-1.5 pl-1.5 pr-3 shadow-xs hover:border-slate-300 transition-all cursor-pointer"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                {user?.avatarInitials}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">
                  {user?.name}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight">{user?.roleLabel}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {profileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setProfileMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg z-30">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={requestLogout}
                    className="mt-1 w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 pb-10 pt-2 max-w-[1360px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {confirmLogoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
          onClick={() => setConfirmLogoutOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">Sign Out?</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Are you sure you want to log out of your{' '}
                  <span className="font-medium text-slate-700">{user?.departmentName}</span>{' '}
                  session?
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
