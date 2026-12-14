import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, ClipboardList, Clock3 } from 'lucide-react';
import { api } from '../../../services/api';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Pagination } from '../../../shared/ui/Pagination';
import { SkeletonCard } from '../../../shared/ui/Skeleton';

const LESSONS_PER_PAGE = 4;

export default function TopicLessonsPage() {
  const { topicId = '' } = useParams<{ topicId: string }>();
  // The page is keyed by topic: a new topic always starts on page 1 without
  // needing a state-resetting effect.
  const [pageState, setPageState] = useState<{ key: string; page: number }>({ key: topicId, page: 1 });
  const page = pageState.key === topicId ? pageState.page : 1;
  const setPage = (next: number) => setPageState({ key: topicId, page: next });
  const { data, isLoading, isError } = useQuery({
    queryKey: ['curriculum-topic-lessons', topicId],
    queryFn: () => api.curriculum.getTopicLessons(topicId),
    enabled: Boolean(topicId),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 px-4 py-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Card>
          <p className="text-rose-800">Could not load this topic’s lessons.</p>
          <Link className="mt-3 inline-block text-indigo-700 underline" to="/subjects">Return to Learn</Link>
        </Card>
      </main>
    );
  }

  const done = data.lessons.filter((lesson) => lesson.completed).length;
  const pct = data.lessons.length ? Math.round((done / data.lessons.length) * 100) : 0;

  const pageCount = Math.max(1, Math.ceil(data.lessons.length / LESSONS_PER_PAGE));
  const safePage = Math.min(page, pageCount);
  const visibleLessons = data.lessons.slice((safePage - 1) * LESSONS_PER_PAGE, safePage * LESSONS_PER_PAGE);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6 lg:py-8">
      <Link to={`/learn/${data.topic.domainKey}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 hover:bg-white hover:text-slate-900">
        <ArrowLeft size={17} /> Back to {data.topic.domainName}
      </Link>

      <header className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
              <BookOpen size={14} /> {data.topic.domainName} · {data.topic.unitName}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{data.topic.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="rounded-full bg-white/90 px-3 py-1 font-medium border border-slate-200/80">
                {done} of {data.lessons.length} lessons completed ({pct}%)
              </span>
            </div>
          </div>
          <Link className="shrink-0" to={`/test?domainId=${encodeURIComponent(data.topic.domainId)}&topicId=${encodeURIComponent(data.topic.id)}`}>
            <Button variant="primary" size="lg">
              <ClipboardList className="mr-2 h-4 w-4" /> Practice this Topic
            </Button>
          </Link>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-200/80">
          <div className="h-full rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2" aria-label="Lessons">
        {visibleLessons.map((lesson, index) => (
          <Link
            key={lesson.id}
            to={`/lessons/${lesson.id}`}
            className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className={`flex h-full items-center gap-4 rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${
              lesson.completed
                ? 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/50 to-[#FFFDF9]'
                : 'border-slate-200/90 bg-[#FFFDF9] hover:border-indigo-300'
            }`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                lesson.completed
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-indigo-50 text-indigo-700'
              }`}>
                {lesson.completed ? <CheckCircle2 size={20} /> : <Circle size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Lesson {lesson.topicOrderIndex ?? (safePage - 1) * LESSONS_PER_PAGE + index + 1}
                </p>
                <h2 className="mt-0.5 font-semibold text-slate-900 group-hover:text-indigo-800">{lesson.name}</h2>
                <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <span className={lesson.completed ? 'font-medium text-emerald-700' : ''}>
                    {lesson.completed ? 'Completed' : 'Ready to study'}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1"><Clock3 size={12} /> {lesson.duration} min</span>
                </p>
              </div>
              <ArrowRight className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600" size={18} />
            </div>
          </Link>
        ))}
        {data.lessons.length === 0 && (
          <Card className="sm:col-span-2">
            <p className="text-sm text-slate-600">There are no lessons assigned to this topic yet.</p>
          </Card>
        )}
      </section>

      <Pagination page={safePage} pageCount={pageCount} onChange={setPage} label="Lessons pages" />
    </main>
  );
}
