import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, LogOut, Sparkles, X } from 'lucide-react';
import { AppIcon } from './AppIcon';
import './AptiIQAnimatedMenu.css';

gsap.registerPlugin(useGSAP);

export interface AnimatedMenuItem {
  label: string;
  to: string;
  icon: string;
  status?: string;
}

interface AptiIQAnimatedMenuProps {
  items: AnimatedMenuItem[];
  dashboardItems?: AnimatedMenuItem[];
  isTeacher: boolean;
  userName?: string;
  roleLabel?: string;
  profilePath: string;
  onSignOut: () => void;
}

export const AptiIQAnimatedMenu = ({
  items,
  dashboardItems = [],
  isTeacher,
  userName,
  roleLabel,
  profilePath,
  onSignOut,
}: AptiIQAnimatedMenuProps) => {
  const location = useLocation();
  const rootRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const enterEndTimeRef = useRef<number>(0);

  const [isOpen, setIsOpen] = useState(false);

  const dashboardRoutes = isTeacher
    ? ['/teacher/dashboard', '/teacher/create-test', '/teacher/test-results', '/teacher/grade', '/teacher/notes']
    : ['/dashboard', '/progress', '/analytics', '/badges'];
  const showDashboardCard =
    dashboardItems.length > 0 &&
    dashboardRoutes.some((route) => location.pathname === route || location.pathname.startsWith(`${route}/`));

  useGSAP(
    () => {
      const overlayEl = overlayRef.current;
      if (!overlayEl) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(overlayEl, { visibility: 'hidden', pointerEvents: 'none' });
        gsap.set('.aqnav-bg', { opacity: 0 });
        gsap.set('.aqnav-footer', { opacity: 0, y: 8 });
        gsap.set('.aqnav-panel', { x: '108%', y: 0, rotation: 0 });

        const tl = gsap
          .timeline({ paused: true })
          .set(overlayEl, { visibility: 'visible', pointerEvents: 'auto' })

          // ═══ ENTER ═══
          .to(
            '.aqnav-bg',
            {
              opacity: 1,
              duration: 0.35,
              ease: 'power2.out',
              easeReverse: 'power4.out',
            } as gsap.TweenVars,
            0,
          )
          .fromTo(
            '.aqnav-panel',
            { x: '108%', y: 0, rotation: 0 },
            {
              x: '0%',
              y: 0,
              duration: 0.55,
              ease: 'back.out(1.1)',
              easeReverse: 'power3.in',
              stagger: 0.08,
            } as gsap.TweenVars,
            0,
          )
          .fromTo(
            '.aqnav-item',
            { opacity: 0, x: -16 },
            {
              opacity: 1,
              x: 0,
              duration: 0.75,
              ease: 'expo.out',
              easeReverse: 'power3.in',
              stagger: 0.03,
            } as gsap.TweenVars,
            0.08,
          )
          .fromTo(
            '.aqnav-bar-top',
            { attr: { x1: 3, y1: 6.5, x2: 17, y2: 6.5 } },
            {
              attr: { x1: 5, y1: 5, x2: 15, y2: 15 },
              duration: 0.3,
              ease: 'back.out(1.4)',
              easeReverse: 'power3.out',
            } as gsap.TweenVars,
            0.05,
          )
          .fromTo('.aqnav-bar-mid', { opacity: 1 }, { opacity: 0, duration: 0.15 }, 0.05)
          .fromTo(
            '.aqnav-bar-bot',
            { attr: { x1: 3, y1: 13.5, x2: 17, y2: 13.5 } },
            {
              attr: { x1: 15, y1: 5, x2: 5, y2: 15 },
              duration: 0.3,
              ease: 'back.out(1.4)',
              easeReverse: 'power3.out',
            } as gsap.TweenVars,
            0.05,
          )
          .to(
            '.aqnav-footer',
            {
              opacity: 1,
              y: 0,
              duration: 0.25,
              ease: 'power3.out',
              easeReverse: 'power4.out',
            } as gsap.TweenVars,
            0.28,
          )

          // ═══ PAUSE ═══
          .addPause();

        enterEndTimeRef.current = tl.duration();

        // ═══ EXIT — panels drop with gentle rotation, bottom card first ═══
        tl.to('.aqnav-bar-mid', { opacity: 1, duration: 0.2 })
          .to(
            '.aqnav-bar-top',
            { attr: { x1: 3, y1: 6.5, x2: 17, y2: 6.5 }, duration: 0.2, ease: 'power3.in' },
            '<',
          )
          .to(
            '.aqnav-bar-bot',
            { attr: { x1: 3, y1: 13.5, x2: 17, y2: 13.5 }, duration: 0.2, ease: 'power3.in' },
            '<',
          )
          .to(
            '.aqnav-panel',
            {
              y: '110vh',
              rotation: 'random(-14, 14)',
              duration: 0.8,
              ease: 'power3.in',
              stagger: { from: 'end', each: 0.03 },
            },
            '<',
          )
          .to('.aqnav-bg', { opacity: 0, duration: 0.28, ease: 'power2.in' }, '<0.1')
          .set(overlayEl, { visibility: 'hidden', pointerEvents: 'none' });

        tlRef.current = tl;
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(overlayEl, { visibility: 'hidden', pointerEvents: 'none' });
        const tl = gsap
          .timeline({ paused: true })
          .set(overlayEl, { visibility: 'visible', pointerEvents: 'auto' })
          .to('.aqnav-bg', { opacity: 1, duration: 0.01 }, 0)
          .fromTo('.aqnav-panel', { x: '0%', y: 0, rotation: 0 }, { x: '0%', opacity: 1, duration: 0.01 }, 0)
          .fromTo('.aqnav-item', { opacity: 1, x: 0 }, { opacity: 1, duration: 0.01 }, 0)
          .to('.aqnav-footer', { opacity: 1, y: 0, duration: 0.01 }, 0)
          .addPause();

        enterEndTimeRef.current = tl.duration();

        tl.to('.aqnav-bg', { opacity: 0, duration: 0.01 }).set(overlayEl, {
          visibility: 'hidden',
          pointerEvents: 'none',
        });

        tlRef.current = tl;
      });

      return () => {
        tlRef.current = null;
        mm.revert();
      };
    },
    { scope: rootRef, dependencies: [showDashboardCard] },
  );

  const toggle = useCallback(() => {
    const tl = tlRef.current;
    if (!tl) return;

    setIsOpen((prev) => {
      const nextOpen = !prev;
      if (nextOpen) {
        if (tl.time() >= enterEndTimeRef.current) {
          tl.timeScale(1).restart();
        } else {
          tl.timeScale(1).play();
        }
      } else {
        if (tl.time() < enterEndTimeRef.current) {
          tl.timeScale(1.5).reverse();
        } else {
          tl.timeScale(1).play();
        }
      }
      return nextOpen;
    });
  }, []);

  const closeMenu = useCallback(() => {
    if (isOpen) toggle();
  }, [isOpen, toggle]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        toggle();
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, toggle]);

  const isRouteActive = (to: string) =>
    location.pathname === to ||
    (to !== '/dashboard' && to !== '/teacher/dashboard' && location.pathname.startsWith(`${to}/`));

  return (
    <div ref={rootRef} className="aqnav-root">
      <button
        ref={toggleBtnRef}
        type="button"
        className="aqnav-toggle"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={toggle}
        title={isOpen ? 'Close menu' : 'Open quick menu'}
      >
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" className={isOpen ? 'hidden' : ''}>
          <line className="aqnav-bar aqnav-bar-top" x1="3" y1="6.5" x2="17" y2="6.5" stroke="#1e293b" strokeWidth="1.75" strokeLinecap="round" />
          <line className="aqnav-bar aqnav-bar-mid" x1="3" y1="10" x2="17" y2="10" stroke="#1e293b" strokeWidth="1.75" strokeLinecap="round" />
          <line className="aqnav-bar aqnav-bar-bot" x1="3" y1="13.5" x2="17" y2="13.5" stroke="#1e293b" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
        {isOpen && <X size={18} />}
      </button>

      <div ref={overlayRef} className="aqnav-overlay" aria-hidden={!isOpen}>
        <div className="aqnav-bg" onClick={closeMenu} />

        <div className="aqnav-drawer">
          {/* AptiIQ Navigation Sheet */}
          <div className="aqnav-card aqnav-main aqnav-panel">
            <div className="aqnav-drawer-header">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
                  AptiIQ Navigation
                </p>
                <h2 className="text-base font-bold text-slate-900">
                  {isTeacher ? 'Educator Workspace' : 'Student Workspace'}
                </h2>
              </div>
            </div>

            <div className="aqnav-user-strip">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{userName || 'Account'}</p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                  {roleLabel || 'member'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to={profilePath}
                  onClick={closeMenu}
                  className="shrink-0 rounded-lg border border-[#E5DDD0] bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  My Profile →
                </Link>
                <Link
                  to="/settings"
                  onClick={closeMenu}
                  className="shrink-0 rounded-lg border border-[#E5DDD0] bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                >
                  Settings →
                </Link>
              </div>
            </div>

            <ul className="aqnav-list">
              {items.map((item) => {
                const active = isRouteActive(item.to);
                return (
                  <li key={item.to} className="aqnav-item">
                    <Link
                      to={item.to}
                      onClick={closeMenu}
                      className={`aqnav-link ${active ? 'is-active' : ''}`}
                    >
                      <AppIcon glyph={item.icon} size={18} className={active ? '!text-amber-300' : ''} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="aqnav-footer">
              <span className="text-xs text-slate-500">Press Esc to close</span>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onSignOut();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <LogOut size={14} />
                <span>Log out</span>
              </button>
            </div>
          </div>

          {/* Medium Card — Dashboard Navigation (shown on dashboard pages) */}
          {showDashboardCard && (
            <div className="aqnav-card aqnav-dashboard aqnav-panel">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-indigo-800">
                Dashboard Navigation
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {dashboardItems.map((item) => {
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={closeMenu}
                      className={`aqnav-dash-link ${active ? 'is-active' : ''}`}
                    >
                      <AppIcon glyph={item.icon} size={14} className={active ? '!text-amber-300' : ''} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Small Card — Contextual Action / Recommended Study */}
          <div className="aqnav-card aqnav-spotlight aqnav-panel">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-900">
                  <Sparkles size={11} />
                  {isTeacher ? 'Quick Action' : 'Recommended Study'}
                </p>
                <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
                  {isTeacher ? 'Create a Class Test' : 'Percentages · 3D Book'}
                </p>
              </div>
              <Link
                to={isTeacher ? '/teacher/create-test' : '/learn/topics/76caf455-8d8a-4aae-a270-154a68c18440/lessons'}
                onClick={closeMenu}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-indigo-800 hover:text-white"
              >
                <span>{isTeacher ? 'New Test' : 'Open'}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
