import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import './AnimatedNavigation.css';

gsap.registerPlugin(useGSAP);

export interface AnimatedNavLink {
  label: string;
  href: string;
}

export interface AnimatedNavigationProps {
  links?: AnimatedNavLink[];
  socials?: AnimatedNavLink[];
  loginLabel?: string;
  whatsNew?: {
    eyebrow?: string;
    title: string;
    description: string;
    ctaLabel: string;
    ctaHref: string;
  };
  showDemoControls?: boolean;
}

const DEFAULT_LINKS: AnimatedNavLink[] = [
  { label: 'Tools', href: '#tools' },
  { label: 'About', href: '#about' },
  { label: 'Showcase', href: '#showcase' },
  { label: 'Community', href: '#community' },
  { label: 'Learn GSAP', href: '#learn' },
  { label: 'Docs', href: '#docs' },
];

const DEFAULT_SOCIALS: AnimatedNavLink[] = [
  { label: 'CodePen', href: 'https://codepen.io/GreenSock/pen/qEaKJZr' },
  { label: 'GitHub', href: 'https://github.com' },
  { label: 'LinkedIn', href: 'https://linkedin.com' },
  { label: 'X', href: 'https://x.com' },
];

export const AnimatedNavigation = ({
  links = DEFAULT_LINKS,
  socials = DEFAULT_SOCIALS,
  loginLabel = 'Login / Create Account',
  whatsNew = {
    eyebrow: "What's New",
    title: 'GSAP 3.15 is here',
    description: 'New easeReverse & more.',
    ctaLabel: 'Release Notes',
    ctaHref: '#release-notes',
  },
  showDemoControls = true,
}: AnimatedNavigationProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const enterEndTimeRef = useRef<number>(0);

  const [isOpen, setIsOpen] = useState(false);
  const [easeReverseEnabled, setEaseReverseEnabled] = useState(true);
  const [exitSpeed, setExitSpeed] = useState(1.5);

  const er = useCallback(
    (easeName: string) => (easeReverseEnabled ? easeName : false),
    [easeReverseEnabled],
  );

  // Build single GSAP timeline with .addPause() separating enter & exit
  useGSAP(
    () => {
      const navEl = navRef.current;
      if (!navEl) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(navEl, { visibility: 'hidden', pointerEvents: 'none' });
        gsap.set('.anav-bg', { opacity: 0 });
        gsap.set('.anav-login', { opacity: 0, y: 8 });
        gsap.set('.anav-panel', { x: '110%', y: 0, rotation: 0 });

        const tl = gsap
          .timeline({ paused: true })
          .set(navEl, { visibility: 'visible', pointerEvents: 'auto' })

          // ═══ ENTER ═══
          .to(
            '.anav-bg',
            {
              opacity: 1,
              duration: 0.4,
              ease: 'power2.out',
              ...(er('power4.out') ? { easeReverse: er('power4.out') } : {}),
            } as gsap.TweenVars,
            0,
          )
          .fromTo(
            '.anav-panel',
            { x: '110%', y: 0, rotation: 0 },
            {
              x: '0%',
              y: 0,
              duration: 0.6,
              ease: 'back.out',
              ...(er('power3.in') ? { easeReverse: er('power3.in') } : {}),
              stagger: 0.1,
            } as gsap.TweenVars,
            0,
          )
          .fromTo(
            '.anav-item',
            { opacity: 0, x: -20 },
            {
              opacity: 1,
              x: 0,
              duration: 1.2,
              ease: 'expo.out',
              ...(er('power3.in') ? { easeReverse: er('power3.in') } : {}),
              stagger: 0.03,
            } as gsap.TweenVars,
            0.1,
          )
          .fromTo(
            '.anav-bar-top',
            {
              stroke: 'var(--anav-white)',
              attr: { x1: 3, y1: 7, x2: 17, y2: 7 },
            },
            {
              stroke: '#0e100f',
              attr: { x1: 5, y1: 5, x2: 15, y2: 15 },
              duration: 0.35,
              ease: 'back.out(1.4)',
              ...(er('power3.out') ? { easeReverse: er('power3.out') } : {}),
            } as gsap.TweenVars,
            0.06,
          )
          .fromTo(
            '.anav-bar-bot',
            {
              stroke: 'var(--anav-white)',
              attr: { x1: 3, y1: 13, x2: 17, y2: 13 },
            },
            {
              stroke: '#0e100f',
              attr: { x1: 15, y1: 5, x2: 5, y2: 15 },
              duration: 0.35,
              ease: 'back.out(1.4)',
              ...(er('power3.out') ? { easeReverse: er('power3.out') } : {}),
            } as gsap.TweenVars,
            0.06,
          )
          .to(
            '.anav-login',
            {
              opacity: 1,
              y: 0,
              duration: 0.3,
              ease: 'power3.out',
              ...(er('power4.out') ? { easeReverse: er('power4.out') } : {}),
            } as gsap.TweenVars,
            0.4,
          )

          // ═══ PAUSE ═══
          .addPause();

        enterEndTimeRef.current = tl.duration();

        // ═══ EXIT — panels fall down with stagger, bottom first ═══
        tl.to('.anav-bar', {
          stroke: 'var(--anav-white)',
          duration: 0.2,
        })
          .to(
            '.anav-bar-top',
            {
              attr: { x1: 3, y1: 7, x2: 17, y2: 7 },
              duration: 0.2,
              ease: 'power3.in',
            },
            '<',
          )
          .to(
            '.anav-bar-bot',
            {
              attr: { x1: 3, y1: 13, x2: 17, y2: 13 },
              duration: 0.2,
              ease: 'power3.in',
            },
            '<',
          )
          .to(
            '.anav-panel',
            {
              y: '110vh',
              rotation: 'random(-25, 25)',
              duration: 1,
              ease: 'power3.in',
              stagger: {
                from: 'end',
                each: 0.02,
              },
            },
            '<',
          )
          .to(
            '.anav-bg',
            {
              opacity: 0,
              duration: 0.3,
              ease: 'power2.in',
            },
            '<0.1',
          )
          .set(navEl, { visibility: 'hidden', pointerEvents: 'none' });

        tlRef.current = tl;
      });

      // Reduced-motion fallback: single timeline with .addPause() and instant transitions
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set(navEl, { visibility: 'hidden', pointerEvents: 'none' });
        const tl = gsap
          .timeline({ paused: true })
          .set(navEl, { visibility: 'visible', pointerEvents: 'auto' })
          .to('.anav-bg', { opacity: 1, duration: 0.01 }, 0)
          .fromTo('.anav-panel', { x: '0%', y: 0, rotation: 0 }, { x: '0%', opacity: 1, duration: 0.01 }, 0)
          .fromTo('.anav-item', { opacity: 1, x: 0 }, { opacity: 1, duration: 0.01 }, 0)
          .to('.anav-login', { opacity: 1, y: 0, duration: 0.01 }, 0)
          .addPause();

        enterEndTimeRef.current = tl.duration();

        tl.to('.anav-bg', { opacity: 0, duration: 0.01 })
          .set(navEl, { visibility: 'hidden', pointerEvents: 'none' });

        tlRef.current = tl;
      });

      return () => {
        tlRef.current = null;
        mm.revert();
      };
    },
    { scope: rootRef, dependencies: [er] },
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
          tl.timeScale(exitSpeed).reverse();
        } else {
          tl.timeScale(1).play();
        }
      }
      return nextOpen;
    });
  }, [exitSpeed]);

  // Escape-key support while open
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

  return (
    <div
      ref={rootRef}
      className={`anav-root ${showDemoControls ? 'anav-demo-shell' : ''}`}
    >
      {/* Topbar */}
      <div className="anav-topbar">
        <span className="anav-logo">
          <img
            src="https://assets.codepen.io/16327/gsap-logo-light.svg"
            alt="GSAP"
          />
        </span>
        <button
          ref={toggleBtnRef}
          type="button"
          className="anav-toggle"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close menu' : 'Open menu'}
          onClick={toggle}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <line
              className="anav-bar anav-bar-top"
              x1="3"
              y1="7"
              x2="17"
              y2="7"
              stroke="var(--anav-white)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              className="anav-bar anav-bar-mid"
              x1="3"
              y1="10"
              x2="17"
              y2="10"
              stroke="var(--anav-white)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              className="anav-bar anav-bar-bot"
              x1="3"
              y1="13"
              x2="17"
              y2="13"
              stroke="var(--anav-white)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      {/* Optional Demo Header & Controls */}
      {showDemoControls && (
        <div className="anav-header">
          <h1>Interruptible Single Timeline Enter/Exit</h1>
          <p>
            This demo uses a single GSAP timeline with an <code>.addPause()</code>{' '}
            in the middle to separate the enter and exit animations. If the enter
            animation is playing and you double-tap quickly to close it, the
            entrance reverses immediately. Once fully open, tapping close plays
            forward into the falling-panels exit sequence.
            <br />
            <br />
            Toggle <code>easeReverse</code> and adjust exit speed to feel the
            difference.
          </p>
          <div className="anav-controls">
            <label>
              <input
                type="checkbox"
                checked={easeReverseEnabled}
                onChange={(e) => {
                  if (isOpen) setIsOpen(false);
                  setEaseReverseEnabled(e.target.checked);
                }}
              />
              <code>easeReverse</code>
            </label>
            <label>
              exit speed
              <input
                type="range"
                min="1"
                max="4"
                step="0.5"
                value={exitSpeed}
                onChange={(e) => setExitSpeed(parseFloat(e.target.value))}
              />
              <span className="anav-speed-val">{exitSpeed}×</span>
            </label>
          </div>
        </div>
      )}

      {/* Nav Overlay */}
      <div ref={navRef} className="anav-overlay" aria-hidden={!isOpen}>
        <div
          className="anav-bg"
          onClick={() => {
            if (isOpen) toggle();
          }}
        />

        {/* Top panel — cream white */}
        <div className="anav-top anav-border anav-panel">
          <ul className="anav-list">
            {links.map((item) => (
              <li key={item.label} className="anav-item">
                <a className="anav-link" href={item.href}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="anav-login">{loginLabel}</div>
        </div>

        {/* Middle panel — matcha green gradient */}
        <div className="anav-middle anav-border anav-panel">
          <div className="anav-middle-header">{whatsNew.eyebrow}</div>
          <div className="anav-middle-card">
            <div className="anav-middle-badge">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div className="anav-middle-info">
              <div className="anav-middle-title">{whatsNew.title}</div>
              <div className="anav-middle-desc">{whatsNew.description}</div>
            </div>
          </div>
          <div className="anav-middle-actions">
            <a href={whatsNew.ctaHref}>{whatsNew.ctaLabel}</a>
          </div>
        </div>

        {/* Bottom panel — black */}
        <div className="anav-bottom anav-border anav-panel">
          <ul className="anav-socials">
            {socials.map((soc) => (
              <li key={soc.label}>
                <a href={soc.href} target="_blank" rel="noreferrer">
                  {soc.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="anav-asset">
            <img src="https://gsap.com/img/header-shapes.png" alt="" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnimatedNavigation;
