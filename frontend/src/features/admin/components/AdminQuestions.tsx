import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Filter, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../../../services/api';
import { useToast } from '../../../shared/hooks/useToast';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { Pagination } from '../../../shared/ui/Pagination';
import {
  btnDanger,
  btnPrimary,
  btnSoft,
  cardCls,
  difficultyChip,
  eyebrow,
  fieldLabel,
  h2Cls,
  inputCls,
  sectionLead,
} from './adminStyles';

type AdminQuestion = Awaited<ReturnType<typeof api.admin.getQuestions>>[number];
type CurriculumDomain = Awaited<ReturnType<typeof api.curriculum.getAll>>[number];

interface QuestionForm {
  subjectId: string;
  chapterId: string;
  topicId: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: string;
  difficulty: string;
  explanation: string;
}

const emptyForm = (): QuestionForm => ({
  subjectId: '',
  chapterId: '',
  topicId: '',
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: 'A',
  difficulty: 'MEDIUM',
  explanation: '',
});

const LETTERS = ['A', 'B', 'C', 'D'] as const;
const QUESTIONS_PER_PAGE = 20;

function TopicOptions({ curriculum, subjectId }: { curriculum: CurriculumDomain[]; subjectId?: string }) {
  return (
    <>
      {curriculum
        .filter((domain) => !subjectId || domain.id === subjectId)
        .flatMap((domain) =>
          domain.units.map((unit) => (
            <optgroup key={unit.id} label={`${domain.name} › ${unit.name}`}>
              {unit.topics.map((topic) => (
                <option key={topic.id} value={topic.id}>{topic.name}</option>
              ))}
            </optgroup>
          ))
        )}
    </>
  );
}

export function AdminQuestions() {
  const qc = useQueryClient();
  const toast = useToast();

  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [unclassified, setUnclassified] = useState(false);
  // The page is keyed by the filter set: changing a filter restarts at page 1
  // without a state-resetting effect.
  const filterKey = `${subjectId}|${chapterId}|${topicId}|${difficulty}|${unclassified}`;
  const [pageState, setPageState] = useState<{ key: string; page: number }>({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (next: number) => setPageState({ key: filterKey, page: next });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminQuestion | null>(null);
  const [form, setForm] = useState<QuestionForm>(emptyForm());
  const [pendingDelete, setPendingDelete] = useState<AdminQuestion | null>(null);

  const { data: subjects = [] } = useQuery({ queryKey: ['admin-subjects'], queryFn: api.admin.getSubjects });
  const { data: chapters = [] } = useQuery({
    queryKey: ['admin-chapters', subjectId],
    queryFn: () => api.admin.getChaptersBySubject(subjectId),
    enabled: !!subjectId,
  });
  const { data: formChapters = [] } = useQuery({
    queryKey: ['admin-chapters', form.subjectId],
    queryFn: () => api.admin.getChaptersBySubject(form.subjectId),
    enabled: !!form.subjectId && formOpen,
  });
  const { data: curriculum = [] } = useQuery({ queryKey: ['admin-curriculum'], queryFn: api.curriculum.getAll });
  const { data: questions = [], isLoading, isError, error } = useQuery({
    queryKey: ['admin-questions', subjectId, chapterId, difficulty, topicId, unclassified],
    queryFn: () =>
      api.admin.getQuestions(subjectId || undefined, chapterId || undefined, difficulty || undefined, {
        topicId: topicId || undefined,
        unclassified,
      }),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-questions'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const saveQuestion = useMutation({
    mutationFn: async () => {
      const payload = {
        subjectId: form.subjectId,
        chapterId: form.chapterId || undefined,
        topicId: form.topicId || null,
        questionText: form.questionText,
        optionA: form.optionA,
        optionB: form.optionB,
        optionC: form.optionC,
        optionD: form.optionD,
        correctAnswer: form.correctAnswer,
        difficulty: form.difficulty,
        explanation: form.explanation || undefined,
      };
      if (editing) {
        await api.admin.updateQuestion(editing.id, {
          questionText: payload.questionText,
          optionA: payload.optionA,
          optionB: payload.optionB,
          optionC: payload.optionC,
          optionD: payload.optionD,
          correctAnswer: payload.correctAnswer,
          difficulty: payload.difficulty,
          explanation: payload.explanation,
          topicId: payload.topicId,
        });
      } else {
        await api.admin.createQuestion(payload);
      }
    },
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm());
      setPage(1);
      toast.success(editing ? 'Question updated' : 'Question created');
    },
    onError: () => toast.error('Could not save the question'),
  });

  const deleteQuestion = useMutation({
    mutationFn: (id: string) => api.admin.deleteQuestion(id),
    onSuccess: () => {
      invalidate();
      setPendingDelete(null);
      toast.success('Question deleted');
    },
    onError: () => toast.error('Could not delete the question'),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (question: AdminQuestion) => {
    setEditing(question);
    setForm({
      subjectId: question.subject.id,
      chapterId: question.chapter?.id ?? '',
      topicId: question.topicId ?? '',
      questionText: question.questionText,
      optionA: question.optionA,
      optionB: question.optionB,
      optionC: question.optionC,
      optionD: question.optionD,
      correctAnswer: question.correctAnswer,
      difficulty: question.difficulty,
      explanation: question.explanation || '',
    });
    setFormOpen(true);
  };

  const formChaptersEnabled = !!form.subjectId;

  const activeFilters = [subjectId, chapterId, topicId, difficulty].filter(Boolean).length + (unclassified ? 1 : 0);

  const pageCount = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_PAGE));
  const safePage = Math.min(page, pageCount);
  const visibleQuestions = useMemo(
    () => questions.slice((safePage - 1) * QUESTIONS_PER_PAGE, safePage * QUESTIONS_PER_PAGE),
    [questions, safePage]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className={eyebrow}>Content</p>
          <h1 className={h2Cls}>Question bank</h1>
          <p className={sectionLead}>Create, edit, classify and delete questions.</p>
        </div>
        <button type="button" onClick={openCreate} className={btnPrimary}>
          <Plus size={15} /> Add question
        </button>
      </div>

      <div className={`${cardCls} space-y-3 p-4`}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
          <Filter size={13} /> Filters {activeFilters > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-amber-900">{activeFilters}</span>}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          <select
            value={subjectId}
            onChange={(event) => {
              setSubjectId(event.target.value);
              setChapterId('');
              setTopicId('');
            }}
            className={inputCls}
            aria-label="Filter by subject"
          >
            <option value="">All subjects</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
          <select
            value={chapterId}
            onChange={(event) => setChapterId(event.target.value)}
            disabled={!subjectId}
            className={inputCls}
            aria-label="Filter by chapter"
          >
            <option value="">All chapters</option>
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>{chapter.name}</option>
            ))}
          </select>
          <select value={topicId} onChange={(event) => setTopicId(event.target.value)} className={inputCls} aria-label="Filter by topic">
            <option value="">All topics</option>
            <TopicOptions curriculum={curriculum} subjectId={subjectId || undefined} />
          </select>
          <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} className={inputCls} aria-label="Filter by difficulty">
            <option value="">All difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={unclassified} onChange={(event) => setUnclassified(event.target.checked)} />
          Show only unclassified questions
        </label>
      </div>

      {isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Could not load questions: {(error as Error)?.message}
        </div>
      )}

      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {isLoading
          ? 'Loading…'
          : questions.length === 0
            ? '0 questions'
            : `Showing ${(safePage - 1) * QUESTIONS_PER_PAGE + 1}-${Math.min(safePage * QUESTIONS_PER_PAGE, questions.length)} of ${questions.length} questions`}
      </p>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          ))}
        </div>
      ) : questions.length === 0 ? (
        <div className={`${cardCls} px-4 py-14 text-center`}>
          <p className="text-sm font-semibold text-slate-700">No questions match these filters</p>
          <p className="mt-1 text-xs text-slate-500">Adjust the filters or add a new question.</p>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
          {visibleQuestions.map((question) => (
            <li key={question.id} className={`${cardCls} p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-relaxed text-slate-900">{question.questionText}</p>
                  <div className="mt-2 grid grid-cols-1 gap-1 text-xs text-slate-600 sm:grid-cols-2">
                    {LETTERS.map((letter) => {
                      const optionText = question[`option${letter}` as 'optionA' | 'optionB' | 'optionC' | 'optionD'];
                      const correct = question.correctAnswer === letter;
                      return (
                        <span key={letter} className={`flex items-start gap-1.5 rounded-lg px-2 py-1 ${correct ? 'bg-emerald-50 font-semibold text-emerald-900' : ''}`}>
                          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold ${correct ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>{letter}</span>
                          <span className="min-w-0 break-words">{optionText}</span>
                          {correct && <Check size={12} className="mt-0.5 shrink-0 text-emerald-700" />}
                        </span>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className={difficultyChip(question.difficulty)}>{question.difficulty}</span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {question.subject.name}
                      {question.chapter ? ` › ${question.chapter.name}` : ''}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${question.topic ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
                      {question.topic ? `${question.topic.unit.name} › ${question.topic.name}` : 'Unclassified'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col gap-1.5">
                  <button type="button" className={btnSoft} onClick={() => openEdit(question)}>
                    <Pencil size={12} /> Edit
                  </button>
                  <button type="button" className={btnDanger} onClick={() => setPendingDelete(question)}>
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <Pagination page={safePage} pageCount={pageCount} onChange={setPage} label="Question bank pages" />
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-4 w-full max-w-3xl rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5DDD0]/70 px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-slate-900">{editing ? 'Edit question' : 'New question'}</p>
                {editing && <p className="text-xs text-slate-500">{editing.subject.name}{editing.chapter ? ` › ${editing.chapter.name}` : ''}</p>}
              </div>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form
              className="space-y-4 px-5 py-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveQuestion.mutate();
              }}
            >
              {!editing && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={fieldLabel} htmlFor="q-subject">Subject *</label>
                    <select
                      id="q-subject"
                      required
                      value={form.subjectId}
                      onChange={(event) => setForm((f) => ({ ...f, subjectId: event.target.value, chapterId: '', topicId: '' }))}
                      className={inputCls}
                    >
                      <option value="">Select subject</option>
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>{subject.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={fieldLabel} htmlFor="q-chapter">Chapter</label>
                    <select
                      id="q-chapter"
                      value={form.chapterId}
                      onChange={(event) => setForm((f) => ({ ...f, chapterId: event.target.value }))}
                      disabled={!formChaptersEnabled}
                      className={inputCls}
                    >
                      <option value="">No chapter</option>
                      {formChapters.map((chapter) => (
                        <option key={chapter.id} value={chapter.id}>{chapter.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className={fieldLabel} htmlFor="q-topic">Curriculum topic</label>
                <select id="q-topic" value={form.topicId} onChange={(event) => setForm((f) => ({ ...f, topicId: event.target.value }))} className={inputCls}>
                  <option value="">Unclassified</option>
                  <TopicOptions curriculum={curriculum} subjectId={form.subjectId || undefined} />
                </select>
                <p className="mt-1 text-[11px] text-slate-500">Only assign a topic when it is verified for this question.</p>
              </div>

              <div>
                <label className={fieldLabel} htmlFor="q-text">Question text *</label>
                <textarea
                  id="q-text"
                  required
                  rows={3}
                  value={form.questionText}
                  onChange={(event) => setForm((f) => ({ ...f, questionText: event.target.value }))}
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {LETTERS.map((letter) => {
                  const key = `option${letter}` as 'optionA' | 'optionB' | 'optionC' | 'optionD';
                  const isCorrect = form.correctAnswer === letter;
                  return (
                    <div key={letter} className={`rounded-xl border p-2.5 ${isCorrect ? 'border-emerald-300 bg-emerald-50/60' : 'border-[#E5DDD0] bg-white'}`}>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700" htmlFor={`q-option-${letter}`}>Option {letter} *</label>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, correctAnswer: letter }))}
                          aria-pressed={isCorrect}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide transition-colors ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-emerald-300 hover:text-emerald-700'
                          }`}
                        >
                          {isCorrect ? <><Check size={10} /> Correct</> : 'Mark correct'}
                        </button>
                      </div>
                      <input
                        id={`q-option-${letter}`}
                        required
                        type="text"
                        value={form[key]}
                        onChange={(event) => setForm((f) => ({ ...f, [key]: event.target.value }))}
                        className={inputCls}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className={fieldLabel}>Correct answer *</span>
                  <div className="flex gap-1.5">
                    {LETTERS.map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, correctAnswer: letter }))}
                        aria-pressed={form.correctAnswer === letter}
                        className={`h-9 flex-1 rounded-lg border text-sm font-bold transition-colors ${
                          form.correctAnswer === letter
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-[#E5DDD0] bg-white text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className={fieldLabel}>Difficulty *</span>
                  <div className="flex gap-1.5">
                    {['EASY', 'MEDIUM', 'HARD'].map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, difficulty: level }))}
                        aria-pressed={form.difficulty === level}
                        className={`h-9 flex-1 rounded-lg border text-xs font-bold uppercase tracking-wide transition-colors ${
                          form.difficulty === level
                            ? level === 'EASY'
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : level === 'HARD'
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-amber-500 bg-amber-500 text-white'
                            : 'border-[#E5DDD0] bg-white text-slate-600 hover:border-amber-300'
                        }`}
                      >
                        {level === 'EASY' ? 'Easy' : level === 'MEDIUM' ? 'Medium' : 'Hard'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className={fieldLabel} htmlFor="q-explanation">Explanation</label>
                <textarea
                  id="q-explanation"
                  rows={2}
                  value={form.explanation}
                  onChange={(event) => setForm((f) => ({ ...f, explanation: event.target.value }))}
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div className="flex gap-2 border-t border-[#E5DDD0]/70 pt-3">
                <button type="submit" disabled={saveQuestion.isPending} className={`${btnPrimary} flex-1`}>
                  {saveQuestion.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create question'}
                </button>
                <button type="button" onClick={() => setFormOpen(false)} className={`${btnSoft} min-h-[40px] flex-1 px-4 text-sm`}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title="Delete this question?"
        description="It will be removed from the question bank and from any future test creation. This cannot be undone."
        confirmLabel="Delete question"
        isLoading={deleteQuestion.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteQuestion.mutate(pendingDelete.id)}
      />
    </div>
  );
}
