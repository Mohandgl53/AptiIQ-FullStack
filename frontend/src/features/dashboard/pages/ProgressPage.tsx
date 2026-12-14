import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowRight, BookOpen, Brain, Calculator, CheckCircle2, Layers, TrendingUp } from 'lucide-react';
import { Badge } from '../../../shared/ui/Badge';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Pagination } from '../../../shared/ui/Pagination';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { DashboardNav } from '../components/DashboardNav';
import { api } from '../../../services/api';

const TOPICS_PER_PAGE = 6;
const LEGACY_PER_PAGE = 10;

interface LessonProgressEntry {
  id: string;
  completed: boolean;
  completedAt: string | null;
  lesson: {
    id: string;
    name: string;
    topicId?: string | null;
    orderIndex: number;
    chapter: {
      id: string;
      name: string;
      orderIndex: number;
      subject: {
        id: string;
        name: string;
      };
    };
  };
}

const getDomainIcon = (key?: string | null) => {
  if (key?.includes('quantitative')) return Calculator;
  if (key?.includes('logical')) return Brain;
  return BookOpen;
};

const ProgressPage = () => {
  const navigate = useNavigate();
  const [topicPage, setTopicPage] = useState(1);
  const [legacyPage, setLegacyPage] = useState(1);

  const { data: domains = [], isLoading: curriculumLoading } = useQuery({
    queryKey: ['curriculum'],
    queryFn: api.curriculum.getAll,
  });

  const { data: progressData = [], isLoading: progressLoading } = useQuery({
    queryKey: ['learning-progress'],
    queryFn: () => api.lessons.getProgress() as Promise<LessonProgressEntry[]>,
  });

  const isLoading = curriculumLoading || progressLoading;

  const totalCurriculumLessons = domains.reduce((sum, d) => sum + d.lessonCount, 0);
  const completedCurriculumLessons = domains.reduce((sum, d) => sum + d.completedLessons, 0);
  const overallProgress = totalCurriculumLessons > 0
    ? Math.round((completedCurriculumLessons / totalCurriculumLessons) * 100)
    : 0;

  const populatedTopics = domains.flatMap((d) =>
    d.units.flatMap((u) =>
      u.topics
        .filter((t) => t.lessonCount > 0)
        .map((t) => ({ ...t, domainName: d.name, domainKey: d.key, unitName: u.name }))
    )
  );
  const completedTopicsCount = populatedTopics.filter((t) => t.completedLessons === t.lessonCount).length;
  const legacyCompleted = progressData.filter((entry) => !entry.lesson.topicId);

  // Pagination is clamped to the data, so the view never lands on an empty page
  // when progress changes underneath it.
  const topicPageCount = Math.max(1, Math.ceil(populatedTopics.length / TOPICS_PER_PAGE));
  const safeTopicPage = Math.min(topicPage, topicPageCount);
  const visibleTopics = populatedTopics.slice((safeTopicPage - 1) * TOPICS_PER_PAGE, safeTopicPage * TOPICS_PER_PAGE);

  const legacyPageCount = Math.max(1, Math.ceil(legacyCompleted.length / LEGACY_PER_PAGE));
  const safeLegacyPage = Math.min(legacyPage, legacyPageCount);
  const visibleLegacy = legacyCompleted.slice((safeLegacyPage - 1) * LEGACY_PER_PAGE, safeLegacyPage * LEGACY_PER_PAGE);

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <DashboardNav />
        <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-slate-200 rounded animate-pulse" />
          <SkeletonCard />
          {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <DashboardNav />

      <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
                  <TrendingUp size={14} /> Learning Progress
                </p>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">Your Curriculum Mastery</h1>
                <p className="mt-1 text-sm text-slate-600">
                  Real-time completion across Domains, Units, and Topics.
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-200/70 bg-white/90 px-5 py-3 text-center shadow-sm">
                <p className="text-3xl sm:text-4xl font-extrabold text-indigo-700 tabular-nums">{overallProgress}%</p>
                <p className="text-xs font-semibold text-slate-500">Overall Complete</p>
              </div>
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-slate-200/80 mb-5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${overallProgress}%` }}
                transition={{ duration: 0.8 }}
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-amber-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 text-center">
                <p className="text-2xl font-bold text-slate-900 tabular-nums">{domains.length}</p>
                <p className="text-xs text-slate-600">Domains</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 text-center">
                <p className="text-2xl font-bold text-indigo-700 tabular-nums">{populatedTopics.length}</p>
                <p className="text-xs text-slate-600">Active Topics</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 text-center">
                <p className="text-2xl font-bold text-emerald-700 tabular-nums">
                  {completedCurriculumLessons}<span className="text-sm font-medium text-slate-400">/{totalCurriculumLessons}</span>
                </p>
                <p className="text-xs text-slate-600">Topic Lessons Done</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white/90 p-3.5 text-center">
                <p className="text-2xl font-bold text-amber-700 tabular-nums">{completedTopicsCount}</p>
                <p className="text-xs text-slate-600">Topics Mastered</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Domain Progress */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <Layers size={18} className="text-indigo-700" /> Domain Breakdown
            </h2>
            <Link to="/subjects" className="text-sm font-semibold text-indigo-700 hover:underline">
              Browse Syllabus →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {domains.map((domain) => {
              const Icon = getDomainIcon(domain.key);
              return (
                <Card key={domain.id} hover className="border border-slate-200/90 bg-[#FFFDF9] !p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700">
                        <Icon size={20} />
                      </span>
                      <Badge variant={domain.progress >= 75 ? 'success' : domain.progress > 0 ? 'warning' : 'default'}>
                        {domain.progress}%
                      </Badge>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-900">{domain.name}</h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {domain.completedLessons} of {domain.lessonCount} lessons · {domain.units.length} units
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/80">
                      <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${domain.progress}%` }} />
                    </div>
                  </div>
                  <Link to={`/learn/${domain.key}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">
                    Open Domain <ArrowRight size={13} />
                  </Link>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Active Topics Progress */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Active Topics in Study</h2>
            {populatedTopics.length > 0 && (
              <span className="rounded-full border border-[#E5DDD0] bg-[#FFFDF9] px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {populatedTopics.length} topics
              </span>
            )}
          </div>
          {populatedTopics.length === 0 ? (
            <Card className="border border-slate-200 bg-[#FFFDF9] text-center py-8">
              <p className="text-sm text-slate-600 mb-4">No topic lessons are populated yet.</p>
              <Button variant="primary" onClick={() => navigate('/subjects')}>Browse Learning</Button>
            </Card>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {visibleTopics.map((topic) => (
                  <Link key={topic.id} to={`/learn/topics/${topic.id}/lessons`} className="block">
                    <Card hover className="border border-slate-200/90 bg-[#FFFDF9] !p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">{topic.domainName} · {topic.unitName}</p>
                          <h3 className="mt-0.5 text-base font-bold text-slate-900">{topic.name}</h3>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 tabular-nums">
                          {topic.completedLessons}/{topic.lessonCount}
                        </span>
                      </div>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200/80">
                        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${topic.progress}%` }} />
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
              <Pagination page={safeTopicPage} pageCount={topicPageCount} onChange={setTopicPage} label="Active topics pages" />
            </>
          )}
        </section>

        {/* Legacy Chapter Progress (if any completed) */}
        {legacyCompleted.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-800">Legacy Chapter Completions ({legacyCompleted.length})</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {visibleLegacy.map((entry) => (
                <Link key={entry.id} to={`/lessons/${entry.lesson.id}`}>
                  <Card hover className="border border-slate-200/80 bg-slate-50/70 !p-3 flex items-center gap-3">
                    <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{entry.lesson.name}</p>
                      <p className="truncate text-xs text-slate-500">{entry.lesson.chapter.subject.name} · {entry.lesson.chapter.name}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
            <Pagination page={safeLegacyPage} pageCount={legacyPageCount} onChange={setLegacyPage} label="Legacy completions pages" />
          </section>
        )}

        {/* Quick Actions */}
        <Card className="border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-[#FFFDF9] to-amber-50/70">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Continue your momentum</h3>
              <p className="text-sm text-slate-600">Jump back into lessons or test your mastery on a topic quiz.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => navigate('/subjects')}>Browse Curriculum</Button>
              <Button variant="primary" onClick={() => navigate('/test')}>Take a Topic Test</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ProgressPage;
