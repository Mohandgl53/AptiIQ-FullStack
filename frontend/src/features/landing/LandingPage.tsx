import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, ClipboardCheck, GraduationCap, ShieldCheck, Sparkles, TrendingUp, Users } from 'lucide-react';
import { AppIcon } from '../../shared/ui/AppIcon';
import { AuthBackgroundLoader } from '../../shared/ui/AuthBackgroundLoader';
import { Button } from '../../shared/ui/Button';
import { aptitudeSyllabus } from '../learning/data/aptitudeSyllabus';

const HERO_PILLARS = [
  {
    icon: BookOpen,
    title: 'Study Smart',
    desc: 'Structured lessons in a clean notebook-style reader with worked examples.',
    tint: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  {
    icon: ClipboardCheck,
    title: 'Practice Daily',
    desc: 'Topic-level quizzes, timed mock tests, and class assessments.',
    tint: 'bg-indigo-50 text-indigo-800 border-indigo-200/80',
  },
  {
    icon: TrendingUp,
    title: 'Track Progress',
    desc: 'Topic accuracy breakdowns, study streaks, and live leaderboards.',
    tint: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  },
];

const FEATURES = [
  {
    icon: '📚',
    title: 'Domain → Unit → Topic',
    desc: 'Navigate Quantitative Aptitude, Logical Reasoning, and Verbal Ability with clear lesson sequences.',
  },
  {
    icon: '⚡',
    title: 'Flexible Test Scopes',
    desc: 'Practice a single topic, combine multiple topics, or take full-length timed mock exams.',
  },
  {
    icon: '🏆',
    title: 'Streaks & Leaderboards',
    desc: 'Stay consistent with daily study streaks, achievement badges, and peer rankings.',
  },
  {
    icon: '📊',
    title: 'Actionable Analytics',
    desc: 'Pinpoint strong and weak topics with per-topic accuracy and submission history.',
  },
  {
    icon: '🛡️',
    title: 'Fair Assessment Mode',
    desc: 'Timed exam interface with focus tracking and structured post-test solution review.',
  },
  {
    icon: '👨‍🏫',
    title: 'Classroom & Teacher Tools',
    desc: 'Create classes, share join codes, assign custom tests, and grade student submissions.',
  },
];

const HOW_STEPS = [
  {
    step: '01',
    title: 'Choose Your Path',
    desc: 'Create an account, pick your aptitude domain, or join a classroom with a teacher code.',
  },
  {
    step: '02',
    title: 'Learn & Practice',
    desc: 'Study structured lessons with worked examples and test yourself on exact topics.',
  },
  {
    step: '03',
    title: 'Review & Improve',
    desc: 'Inspect topic-wise accuracy, revisit missed questions, and climb the leaderboard.',
  },
];

const REVIEW_BARS = [
  { name: 'Percentages', value: 86, tone: 'bg-emerald-500' },
  { name: 'Time & Distance', value: 72, tone: 'bg-indigo-500' },
  { name: 'Syllogisms', value: 48, tone: 'bg-amber-400' },
];

const SAMPLE_OPTIONS = ['45', '50', '54', '60'];

// Warm paper tints that shift subtly as each section takes over the screen.
const SECTION_TONES: Record<string, string> = {
  features: '#FAF8F4',
  syllabus: '#F8F3E9',
  roles: '#F6F0E5',
  'how-it-works': '#FBF7EF',
  'get-started': '#F8F2E8',
};

const UNIT_ACCENTS = ['border-t-amber-400', 'border-t-indigo-400', 'border-t-emerald-400'];

const MARQUEE_MATH = [
  'Speed × Time = Distance',
  '20% of 225 = 45',
  'km/h × 5/18 = m/s',
  'SI = P × R × T ÷ 100',
  'a² + b² = c²',
  '2, 6, 12, 20, 30, 42',
];

const MARQUEE_TOPICS = [
  'Percentages',
  'Syllogisms',
  'Time & Work',
  'Number Series',
  'Blood Relations',
  'Probability',
  'Averages',
  'Boats & Streams',
];

const MarqueeBand = ({ items, variant }: { items: string[]; variant: 'ink' | 'outline' }) => (
  <div
    aria-hidden="true"
    className={`marquee overflow-hidden border-y border-[#E5DDD0] py-3 ${
      variant === 'ink' ? 'bg-slate-900 text-[#FFFDF9]' : 'bg-[#F5EFE6]/60'
    }`}
  >
    <div className="marquee-track flex w-max">
      {[0, 1].map((copy) => (
        <div key={copy} className="flex shrink-0 items-center">
          {items.map((item, i) => (
            <span
              key={`${copy}-${i}`}
              className={`marquee-group flex items-center gap-4 px-4 text-lg font-extrabold tracking-tight sm:text-2xl ${
                variant === 'outline' ? 'marquee-outline' : ''
              }`}
            >
              {item}
              <span className={variant === 'ink' ? 'text-amber-400' : 'text-indigo-700'}>✦</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

const PathPreview = () => (
  <div>
    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-800">Pick a domain</p>
    <div className="mt-2.5 space-y-2">
      {[
        { name: 'Quantitative Aptitude', icon: 'calculator' },
        { name: 'Logical Reasoning', icon: 'brain' },
        { name: 'Verbal Ability', icon: 'book' },
      ].map((item, i) => (
        <div
          key={item.name}
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
            i === 0 ? 'border-amber-300 bg-amber-50/80 text-amber-950' : 'border-[#E5DDD0] bg-white text-slate-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <AppIcon glyph={item.icon} size={16} /> {item.name}
          </span>
          {i === 0 && <Check size={15} className="text-amber-700" />}
        </div>
      ))}
    </div>
    <div className="mt-3 rounded-xl border border-dashed border-[#D9CFBC] bg-[#FFFDF9] px-3.5 py-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Or join a class</p>
      <div className="mt-1.5 flex gap-2">
        <span className="flex-1 rounded-lg border border-[#E5DDD0] bg-white px-3 py-1.5 font-mono text-sm tracking-[0.3em] text-slate-700">APT-4F2K</span>
        <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">Join</span>
      </div>
    </div>
  </div>
);

const PracticePreview = () => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-sky-900">Question 3 of 10</span>
      <span className="rounded-full bg-slate-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-300">14:59</span>
    </div>
    <p className="mt-3 text-[15px] font-semibold leading-snug text-slate-900">
      A train 150 m long passes a pole in 10 seconds. What is its speed in km/h?
    </p>
    <div className="mt-3 space-y-2">
      {SAMPLE_OPTIONS.map((option, i) => (
        <div
          key={option}
          className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm ${
            i === 2 ? 'border-emerald-300 bg-emerald-50/80 font-semibold text-emerald-950' : 'border-[#E5DDD0] bg-white text-slate-700'
          }`}
        >
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${i === 2 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {'ABCD'[i]}
          </span>
          {option}
          {i === 2 && <Check size={14} className="ml-auto text-emerald-700" />}
        </div>
      ))}
    </div>
    <p className="mt-3 rounded-lg bg-emerald-50/80 px-3 py-2 text-xs leading-relaxed text-emerald-900">
      <strong>Correct.</strong> 150 m ÷ 10 s = 15 m/s, then × 18/5 = 54 km/h.
    </p>
  </div>
);

const ReviewPreview = () => (
  <div>
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm font-bold text-slate-900">Last test review</p>
      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">+12% this week</span>
    </div>
    <div className="mt-4 space-y-3">
      {REVIEW_BARS.map((bar) => (
        <div key={bar.name}>
          <div className="flex justify-between text-xs font-medium text-slate-600">
            <span>{bar.name}</span>
            <span>{bar.value}%</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full ${bar.tone}`} style={{ width: `${bar.value}%` }} />
          </div>
        </div>
      ))}
    </div>
    <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs leading-relaxed text-amber-900">
      <strong>Focus next:</strong> Syllogisms has the lowest accuracy - 8 questions available to practise.
    </p>
  </div>
);

export const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('');
  const [tone, setTone] = useState('#FAF8F4');
  const [activeDomain, setActiveDomain] = useState(0);
  const domain = aptitudeSyllabus[activeDomain];
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('section[id]'));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setActiveSection(entry.target.id);
          const nextTone = SECTION_TONES[entry.target.id];
          if (nextTone) setTone(nextTone);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const navLinkClass = (id: string) =>
    `border-b-2 pb-0.5 transition-colors ${
      activeSection === id ? 'border-amber-400 text-slate-950' : 'border-transparent hover:text-slate-950'
    }`;

  return (
    <div
      className="min-h-screen text-slate-900 transition-colors duration-700"
      style={{ backgroundColor: tone }}
    >
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-amber-400"
        style={{ transform: `scaleX(${progress})` }}
      />
      {/* Floating glass navbar */}
      <header
        className={`sticky top-2 z-30 mx-auto w-[calc(100%-1rem)] max-w-7xl rounded-full border backdrop-blur-xl transition-all duration-300 sm:top-3 sm:w-[calc(100%-2rem)] ${
          scrolled
            ? 'border-[#E5DDD0] bg-[#FEFDFB]/85 shadow-[0_10px_30px_rgba(15,23,42,0.12)]'
            : 'border-[#E5DDD0]/60 bg-[#FEFDFB]/65 shadow-[0_6px_20px_rgba(15,23,42,0.07)]'
        }`}
      >
        <div className="flex min-h-14 items-center justify-between gap-3 px-3 py-1.5 sm:min-h-16 sm:gap-4 sm:px-5 lg:px-6">
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="AptiIQ home">
            <img src="/logo.svg" alt="AptiIQ" className="h-9 w-auto sm:h-11 lg:h-12" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex" aria-label="Landing sections">
            <a href="#features" className={navLinkClass('features')}>Features</a>
            <a href="#syllabus" className={navLinkClass('syllabus')}>Syllabus</a>
            <a href="#roles" className={navLinkClass('roles')}>Students & Teachers</a>
            <a href="#how-it-works" className={navLinkClass('how-it-works')}>How It Works</a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link to="/login">
              <Button variant="outline" size="sm">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Ruled Notebook Editorial with Three.js 3D Backdrop */}
      <section
        className="relative overflow-hidden border-b border-[#E5DDD0]"
        style={{
          backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #EFE8DA 31px, #EFE8DA 32px)',
          backgroundSize: '100% 32px',
        }}
      >
        <AuthBackgroundLoader />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 px-3.5 py-1 text-xs font-semibold text-amber-900 shadow-2xs">
              <Sparkles size={13} className="text-amber-700" />
              Quantitative Aptitude · Logical Reasoning · Verbal Ability
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
              Learn. Test.{' '}
              <span className="relative inline-block text-indigo-700">
                Rank.
                <motion.span
                  className="absolute -bottom-1 left-0 right-0 h-1.5 rounded-full bg-amber-400"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                />
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-xl">
              Master aptitude exams with structured notebook-style lessons, topic-focused practice, and classroom assessments built for students and educators.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <Link to="/register">
                <Button variant="primary" size="lg" className="shadow-md">
                  Start Learning Free
                  <ArrowRight size={17} className="ml-2" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="bg-[#FFFDF9]">
                  Sign In to Account
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* 3 Notebook Pillar Cards */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:mt-16 md:grid-cols-3 md:gap-6">
            {HERO_PILLARS.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.1, duration: 0.5 }}
                  className="rounded-2xl border border-[#E5DDD0] border-l-4 border-l-amber-400 bg-[#FFFEFA] p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.tint}`}>
                    <Icon size={20} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <MarqueeBand items={MARQUEE_MATH} variant="ink" />

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Platform Capabilities</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Why Choose AptiIQ?
          </h2>
          <p className="mt-3 text-base text-slate-600">
            One connected platform for students to build speed and accuracy, and for teachers to run structured class assessments.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-2xs transition-all hover:border-amber-300 hover:shadow-md"
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#EFE7DA] bg-amber-50/70 text-2xl">
                <AppIcon glyph={feature.icon} size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Syllabus explorer */}
      <section id="syllabus" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Your Learning Map</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            A syllabus you can actually navigate
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every lesson and question sits in Domain → Unit → Topic, so you always know where you are and what to
            study next.
          </p>
        </div>

        <div role="tablist" aria-label="Learning domains" className="mt-8 flex flex-wrap justify-center gap-2">
          {aptitudeSyllabus.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`syllabus-tab-${item.id}`}
              aria-selected={index === activeDomain}
              aria-controls={`syllabus-panel-${item.id}`}
              onClick={() => setActiveDomain(index)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                event.preventDefault();
                const step = event.key === 'ArrowRight' ? 1 : -1;
                setActiveDomain((prev) => (prev + step + aptitudeSyllabus.length) % aptitudeSyllabus.length);
              }}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                index === activeDomain
                  ? 'border-slate-900 bg-slate-900 text-[#FFFDF9] shadow-sm'
                  : 'border-[#E5DDD0] bg-[#FFFDF9] text-slate-700 hover:border-amber-300 hover:text-slate-950'
              }`}
            >
              {item.name}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  index === activeDomain ? 'bg-amber-400 text-slate-900' : 'bg-amber-100 text-amber-900'
                }`}
              >
                {item.units.length}
              </span>
            </button>
          ))}
        </div>

        <div
          id={`syllabus-panel-${domain.id}`}
          role="tabpanel"
          aria-labelledby={`syllabus-tab-${domain.id}`}
          className="mt-8"
        >
          <div className="mb-5 flex flex-col items-center justify-between gap-2 text-sm text-slate-600 sm:flex-row">
            <p className="max-w-xl text-center sm:text-left">{domain.description}</p>
            <p className="shrink-0 rounded-full border border-[#E5DDD0] bg-[#FFFDF9] px-3 py-1 font-medium">
              {domain.units.length} units ·{' '}
              {domain.units.reduce((count, unit) => count + unit.topics.length, 0)} topics
            </p>
          </div>

          <div key={domain.id} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {domain.units.map((unit, index) => (
              <motion.article
                key={unit.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.04, 0.32), duration: 0.3 }}
                className={`rounded-2xl border border-[#E5DDD0] border-t-4 bg-[#FFFDF9] p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  UNIT_ACCENTS[index % UNIT_ACCENTS.length]
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-slate-900">{unit.name}</h3>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200/80">
                    {unit.topics.length}
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {unit.topics.slice(0, 6).map((topic) => (
                    <li key={topic.name} className="flex items-start gap-2 text-sm text-slate-600">
                      <span aria-hidden="true" className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      <span>
                        {topic.name}
                        {topic.optional && (
                          <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                            Optional
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                  {unit.topics.length > 6 && (
                    <li className="pl-3.5 text-xs font-medium text-slate-500">+{unit.topics.length - 6} more</li>
                  )}
                </ul>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* For Students and Teachers */}
      <section id="roles" className="scroll-mt-24 border-y border-[#E5DDD0] bg-[#F5EFE6]/60 py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Built for Both Sides</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Tailored for Students & Educators
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {/* For Students */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="flex flex-col justify-between rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-sm sm:p-8"
            >
              <div>
                <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200/80">
                  <GraduationCap size={15} />
                  Student Experience
                </div>
                <h3 className="text-2xl font-bold text-slate-900">For Students</h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-700">
                  {[
                    'Learn concepts step-by-step through paginated notebook lessons',
                    'Practice with topic-filtered questions and timed mock exams',
                    'Join teacher classrooms using a quick class code',
                    'Track streaks, badges, and topic-wise accuracy over time',
                    'Review detailed solutions after every test submission',
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link to="/register" className="mt-7 block">
                <Button variant="primary" className="w-full">Start Learning as Student</Button>
              </Link>
            </motion.div>

            {/* For Teachers */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="flex flex-col justify-between rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-sm sm:p-8"
            >
              <div>
                <div className="mb-4 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 ring-1 ring-amber-200/80">
                  <Users size={15} />
                  Educator Workspace
                </div>
                <h3 className="text-2xl font-bold text-slate-900">For Teachers</h3>
                <ul className="mt-5 space-y-3 text-sm text-slate-700">
                  {[
                    'Create classrooms per subject or batch with instant join codes',
                    'Build custom tests or bulk-import questions in seconds',
                    'Share study notes, links, and announcements with your class',
                    'Grade student submissions and give individualized feedback',
                    'Monitor class averages, top performers, and score distributions',
                  ].map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <Check size={16} className="mt-0.5 shrink-0 text-amber-700" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link to="/register" className="mt-7 block">
                <Button variant="outline" className="w-full">Register as Teacher</Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* See how it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Simple Workflow</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            See How It Works
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Three steps from sign-up to your first ranked test - pick a step to preview what you get.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <div className="space-y-3">
            {HOW_STEPS.map((item, i) => (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveStep(i)}
                aria-pressed={activeStep === i}
                className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  activeStep === i
                    ? 'border-amber-300 bg-[#FFFDF9] shadow-sm'
                    : 'border-[#E5DDD0] bg-[#FFFDF9]/60 hover:border-amber-200 hover:bg-[#FFFDF9]'
                }`}
              >
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold ${
                    activeStep === i ? 'bg-slate-900 text-amber-300' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.step}
                </span>
                <span className="min-w-0">
                  <span className="block text-base font-bold text-slate-900">{item.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-slate-600">{item.desc}</span>
                </span>
                <ArrowRight
                  size={16}
                  className={`ml-auto mt-1 shrink-0 transition-all ${
                    activeStep === i ? 'translate-x-0 text-amber-700 opacity-100' : '-translate-x-1 text-slate-400 opacity-0'
                  }`}
                />
              </button>
            ))}
          </div>

          <div
            aria-label="Step preview"
            className="relative overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-5 shadow-sm sm:p-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-400 via-indigo-400 to-emerald-400"
            />
            <motion.div
              key={activeStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              {activeStep === 0 && <PathPreview />}
              {activeStep === 1 && <PracticePreview />}
              {activeStep === 2 && <ReviewPreview />}
            </motion.div>
          </div>
        </div>
      </section>

      <MarqueeBand items={MARQUEE_TOPICS} variant="outline" />

      {/* Final CTA */}
      <section id="get-started" className="mx-auto max-w-4xl scroll-mt-24 px-4 py-16 text-center sm:px-6 lg:py-20">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-3xl border border-[#E5DDD0] bg-[#FFFDF9] p-8 shadow-sm sm:p-12"
        >
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <ShieldCheck size={24} />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Ready to Excel?</h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
            Start studying structured aptitude lessons, taking topic-level tests, and tracking your growth today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button variant="primary" size="lg">
                Start Learning Now
                <ArrowRight size={17} className="ml-2" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg">Sign In</Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5DDD0] bg-slate-900 py-8 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 AptiIQ. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-white transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-white transition-colors">Register</Link>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-300 hover:underline"
            >
              View on GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
