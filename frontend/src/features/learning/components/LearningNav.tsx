import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, Brain, Calculator, CheckCircle2, Circle, Layers } from 'lucide-react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { getLearningDomainName } from '../data/aptitudeSyllabus';

interface LearningNavProps {
  currentSubjectId?: string;
  currentChapterId?: string;
  currentLessonId?: string;
  currentTopicId?: string | null;
}

const getDomainIcon = (name?: string) => {
  const lower = (name || '').toLowerCase();
  if (lower.includes('math') || lower.includes('quant')) return Calculator;
  if (lower.includes('logic')) return Brain;
  return BookOpen;
};

export const LearningNav = ({ currentSubjectId, currentChapterId, currentLessonId, currentTopicId }: LearningNavProps) => {
  const location = useLocation();
  const isTopicMode = Boolean(currentTopicId);

  const { data: curriculum } = useQuery({
    queryKey: ['curriculum'],
    queryFn: api.curriculum.getAll,
    enabled: isTopicMode,
  });

  const { data: topicData } = useQuery({
    queryKey: ['curriculum-topic-lessons', currentTopicId],
    queryFn: () => api.curriculum.getTopicLessons(currentTopicId!),
    enabled: isTopicMode,
  });

  const { data: subjects } = useQuery({
    queryKey: [QUERY_KEYS.SUBJECTS],
    queryFn: api.subjects.getAll,
    enabled: !isTopicMode,
  });

  const { data: chapters } = useQuery({
    queryKey: [QUERY_KEYS.CHAPTERS, currentSubjectId],
    queryFn: () => api.chapters.getBySubject(currentSubjectId!),
    enabled: !isTopicMode && !!currentSubjectId,
  });

  const { data: lessons } = useQuery({
    queryKey: [QUERY_KEYS.LESSONS, currentChapterId],
    queryFn: () => api.lessons.getByChapter(currentChapterId!),
    enabled: !isTopicMode && !!currentChapterId,
  });

  if (isTopicMode) {
    const activeDomain = curriculum?.find((d) => d.id === (topicData?.topic.domainId ?? currentSubjectId));
    const activeUnit = activeDomain?.units.find((u) => u.id === topicData?.topic.unitId);
    const topicLessons = topicData?.lessons ?? [];
    const completedCount = topicLessons.filter((l) => l.completed).length;
    const topicPct = topicLessons.length ? Math.round((completedCount / topicLessons.length) * 100) : 0;

    return (
      <aside className="w-72 shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1" aria-label="Unit and lesson navigation">
        {topicLessons.length > 0 && (
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FCFBF7] p-4 shadow-sm">
            {activeDomain && (
              <Link
                to={`/learn/${activeDomain.key}`}
                className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-700 transition-colors"
              >
                <ArrowLeft size={13} />
                <span>Back to {activeDomain.name}</span>
              </Link>
            )}

            <div className="mb-3 border-b border-[#EFE7DA] pb-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-700">
                {activeUnit?.name ?? 'Current Unit'}
              </p>
              <h3 className="mt-0.5 text-sm font-bold text-slate-900">{topicData?.topic.name}</h3>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                <span>{completedCount} of {topicLessons.length} completed</span>
                <span className="font-semibold tabular-nums text-indigo-700">{topicPct}%</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${topicPct}%` }} />
              </div>
            </div>

            <div className="space-y-1 max-h-[calc(100vh-17rem)] overflow-y-auto pr-1">
              {topicLessons.map((lesson, idx) => {
                const active = lesson.id === currentLessonId;
                const orderNum = lesson.topicOrderIndex ?? idx + 1;
                return (
                  <Link
                    key={lesson.id}
                    to={`/lessons/${lesson.id}`}
                    className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-all ${
                      active
                        ? 'bg-indigo-700 font-semibold text-white shadow-sm'
                        : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                    }`}
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : lesson.completed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200/80 text-slate-600'
                    }`}>
                      {lesson.completed ? '✓' : orderNum}
                    </span>
                    <span className="flex-1 truncate leading-4">{lesson.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </aside>
    );
  }

  // Legacy Subject -> Chapter -> Lesson sidebar
  const currentSubject = subjects?.find(s => s.id === currentSubjectId);
  const currentChapter = chapters?.find(c => c.id === currentChapterId);
  const isActive = (path: string) => location.pathname === path;
  console.debug('Navigation context:', { currentSubject, currentChapter, isActive });

  return (
    <aside className="w-72 shrink-0 space-y-4 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1" aria-label="Legacy chapter navigation">
      <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 via-[#FFFDF9] to-sky-50/60 p-4 shadow-sm">
        <p className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
          <Layers size={14} /> Subjects
        </p>
        <div className="space-y-1">
          {subjects?.map((subject) => {
            const Icon = getDomainIcon(subject.name);
            const active = subject.id === currentSubjectId;
            return (
              <Link
                key={subject.id}
                to={`/subjects/${subject.id}/chapters`}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-all ${
                  active ? 'bg-slate-900 font-semibold text-white shadow-sm' : 'text-slate-700 hover:bg-white/90'
                }`}
              >
                <Icon size={15} className={active ? 'text-amber-300' : 'text-slate-500'} />
                <span className="flex-1 truncate">{getLearningDomainName(subject.name)}</span>
                {subject.progress === 100 && <CheckCircle2 size={14} className={active ? 'text-emerald-300' : 'text-emerald-600'} />}
              </Link>
            );
          })}
        </div>
      </div>

      {currentSubjectId && chapters && (
        <div className="rounded-2xl border border-slate-200/90 bg-[#FCFBF7] p-4 shadow-sm">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-700">Chapters</p>
          <div className="space-y-1">
            {chapters.map((chapter) => {
              const active = chapter.id === currentChapterId;
              return (
                <Link
                  key={chapter.id}
                  to={`/chapters/${chapter.id}/lessons`}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-all ${
                    active ? 'bg-indigo-700 font-semibold text-white shadow-sm' : 'text-slate-700 hover:bg-amber-50/70'
                  }`}
                >
                  <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                    {chapter.order}
                  </span>
                  <span className="flex-1 truncate">{chapter.name}</span>
                  {chapter.progress === 100 && <CheckCircle2 size={13} />}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {currentChapterId && lessons && (
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Lessons</p>
          <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
            {lessons.map((lesson) => {
              const active = lesson.id === currentLessonId;
              return (
                <Link
                  key={lesson.id}
                  to={`/lessons/${lesson.id}`}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    active ? 'bg-indigo-100 font-semibold text-indigo-900' : 'text-slate-700 hover:bg-white'
                  }`}
                >
                  {lesson.completed ? <CheckCircle2 size={13} className="shrink-0 text-emerald-600" /> : <Circle size={13} className="shrink-0 text-slate-400" />}
                  <span className="flex-1 truncate">{lesson.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
