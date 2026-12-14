import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { useToast } from '../../../shared/hooks/useToast';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { LearningNav } from '../components/LearningNav';
import { LessonContent } from '../components/LessonContent';

interface LessonDetails {
  id: string;
  name: string;
  content: string;
  order: number;
  duration?: number;
  completed: boolean;
  chapterId?: string;
  topicId?: string | null;
  topicOrderIndex?: number | null;
  chapter?: {
    id?: string;
    subjectId?: string;
    subject?: { id: string; name?: string };
  };
}

const LessonDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: lesson, isLoading } = useQuery({
    queryKey: [QUERY_KEYS.LESSONS, id],
    queryFn: () => api.lessons.getById(id!) as Promise<LessonDetails>,
  });

  const { data: topicLessonsData } = useQuery({
    queryKey: ['curriculum-topic-lessons', lesson?.topicId],
    queryFn: () => api.curriculum.getTopicLessons(lesson!.topicId!),
    enabled: Boolean(lesson?.topicId),
  });

  const topicLessons = topicLessonsData?.lessons ?? [];
  const currentTopicIndex = topicLessons.findIndex((item) => item.id === id);
  const prevLesson = currentTopicIndex > 0 ? topicLessons[currentTopicIndex - 1] : null;
  const nextLesson =
    currentTopicIndex >= 0 && currentTopicIndex < topicLessons.length - 1
      ? topicLessons[currentTopicIndex + 1]
      : null;

  const chapterId = lesson?.chapterId || lesson?.chapter?.id;
  const subjectId = lesson?.chapter?.subjectId || lesson?.chapter?.subject?.id;
  const returnToLessons = () =>
    lesson?.topicId ? navigate(`/learn/topics/${lesson.topicId}/lessons`) : navigate(-1);

  const markCompleteMutation = useMutation({
    mutationFn: () => api.lessons.markComplete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.LESSONS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.CHAPTERS] });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.SUBJECTS] });
      queryClient.invalidateQueries({ queryKey: ['curriculum'] });
      queryClient.invalidateQueries({ queryKey: ['curriculum-topic-lessons'] });
      toast.success('Lesson marked as complete!');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] sm:h-[calc(100dvh-4.5rem)] max-w-[1440px] flex-col overflow-hidden px-2 py-2 sm:px-5 sm:py-2.5 xl:flex-row xl:gap-5">
      <div className="hidden xl:block xl:shrink-0 xl:overflow-y-auto">
        <LearningNav
          currentSubjectId={subjectId}
          currentChapterId={chapterId}
          currentLessonId={id}
          currentTopicId={lesson?.topicId}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact single-row top bar so the 3D book fills the viewport */}
        <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DDD0] bg-[#FFFDF9]/95 px-3 py-1.5 shadow-2xs">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={returnToLessons}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#E5DDD0] bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-amber-50"
            >
              ← Lessons
            </button>
            <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
              L{lesson?.topicId ? (lesson.topicOrderIndex ?? lesson.order) : lesson?.order}
            </span>
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
              {lesson?.name}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {lesson?.topicId && prevLesson && (
              <Link
                to={`/lessons/${prevLesson.id}`}
                className="hidden h-7 items-center rounded-lg border border-[#E5DDD0] bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-amber-50 sm:inline-flex"
                title={prevLesson.name}
              >
                ← Prev
              </Link>
            )}
            {lesson?.topicId && nextLesson && (
              <Link
                to={`/lessons/${nextLesson.id}`}
                className="hidden h-7 items-center rounded-lg border border-[#E5DDD0] bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-amber-50 sm:inline-flex"
                title={nextLesson.name}
              >
                Next →
              </Link>
            )}
            {!lesson?.completed ? (
              <button
                type="button"
                onClick={() => markCompleteMutation.mutate()}
                disabled={markCompleteMutation.isPending}
                className="inline-flex h-7 items-center rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {markCompleteMutation.isPending ? 'Saving…' : 'Complete ✓'}
              </button>
            ) : (
              <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700">
                <AppIcon glyph="✅" /> Done
              </span>
            )}
            {lesson?.topicId && (
              <Link
                to={`/test?domainId=${encodeURIComponent(topicLessonsData?.topic.domainId ?? subjectId ?? '')}&topicId=${encodeURIComponent(lesson.topicId)}`}
                className="inline-flex h-7 items-center rounded-lg bg-indigo-700 px-2.5 text-xs font-semibold text-white hover:bg-indigo-800"
              >
                Practice →
              </Link>
            )}
          </div>
        </div>

        {/* 3D Book Container */}
        <div className="flex min-h-0 flex-1 flex-col">
          {lesson?.content?.trim() ? (
            <LessonContent key={lesson.id} content={lesson.content} title={lesson.name} />
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9]">
              <p className="text-sm text-slate-500">Lesson content hasn’t been added yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LessonDetailPage;
