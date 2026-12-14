import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../features/auth/store/authStore';
import { api } from '../../services/api';
import { QUERY_KEYS } from '../constants';
import { NotificationBell } from './NotificationBell';
import { AppIcon } from './AppIcon';
import { AvatarImage } from './AvatarImage';
import { Button } from './Button';
import { AptiIQAnimatedMenu } from './AptiIQAnimatedMenu';
import { getDashboardPath } from '../../app/utils/getDashboardPath';
import { ChevronDown, Settings as SettingsIcon } from 'lucide-react';

type NavItem = { label: string; to: string; icon: string; status?: 'In development' };

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const { data: profile, isPending: isProfilePending, isError: isProfileError } = useQuery({
    queryKey: [QUERY_KEYS.PROFILE],
    queryFn: api.profile.get,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const role = user?.role;
  // Don't flash a possibly stale login-time/Google picture while the current
  // profile is loading. The API profile is authoritative after it resolves.
  const profilePicture = profile
    ? profile.profilePictureUrl || user?.profilePicture
    : isProfileError
      ? user?.profilePicture
      : undefined;
  const isTeacher = role === 'teacher';
  const navItems: NavItem[] = isTeacher
    ? [
        { label: 'Dashboard', to: '/teacher/dashboard', icon: 'dashboard' },
        { label: 'My Classes', to: '/teacher/classes', icon: 'school' },
        { label: 'Students', to: '/teacher/students', icon: 'users' },
        { label: 'Analytics', to: '/teacher/analytics', icon: 'chart-combined' },
      ]
    : [
        { label: 'Dashboard', to: '/dashboard', icon: 'dashboard' },
        { label: 'My Classes', to: '/my-classes', icon: 'school' },
        { label: 'Learn', to: '/subjects', icon: 'book' },
        { label: 'Tests', to: '/test', icon: 'clipboard' },
        { label: 'Leaderboard', to: '/leaderboard', icon: 'leaderboard', status: 'In development' },
        { label: 'Tournaments', to: '/tournaments', icon: 'trophy', status: 'In development' },
        ...(role === 'admin' ? [{ label: 'Admin', to: '/admin', icon: 'shield' }] : []),
      ];

  const teacherToolItems: NavItem[] = [
    { label: 'Create Test', to: '/teacher/create-test', icon: 'clipboard' },
    { label: 'Test Results', to: '/teacher/test-results', icon: 'chart-combined' },
    { label: 'Grade Assignments', to: '/teacher/grade', icon: 'check' },
    { label: 'Notes & Materials', to: '/teacher/notes', icon: 'book' },
  ];

  const signOut = () => {
    logout();
    navigate('/login');
  };

  // Close the account menu on outside click or Escape.
  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const isNavActive = (to: string) =>
    location.pathname === to ||
    (to !== '/teacher/dashboard' && to !== '/dashboard' && location.pathname.startsWith(`${to}/`));

  const linkClass = (to: string) =>
    `inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 xl:px-3 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
      isNavActive(to)
        ? 'bg-amber-100/85 font-semibold text-amber-950 ring-1 ring-amber-300/80 shadow-2xs'
        : 'font-medium text-slate-700 hover:bg-amber-50/70 hover:text-slate-950'
    }`;

  const profilePath = isTeacher ? '/teacher/profile' : '/profile';

  const animatedMenuItems = isTeacher
    ? navItems
    : navItems.filter((item) => !item.status);

  const dashboardMenuItems: NavItem[] = isTeacher
    ? [
        { label: 'Overview', to: '/teacher/dashboard', icon: 'dashboard' },
        ...teacherToolItems,
      ]
    : [
        { label: 'Overview', to: '/dashboard', icon: 'dashboard' },
        { label: 'Progress', to: '/progress', icon: 'trending-up' },
        { label: 'Analytics', to: '/analytics', icon: 'chart-pie' },
        { label: 'Badges & Streaks', to: '/badges', icon: 'award' },
      ];

  return (
    <nav aria-label="Main navigation" className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FEFDFB] shadow-sm">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-7">
        <div className="flex min-h-16 items-center justify-between gap-3 sm:min-h-[72px]">
          <Link to={isAuthenticated ? getDashboardPath(role) : '/'} aria-label={isAuthenticated ? 'Go to dashboard' : 'AptiIQ home'} className="flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
            <img src="/logo.svg" alt="AptiIQ" className="h-[38px] w-auto sm:h-[46px] lg:h-[54px]" />
          </Link>

          {isAuthenticated && (
            <div className="hidden shrink-0 items-center gap-0.5 lg:flex">
              {navItems.map((item) => (
                <Link key={item.to} to={item.to} aria-label={item.status ? `${item.label}, ${item.status}` : undefined} className={linkClass(item.to)}>
                  <AppIcon glyph={item.icon} size={17} />
                  <span>{item.label}</span>
                  {item.status && <span title={item.status} aria-hidden="true" className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold leading-4 text-amber-900">In dev</span>}
                </Link>
              ))}
            </div>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <>
                <NotificationBell />
                <div ref={accountRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountOpen((open) => !open)}
                    aria-haspopup="menu"
                    aria-expanded={accountOpen}
                    aria-label="Account menu"
                    className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-1.5 text-left transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-50 text-amber-800 ring-2 ring-amber-200 sm:h-11 sm:w-11">
                      {isProfilePending && !profile ? <span aria-hidden="true" className="h-full w-full animate-pulse rounded-full bg-amber-100" /> : <AvatarImage src={profilePicture} />}
                    </span>
                    <span className="hidden max-w-40 xl:block">
                      <span className="block truncate text-[15px] font-semibold leading-5 text-slate-900">{user?.name || 'Account'}</span>
                      <span className="block text-xs capitalize leading-4 text-slate-500">{role || 'member'}</span>
                    </span>
                    <ChevronDown size={15} className={`hidden shrink-0 text-slate-500 transition-transform sm:block ${accountOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      aria-label="Account"
                      className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-[0_18px_40px_rgba(15,23,42,0.16)]"
                    >
                      <div className="flex items-center gap-3 border-b border-[#E5DDD0]/70 bg-amber-50/50 px-4 py-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-50 text-amber-800 ring-2 ring-amber-200">
                          <AvatarImage src={profilePicture} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-900">{profile?.name || user?.name || 'Account'}</span>
                          <span className="block truncate text-xs text-slate-500">{profile?.email || user?.email || ''}</span>
                        </span>
                      </div>
                      <div className="p-1.5">
                        <Link
                          to={profilePath}
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                        >
                          <AppIcon glyph="user" size={17} /> Profile
                        </Link>
                        <Link
                          to="/settings"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-amber-50 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                        >
                          <SettingsIcon size={17} className="text-slate-600" /> Settings
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAccountOpen(false);
                            signOut();
                          }}
                          className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-[#E5DDD0]/70 px-3 py-2 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                        >
                          <AppIcon glyph="logout" size={17} className="!text-rose-700" /> Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="lg:hidden">
                  <AptiIQAnimatedMenu
                    items={animatedMenuItems}
                    dashboardItems={dashboardMenuItems}
                    isTeacher={isTeacher}
                    userName={user?.name}
                    roleLabel={role}
                    profilePath={profilePath}
                    onSignOut={signOut}
                  />
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link to="/login"><Button variant="outline" size="sm">Log in</Button></Link>
                <Link to="/register" className="hidden sm:block"><Button variant="primary" size="sm">Sign up</Button></Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
