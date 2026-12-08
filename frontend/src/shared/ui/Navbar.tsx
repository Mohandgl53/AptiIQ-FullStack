import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/store/authStore';
import { NotificationBell } from './NotificationBell';
import { AppIcon } from './AppIcon';
import { Button } from './Button';

type NavItem = { label: string; to: string; icon: string };

export const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const initials = user?.name?.trim().split(/\s+/).map((part: string) => part[0]).join('').toUpperCase().slice(0, 2) || '?';
  const role = user?.role;
  const isTeacher = role === 'teacher';
  const navItems: NavItem[] = isTeacher
    ? [
        { label: 'Dashboard', to: '/teacher/dashboard', icon: 'dashboard' },
        { label: 'My Classes', to: '/teacher/classes', icon: 'school' },
        { label: 'Create Test', to: '/teacher/create-test', icon: 'clipboard' },
        { label: 'Students', to: '/teacher/students', icon: 'users' },
        { label: 'Test Results', to: '/teacher/test-results', icon: 'chart-bars' },
        { label: 'Notes', to: '/teacher/notes', icon: 'notes' },
        { label: 'Analytics', to: '/teacher/analytics', icon: 'chart-combined' },
      ]
    : [
        { label: 'Dashboard', to: '/dashboard', icon: 'dashboard' },
        { label: 'My Classes', to: '/my-classes', icon: 'school' },
        { label: 'Learn', to: '/subjects', icon: 'book' },
        { label: 'Tests', to: '/test', icon: 'clipboard' },
        { label: 'Progress', to: '/progress', icon: 'trending-up' },
        { label: 'Leaderboard', to: '/leaderboard', icon: 'trophy' },
        ...(role === 'admin' ? [{ label: 'Admin', to: '/admin', icon: 'shield' }] : []),
      ];

  const closeMenus = () => {
    setAccountOpen(false);
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        accountRef.current?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')?.focus();
        return;
      }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        const items = Array.from(accountRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        if (!items.length) return;
        const currentIndex = items.indexOf(document.activeElement as HTMLElement);
        const nextIndex = event.key === 'Home' ? 0
          : event.key === 'End' ? items.length - 1
          : currentIndex < 0 ? (event.key === 'ArrowDown' ? 0 : items.length - 1)
          : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        event.preventDefault();
        items[nextIndex].focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const signOut = () => {
    logout();
    closeMenus();
    navigate('/login');
  };

  const linkClass = (to: string) => `inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${location.pathname === to ? 'bg-amber-50 text-amber-900' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'}`;

  return (
    <nav aria-label="Main navigation" className="sticky top-0 z-30 border-b border-[#E5DDD0] bg-[#FEFDFB]/95 shadow-sm backdrop-blur-sm">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-5 lg:px-7">
        <div className="flex min-h-16 items-center justify-between gap-3 sm:min-h-[72px]">
          <Link to="/" onClick={closeMenus} aria-label="AptiIQ home" className="flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
            <img src="/logo.svg" alt="AptiIQ" className="h-9 w-auto sm:h-10 lg:h-11" />
          </Link>

          {isAuthenticated && (
            <div className="hidden items-center gap-1 xl:flex">
              {navItems.map((item) => (
                <Link key={item.to} to={item.to} onClick={closeMenus} className={linkClass(item.to)}>{item.label}</Link>
              ))}
            </div>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            {isAuthenticated ? (
              <>
                <NotificationBell />
                <div ref={accountRef} className="relative hidden md:block">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={accountOpen}
                    aria-controls="account-menu"
                    aria-label={`Account menu for ${user?.name || 'your account'}`}
                    onClick={() => setAccountOpen((open) => !open)}
                    className="flex min-h-[48px] items-center gap-2.5 rounded-xl px-2.5 text-left transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 sm:gap-3 sm:px-3"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-base font-bold text-amber-300 ring-2 ring-amber-200 sm:h-11 sm:w-11">
                      {user?.profilePicture ? <img src={user.profilePicture} alt="" className="h-full w-full object-cover" /> : initials}
                    </span>
                    <span className="hidden max-w-40 sm:block">
                      <span className="block truncate text-[15px] font-semibold leading-5 text-slate-900">{user?.name || 'Account'}</span>
                      <span className="block text-xs capitalize leading-4 text-slate-500">{role || 'member'}</span>
                    </span>
                    <svg aria-hidden="true" className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${accountOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {accountOpen && (
                    <div id="account-menu" role="menu" aria-label="Account" className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                      <div className="mb-1 border-b border-slate-100 px-3 py-3">
                        <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{user?.email}</p>
                      </div>
                      <Link role="menuitem" to="/profile" onClick={closeMenus} className="flex min-h-[48px] items-center gap-3 rounded-xl px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
                        <AppIcon glyph="user" size={18} /> My profile
                      </Link>
                      <button role="menuitem" type="button" onClick={signOut} className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
                        <AppIcon glyph="logout" size={18} /> Log out
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileMenuOpen}
                  onClick={() => setMobileMenuOpen((open) => !open)}
                  className="flex h-[44px] w-[44px] items-center justify-center rounded-xl text-slate-800 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 xl:hidden"
                >
                  {mobileMenuOpen ? <AppIcon glyph="circle-x" size={23} /> : <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link to="/login"><Button variant="outline" size="sm">Log in</Button></Link>
                <Link to="/register" className="hidden sm:block"><Button variant="primary" size="sm">Sign up</Button></Link>
              </div>
            )}
          </div>
        </div>

        {isAuthenticated && mobileMenuOpen && (
          <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#E5DDD0] py-3 xl:hidden">
            <div className="grid gap-1 sm:grid-cols-2">
              {navItems.map((item) => (
                <Link key={item.to} to={item.to} onClick={closeMenus} className={linkClass(item.to)}>
                  <AppIcon glyph={item.icon} size={19} />{item.label}
                </Link>
              ))}
              {!isTeacher && <>
                <Link to="/analytics" onClick={closeMenus} className={linkClass('/analytics')}><AppIcon glyph="chart-pie" size={19} />Analytics</Link>
                <Link to="/badges" onClick={closeMenus} className={linkClass('/badges')}><AppIcon glyph="award" size={19} />Badges</Link>
                <Link to="/tournaments" onClick={closeMenus} className={linkClass('/tournaments')}><AppIcon glyph="trophy" size={19} />Tournaments</Link>
              </>}
            </div>
            <div className="mt-3 border-t border-[#E5DDD0] pt-3 md:hidden">
              <div className="flex items-center gap-3 px-3 py-2">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-base font-bold text-amber-300 ring-2 ring-amber-200">
                  {user?.profilePicture ? <img src={user.profilePicture} alt="" className="h-full w-full object-cover" /> : initials}
                </span>
                <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{user?.name}</span><span className="block text-xs capitalize text-slate-500">{role}</span></span>
              </div>
              <Link to="/profile" onClick={closeMenus} className={linkClass('/profile')}><AppIcon glyph="user" size={19} />My profile</Link>
              <button type="button" onClick={signOut} className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 text-left text-[15px] font-semibold text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"><AppIcon glyph="logout" size={19} />Log out</button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
