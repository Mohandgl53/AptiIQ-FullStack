import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronDown, ChevronRight, FolderTree, Layers, Library, Search } from 'lucide-react';
import { api } from '../../../services/api';
import { useToast } from '../../../shared/hooks/useToast';
import { cardCls, eyebrow, h2Cls, inputCls, sectionLead } from './adminStyles';

export function AdminCurriculum() {
  const qc = useQueryClient();
  const toast = useToast();
  const [domainId, setDomainId] = useState('');
  const [unclassifiedOnly, setUnclassifiedOnly] = useState(true);
  const [expandedDomain, setExpandedDomain] = useState<string | null>(null);
  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);
  const [chapterSubjectId, setChapterSubjectId] = useState<string | null>(null);

  const { data: curriculum = [] } = useQuery({ queryKey: ['admin-curriculum'], queryFn: api.curriculum.getAll });
  const { data: subjects = [] } = useQuery({ queryKey: ['admin-subjects'], queryFn: api.admin.getSubjects });
  const { data: lessons = [], isLoading: lessonsLoading } = useQuery({
    queryKey: ['admin-lessons-classification', unclassifiedOnly, domainId],
    queryFn: () =>
      api.admin.getLessonsForClassification({
        subjectId: domainId || undefined,
        unclassified: unclassifiedOnly,
      }),
  });
  const { data: chapters = [], isLoading: chaptersLoading } = useQuery({
    queryKey: ['admin-chapters', chapterSubjectId],
    queryFn: () => api.admin.getChaptersBySubject(chapterSubjectId!),
    enabled: !!chapterSubjectId,
  });

  const assignLessonTopic = useMutation({
    mutationFn: ({ lessonId, topicId }: { lessonId: string; topicId: string | null }) =>
      api.admin.setLessonTopic(lessonId, topicId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-lessons-classification'] });
      qc.invalidateQueries({ queryKey: ['admin-curriculum'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
      toast.success('Lesson assigned');
    },
    onError: () => toast.error('Could not assign the topic'),
  });

  const totalTopics = curriculum.reduce((sum, domain) => sum + domain.topicCount, 0);
  const totalUnits = curriculum.reduce((sum, domain) => sum + domain.units.length, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className={eyebrow}>Structure</p>
        <h1 className={h2Cls}>Curriculum &amp; lessons</h1>
        <p className={sectionLead}>
          The canonical Domain → Unit → Topic map, lesson assignment, and the legacy chapter inventory.
        </p>
      </div>

      {/* Curriculum map */}
      <section className={`${cardCls} p-5`}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FolderTree size={15} className="text-amber-700" /> Curriculum map
          </h2>
          <p className="text-xs text-slate-500">{curriculum.length} domains · {totalUnits} units · {totalTopics} topics</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {curriculum.map((domain) => (
            <div key={domain.id} className="rounded-xl border border-[#E5DDD0] bg-[#FAF8F4] p-4">
              <p className="font-semibold text-slate-900">{domain.name}</p>
              <p className="mt-1 text-xs text-slate-600">{domain.units.length} units · {domain.topicCount} topics</p>
              <button
                type="button"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                onClick={() => setExpandedDomain(expandedDomain === domain.id ? null : domain.id)}
              >
                {expandedDomain === domain.id ? 'Hide units' : 'Explore units'}
                {expandedDomain === domain.id ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            </div>
          ))}
        </div>

        {expandedDomain && (() => {
          const domain = curriculum.find((item) => item.id === expandedDomain);
          if (!domain) return null;
          return (
            <div className="mt-4 space-y-2 rounded-xl border border-[#E5DDD0] p-3">
              {domain.units.map((unit) => (
                <div key={unit.id} className="rounded-lg border border-[#E5DDD0]/70 bg-white">
                  <button
                    type="button"
                    onClick={() => setExpandedUnit(expandedUnit === unit.id ? null : unit.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-semibold text-slate-800"
                  >
                    <span className="flex items-center gap-2"><Layers size={13} className="text-indigo-600" /> {unit.name}</span>
                    <span className="flex items-center gap-2 text-xs font-normal text-slate-500">
                      {unit.topics.length} topics
                      {expandedUnit === unit.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </span>
                  </button>
                  {expandedUnit === unit.id && (
                    <div className="flex flex-wrap gap-1.5 border-t border-[#E5DDD0]/60 px-3 py-2">
                      {unit.topics.map((topic) => (
                        <span key={topic.id} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {topic.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
      </section>

      {/* Lesson assignment */}
      <section className={`${cardCls} p-5`}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen size={15} className="text-emerald-700" /> Lesson assignment
            </h2>
            <p className="mt-1 text-xs text-slate-500">Only assign a topic when the match is known - nothing is inferred from chapter names.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select value={domainId} onChange={(event) => setDomainId(event.target.value)} className={`${inputCls} w-auto`} aria-label="Filter lessons by domain">
              <option value="">All domains</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
            <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5DDD0] bg-white px-3 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={unclassifiedOnly} onChange={(event) => setUnclassifiedOnly(event.target.checked)} />
              Unclassified only
            </label>
          </div>
        </div>

        {lessonsLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}
          </div>
        ) : lessons.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5DDD0] bg-[#FAF8F4] px-4 py-10 text-center text-sm text-slate-500">
            No lessons match this filter.
          </p>
        ) : (
          <ul className="space-y-2">
            {lessons.map((lesson) => {
              const domain = curriculum.find((item) => item.id === lesson.chapter.subjectId);
              return (
                <li key={lesson.id} className="grid gap-2 rounded-xl border border-[#E5DDD0] bg-white px-3 py-2.5 sm:grid-cols-[1fr_minmax(220px,340px)] sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{lesson.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lesson.chapter.subject.name} › {lesson.chapter.name} ·{' '}
                      <span className={lesson.topic ? 'font-medium text-emerald-700' : 'font-medium text-amber-700'}>
                        {lesson.topic ? lesson.topic.name : 'Unclassified'}
                      </span>
                    </p>
                  </div>
                  <select
                    aria-label={`Assign topic for ${lesson.name}`}
                    value={lesson.topicId ?? ''}
                    disabled={assignLessonTopic.isPending}
                    onChange={(event) => assignLessonTopic.mutate({ lessonId: lesson.id, topicId: event.target.value || null })}
                    className={inputCls}
                  >
                    <option value="">Unclassified</option>
                    {domain?.units.map((unit) => (
                      <optgroup key={unit.id} label={unit.name}>
                        {unit.topics.map((topic) => (
                          <option key={topic.id} value={topic.id}>{topic.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Legacy chapter inventory */}
      <section className={`${cardCls} p-5`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Library size={15} className="text-indigo-700" /> Legacy chapter inventory
          </h2>
          <p className="text-xs text-slate-500">Old chapter grouping still used by some tests.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <div key={subject.id} className="rounded-xl border border-[#E5DDD0] bg-[#FAF8F4] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{subject.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{subject._count.chapters} chapters · {subject._count.questions} questions</p>
                </div>
                <button
                  type="button"
                  onClick={() => setChapterSubjectId(chapterSubjectId === subject.id ? null : subject.id)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                  aria-label={`Toggle chapters for ${subject.name}`}
                >
                  {chapterSubjectId === subject.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>
              </div>
              {chapterSubjectId === subject.id && (
                <div className="mt-2 space-y-1.5">
                  {chaptersLoading ? (
                    <p className="text-xs text-slate-500">Loading chapters…</p>
                  ) : chapters.length === 0 ? (
                    <p className="text-xs text-slate-500">No chapters</p>
                  ) : (
                    chapters.map((chapter) => (
                      <div key={chapter.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs">
                        <span className="truncate text-slate-700">{chapter.name}</span>
                        <span className="shrink-0 text-slate-400">{chapter._count.lessons} L · {chapter._count.questions} Q</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <p className="flex items-center gap-1.5 pb-2 text-xs text-slate-400">
        <Search size={12} /> Changes here apply immediately to the student learning experience.
      </p>
    </div>
  );
}
