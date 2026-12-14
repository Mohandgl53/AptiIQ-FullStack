import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, ClipboardCheck, GraduationCap, ShieldCheck, Sparkles, TrendingUp, Users } from 'lucide-react';
import { AppIcon } from '../../shared/ui/AppIcon';
import { AuthBackgroundLoader } from '../../shared/ui/AuthBackgroundLoader';
import { Button } from '../../shared/ui/Button';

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

const TEAM_MEMBERS = [
  {
    icon: '⭐',
    name: 'Saktheesh K',
    role: 'Founder & Team Lead',
    college: 'P.S.R Engineering College',
    cardTone: 'border-amber-200/90 bg-gradient-to-br from-amber-50/80 via-[#FFFDF9] to-amber-50/30 hover:border-amber-400',
    iconTone: 'bg-amber-100/90 border-amber-200',
    roleTone: 'text-amber-800',
  },
  {
    icon: '💻',
    name: 'Narasimha',
    role: 'Backend Developer',
    college: 'Sukkanth Institute of Engineering & Technology, Puttut',
    cardTone: 'border-sky-200/90 bg-gradient-to-br from-sky-50/80 via-[#FFFDF9] to-sky-50/30 hover:border-sky-400',
    iconTone: 'bg-sky-100/90 border-sky-200',
    roleTone: 'text-sky-800',
  },
  {
    icon: '🎨',
    name: 'Mohamed Mubarak S A J',
    role: 'Designer & Data Analyst',
    college: 'KLT College of Engineering, Villupuram, TN',
    cardTone: 'border-rose-200/90 bg-gradient-to-br from-rose-50/80 via-[#FFFDF9] to-rose-50/30 hover:border-rose-400',
    iconTone: 'bg-rose-100/90 border-rose-200',
    roleTone: 'text-rose-800',
  },
  {
    icon: '💻',
    name: 'Mohan Kumar T',
    role: 'Full Stack Developer',
    college: 'P.S.R.R Engineering College',
    cardTone: 'border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-[#FFFDF9] to-emerald-50/30 hover:border-emerald-400',
    iconTone: 'bg-emerald-100/90 border-emerald-200',
    roleTone: 'text-emerald-800',
  },
  {
    icon: '👨‍💻',
    name: 'Nalini Saravanan',
    role: 'Software Developer',
    college: 'Good Arts & Science College, Thanjavur',
    cardTone: 'border-violet-200/90 bg-gradient-to-br from-violet-50/80 via-[#FFFDF9] to-violet-50/30 hover:border-violet-400',
    iconTone: 'bg-violet-100/90 border-violet-200',
    roleTone: 'text-violet-800',
  },
  {
    icon: '🎨',
    name: 'Mohamed Faaris K M',
    role: 'System Design Engineer',
    college: 'KRCET Trichy',
    cardTone: 'border-indigo-200/90 bg-gradient-to-br from-indigo-50/80 via-[#FFFDF9] to-indigo-50/30 hover:border-indigo-400',
    iconTone: 'bg-indigo-100/90 border-indigo-200',
    roleTone: 'text-indigo-800',
  },
  {
    icon: '💻',
    name: 'Sadhana Shree',
    role: 'Frontend Developer',
    college: 'P.S.R.R College of Engineering',
    cardTone: 'border-teal-200/90 bg-gradient-to-br from-teal-50/80 via-[#FFFDF9] to-teal-50/30 hover:border-teal-400',
    iconTone: 'bg-teal-100/90 border-teal-200',
    roleTone: 'text-teal-800',
  },
  {
    icon: '📊',
    name: 'Sweety',
    role: 'Marketing, Management & Operations Strategy',
    college: '',
    cardTone: 'border-orange-200/90 bg-gradient-to-br from-orange-50/80 via-[#FFFDF9] to-orange-50/30 hover:border-orange-400',
    iconTone: 'bg-orange-100/90 border-orange-200',
    roleTone: 'text-orange-800',
  },
];

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-slate-900">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DDD0] bg-[#FEFDFB]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-1.5 sm:min-h-[72px] sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="AptiIQ home">
            <img src="/logo.svg" alt="AptiIQ" className="h-10 w-auto sm:h-12 lg:h-14" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex" aria-label="Landing sections">
            <a href="#features" className="hover:text-slate-950 transition-colors">Features</a>
            <a href="#roles" className="hover:text-slate-950 transition-colors">Students & Teachers</a>
            <a href="#how-it-works" className="hover:text-slate-950 transition-colors">How It Works</a>
            <a href="#team" className="hover:text-slate-950 transition-colors">Team</a>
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

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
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

      {/* For Students and Teachers */}
      <section id="roles" className="border-y border-[#E5DDD0] bg-[#F5EFE6]/60 py-16 lg:py-20">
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

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Simple Workflow</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            How It Works
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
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
          ].map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-6 shadow-2xs"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 font-mono text-sm font-bold text-amber-300">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Meet the Team */}
      <section id="team" className="border-t border-[#E5DDD0] bg-[#F5EFE6]/45 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto mb-12 max-w-2xl text-center"
          >
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Builders</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Meet the Team
            </h2>
            <p className="mt-3 text-base text-slate-600">
              The people building AptiIQ for students and educators across India.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM_MEMBERS.map((member, i) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className={`flex flex-col rounded-2xl border p-5 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md ${member.cardTone}`}
              >
                <div className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border text-2xl ${member.iconTone}`}>
                  <AppIcon glyph={member.icon} size={22} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{member.name}</h3>
                <p className={`mt-1 text-xs font-semibold ${member.roleTone}`}>{member.role}</p>
                {member.college && (
                  <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-600">
                    <AppIcon glyph="🎓" size={14} className="mt-0.5" />
                    <span>{member.college}</span>
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:py-20">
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
