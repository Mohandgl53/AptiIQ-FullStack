import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardList,
  Flame,
  PieChart,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { Badge } from '../../../shared/ui/Badge';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { DashboardNav } from '../components/DashboardNav';
import { useAuthStore } from '../../auth/store/authStore';
import type { DashboardStats } from '../../../shared/types';

const getRelativeTime = (timestamp: string) => {
  const now = new Date();
  const past = new Date(timestamp);
  const diffInDays = Math.floor((now.getTime() - past.getTime()) / (1000 * 60 * 60 * 24));
  if (diffInDays === 0) return 'Today';
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays} days ago`;
  return past.toLocaleDateString();
};

const getRecommendation = (stats: DashboardStats | undefined) => {
  const weakestSubject = stats?.weakestSubject || 'Quantitative Aptitude';
  const accuracy = stats?.accuracy || 0;
  const streak = stats?.currentStreak || 0;
  const totalTests = stats?.totalTests || 0;

  if (streak > 0 && streak < 30) {
    return {
      title: `Keep your ${streak}-day streak alive`,
      description: 'Complete one lesson or a quick topic quiz today to maintain momentum.',
      action: 'Continue Learning',
      actionUrl: '/subjects',
    };
  }
  if (accuracy < 75 && totalTests > 0) {
    return {
      title: `Strengthen ${weakestSubject}`,
      description: `Your current accuracy is ${accuracy}%. Review core concepts and practice topic questions.`,
      action: `Study ${weakestSubject}`,
      actionUrl: '/subjects',
    };
  }
  if (totalTests < 5) {
    return {
      title: 'Test your aptitude skills',
      description: 'Take a focused topic test or full practice session to establish your baseline.',
      action: 'Go to Tests',
      actionUrl: '/test',
    };
  }
  return {
    title: 'Stay consistent and sharpen speed',
    description: 'Explore new lessons or challenge yourself with timed practice.',
    action: 'Browse Curriculum',
    actionUrl: '/subjects',
  };
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (user?.role === 'teacher') {
      navigate('/teacher/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const { data: stats, isLoading, isError } = useQuery({
    queryKey: [QUERY_KEYS.DASHBOARD],
    queryFn: api.dashboard.getStats,
  });

  const { data: analytics } = useQuery({
    queryKey: ['student-analytics'],
    queryFn: api.analytics.get,
    enabled: !isLoading,
  });

  const { data: curriculum = [] } = useQuery({
    queryKey: ['curriculum'],
    queryFn: api.curriculum.getAll,
    enabled: !isLoading,
  });

  if (user?.role === 'teacher') return null;

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <DashboardNav />
        <div className="flex-1 space-y-6">
          <div className="h-10 w-48 bg-slate-200 rounded animate-pulse" />
          <SkeletonCard />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="text-center py-12">
        <p className="text-xl text-slate-600 mb-4">Unable to load dashboard</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </Card>
    );
  }

  const recommendation = getRecommendation(stats);
  const totalLessons = curriculum.reduce((s, d) => s + d.lessonCount, 0);
  const completedLessons = curriculum.reduce((s, d) => s + d.completedLessons, 0);
  const overallProgress = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const earnedBadges = stats?.badges ?? [];
  const hasActivity = Boolean(stats?.recentActivity?.length);
  const subjectPerf = analytics?.subjectPerformance ?? [];

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <DashboardNav />

      <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        {/* Welcome & Next Step Hero */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-8 shadow-sm"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
                <Sparkles size={14} /> Welcome back{user?.name ? `, ${user.name}` : ''}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{recommendation.title}</h1>
              <p className="max-w-2xl text-sm text-slate-600">{recommendation.description}</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Button variant="primary" size="md" onClick={() => navigate(recommendation.actionUrl)}>
                {recommendation.action} <ArrowRight size={16} />
              </Button>
              <Button variant="outline" size="md" onClick={() => navigate('/test')}>
                <ClipboardList size={16} /> Practice Test
              </Button>
            </div>
          </div>
        </motion.header>

        {/* Key Snapshot Stats */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Performance snapshot">
          <Card hover className="border border-orange-200/80 bg-gradient-to-br from-orange-50/70 to-[#FFFDF9] !p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Current Streak</span>
              <Flame size={18} className="text-orange-600" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {stats?.currentStreak || 0} <span className="text-sm font-medium text-slate-500">days</span>
            </p>
          </Card>

          <Card hover className="border border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 to-[#FFFDF9] !p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Test Accuracy</span>
              <Target size={18} className="text-indigo-700" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">{stats?.accuracy || 0}%</p>
          </Card>

          <Card hover className="border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 to-[#FFFDF9] !p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Tests Completed</span>
              <ClipboardList size={18} className="text-emerald-700" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">{stats?.totalTests || 0}</p>
          </Card>

          <Card hover className="border border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-[#FFFDF9] !p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Lessons Done</span>
              <BookOpen size={18} className="text-amber-700" />
            </div>
            <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {completedLessons}<span className="text-sm font-medium text-slate-400">/{totalLessons}</span>
            </p>
          </Card>
        </section>

        {/* Three Explicit Pillars: Progress, Analytics, Badges */}
        <section aria-label="Progress, Analytics, and Badges" className="grid gap-5 lg:grid-cols-3">
          {/* 1. PROGRESS */}
          <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><TrendingUp size={17} /></span>
                  Progress
                </span>
                <Badge variant="primary">{overallProgress}%</Badge>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                {completedLessons} of {totalLessons} topic lessons completed across {curriculum.length} domains.
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200/80 mb-4">
                <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${overallProgress}%` }} />
              </div>
              <div className="space-y-2">
                {curriculum.map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-700 font-medium">{d.name}</span>
                    <span className="tabular-nums text-slate-500">{d.completedLessons}/{d.lessonCount}</span>
                  </div>
                ))}
              </div>
            </div>
            <Link to="/progress" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900">
              View Full Progress <ArrowRight size={15} />
            </Link>
          </Card>

          {/* 2. ANALYTICS */}
          <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700"><PieChart size={17} /></span>
                  Analytics
                </span>
                <Badge variant="default">{stats?.weakestSubject || 'Balanced'}</Badge>
              </div>
              {subjectPerf.length === 0 ? (
                <p className="text-xs text-slate-600 leading-5">
                  Take a practice test to unlock subject-level accuracy, score trends, and focus areas.
                </p>
              ) : (
                <div className="space-y-3">
                  {subjectPerf.slice(0, 3).map((subj) => (
                    <div key={subj.subject}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-medium text-slate-700 truncate">{subj.subject}</span>
                        <span className="font-bold text-slate-900 tabular-nums">{subj.avgScore}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className={`h-full rounded-full ${subj.avgScore >= 75 ? 'bg-emerald-500' : subj.avgScore >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${subj.avgScore}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Link to="/analytics" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900">
              Open Analytics <ArrowRight size={15} />
            </Link>
          </Card>

          {/* 3. BADGES */}
          <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  <span className="rounded-lg bg-amber-50 p-2 text-amber-700"><Award size={17} /></span>
                  Badges & Streaks
                </span>
                <Badge variant="warning">{earnedBadges.length} earned</Badge>
              </div>
              {earnedBadges.length === 0 ? (
                <p className="text-xs text-slate-600 leading-5">
                  Complete your first lesson or score well in a test to earn achievement badges.
                </p>
              ) : (
                <div className="space-y-2">
                  {earnedBadges.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex items-center gap-2.5 rounded-xl border border-amber-100 bg-amber-50/50 px-3 py-2">
                      <span className="text-lg"><AppIcon glyph={b.icon} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">{b.name}</p>
                        <p className="truncate text-[11px] text-slate-500">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Link to="/badges" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900">
              View All Badges <ArrowRight size={15} />
            </Link>
          </Card>
        </section>

        {/* Recent Activity */}
        <Card className="border border-slate-200/90 bg-[#FFFDF9]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Recent Activity</h2>
            <Link to="/profile" className="text-xs font-semibold text-indigo-700 hover:underline">Test History →</Link>
          </div>
          {hasActivity ? (
            <div className="space-y-2.5">
              <AnimatePresence>
                {stats?.recentActivity?.slice(0, 5).map((activity, i) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    onClick={() => navigate(activity.type === 'test' ? '/test' : '/subjects')}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white/80 p-3 cursor-pointer hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors"
                  >
                    <span className="text-xl">
                      <AppIcon glyph={activity.type === 'test' ? '📝' : activity.type === 'lesson' ? '📖' : '🏆'} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{activity.title}</p>
                      <p className="text-xs text-slate-500">{getRelativeTime(activity.timestamp)}</p>
                    </div>
                    {activity.score !== undefined && (
                      <Badge variant="success" size="sm">{activity.score}%</Badge>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-sm font-medium text-slate-700 mb-1">No activity yet</p>
              <p className="text-xs text-slate-500 mb-4">Start with Percentages or take a quick diagnostic test.</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/subjects')}>Start Learning</Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
