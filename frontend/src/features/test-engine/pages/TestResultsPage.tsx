import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Lightbulb,
  MinusCircle,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { api } from '../../../services/api';
import { getErrorMessage } from '../../../shared/utils/errors';
import { Button } from '../../../shared/ui/Button';
import { MathText } from '../../../shared/ui/MathText';
import { QuestionContent } from '../../../shared/ui/QuestionContent';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const OPTION_KEYS = ['optionA', 'optionB', 'optionC', 'optionD'] as const;

function getOptionText(q: { optionA: string; optionB: string; optionC: string; optionD: string }, letter: string): string {
  const idx = OPTION_LETTERS.indexOf(letter as typeof OPTION_LETTERS[number]);
  return idx >= 0 ? q[OPTION_KEYS[idx]] : '';
}

const RING_R = 54;
const RING_CIRC = 2 * Math.PI * RING_R;

function scoreTheme(pct: number) {
  if (pct >= 80)
    return {
      ring: '#059669',
      text: 'text-emerald-700',
      chip: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      glow: 'from-emerald-50/80 via-[#FFFDF9] to-teal-50/50',
      label: 'Excellent work',
    };
  if (pct >= 60)
    return {
      ring: '#d97706',
      text: 'text-amber-700',
      chip: 'bg-amber-50 text-amber-900 border-amber-200',
      glow: 'from-amber-50/80 via-[#FFFDF9] to-orange-50/40',
      label: 'Keep practising',
    };
  if (pct >= 40)
    return {
      ring: '#d97706',
      text: 'text-amber-700',
      chip: 'bg-amber-50 text-amber-900 border-amber-200',
      glow: 'from-amber-50/70 via-[#FFFDF9] to-rose-50/40',
      label: 'Room to improve',
    };
  return {
    ring: '#e11d48',
    text: 'text-rose-700',
    chip: 'bg-rose-50 text-rose-800 border-rose-200',
    glow: 'from-rose-50/70 via-[#FFFDF9] to-orange-50/40',
    label: 'Needs improvement',
  };
}

const barTone = (pct: number) => (pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-400' : 'bg-rose-400');
const barText = (pct: number) => (pct >= 70 ? 'text-emerald-700' : pct >= 50 ? 'text-amber-700' : 'text-rose-700');

type BreakdownRow = { name: string; correct: number; total: number };

function BreakdownBars({ rows, empty }: { rows: BreakdownRow[]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="space-y-3.5">
      {rows.map((row) => {
        const pct = row.total ? Math.round((row.correct / row.total) * 100) : 0;
        return (
          <li key={row.name}>
            <div className="mb-1 flex items-center justify-between gap-3">
              <span className="truncate text-sm font-medium text-slate-700">{row.name}</span>
              <span className={`shrink-0 text-xs font-bold tabular-nums ${barText(pct)}`}>
                {row.correct}/{row.total} · {pct}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200/80" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={row.name}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className={`h-full rounded-full ${barTone(pct)}`}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const TestResultsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showReview, setShowReview] = useState(true);
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');

  const { data: result, isLoading, error } = useQuery({
    queryKey: ['test-result', id],
    queryFn: () => api.tests.getResult(id!),
    enabled: !!id,
    retry: 1,
  });

  const summary = useMemo(() => {
    if (!result) return null;
    const total = result.totalQuestions;
    const correct = result.testAnswers.filter((a) => a.isCorrect === true).length;
    // Unanswered questions are stored with isCorrect=false, so a false flag
    // alone does not mean the question was answered wrongly.
    const incorrect = result.testAnswers.filter((a) => a.isCorrect === false && Boolean(a.selectedAnswer)).length;
    const skipped = Math.max(0, total - correct - incorrect);
    const pct = Math.round(Number(result.score ?? 0));
    return { total, correct, incorrect, skipped, pct, timeTaken: result.durationSeconds ? Math.ceil(result.durationSeconds / 60) : null };
  }, [result]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-medium text-slate-600">Loading results…</p>
        </div>
      </div>
    );
  }

  if (!result || !summary) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <MinusCircle size={40} className="mx-auto mb-4 text-slate-400" />
        <p className="mb-2 text-xl font-bold text-slate-800">Results not found</p>
        {error && <p className="mb-4 text-sm text-rose-600">{getErrorMessage(error, 'Could not load test results')}</p>}
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>Dashboard</Button>
          <Button variant="primary" onClick={() => navigate('/analytics')}>View Analytics</Button>
        </div>
      </div>
    );
  }

  const { pct, correct, incorrect, skipped, total, timeTaken } = summary;
  const theme = scoreTheme(pct);
  const scopeLabels: Record<string, string> = {
    TOPIC: 'Topic Test',
    TOPICS: 'Multi-Topic Test',
    UNIT: 'Unit Test',
    DOMAIN: 'Domain Test',
    LEGACY_CHAPTER: 'Chapter Test',
    ALL: 'Full-Length Test',
  };

  const topicMap: Record<string, { correct: number; total: number }> = {};
  const subjectMap: Record<string, { correct: number; total: number }> = {};
  for (const ans of result.testAnswers) {
    const topicName = ans.topicNameSnapshot || ans.topic?.name;
    if (topicName) {
      topicMap[topicName] = topicMap[topicName] || { correct: 0, total: 0 };
      topicMap[topicName].total++;
      if (ans.isCorrect) topicMap[topicName].correct++;
    }
    const subj = ans.question.subject?.name || 'General';
    subjectMap[subj] = subjectMap[subj] || { correct: 0, total: 0 };
    subjectMap[subj].total++;
    if (ans.isCorrect) subjectMap[subj].correct++;
  }
  const topicRows = Object.entries(topicMap).map(([name, d]) => ({ name, ...d }));
  const subjectRows = Object.entries(subjectMap).map(([name, d]) => ({ name, ...d }));

  const filteredAnswers = result.testAnswers.filter((a) => {
    if (filter === 'correct') return a.isCorrect === true;
    if (filter === 'wrong') return a.isCorrect === false && Boolean(a.selectedAnswer);
    if (filter === 'skipped') return !a.selectedAnswer;
    return true;
  });

  const filterOptions = [
    { id: 'all' as const, label: 'All', count: total },
    { id: 'correct' as const, label: 'Correct', count: correct },
    { id: 'wrong' as const, label: 'Wrong', count: incorrect },
    { id: 'skipped' as const, label: 'Skipped', count: skipped },
  ];

  const scopeTitle = result.scopeNameSnapshot
    ? `${result.scopeNameSnapshot}${result.scopeType && scopeLabels[result.scopeType] ? ` · ${scopeLabels[result.scopeType]}` : ''}`
    : `${result.subject?.name || result.testType} Test`;

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-3 py-6 sm:px-5">
      {/* Score hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={`overflow-hidden rounded-2xl border border-[#E5DDD0] bg-gradient-to-br ${theme.glow} p-5 shadow-sm sm:p-7`}
      >
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 132 132" className="h-32 w-32 -rotate-90" aria-hidden="true">
              <circle cx="66" cy="66" r={RING_R} fill="none" stroke="#E5DDD0" strokeWidth="10" />
              <motion.circle
                cx="66"
                cy="66"
                r={RING_R}
                fill="none"
                stroke={theme.ring}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_CIRC}
                initial={{ strokeDashoffset: RING_CIRC }}
                animate={{ strokeDashoffset: RING_CIRC * (1 - pct / 100) }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.15 }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-black tabular-nums ${theme.text}`}>{pct}%</span>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Score</span>
            </div>
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-white/80 px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
              <Trophy size={12} /> Test complete
            </p>
            <h1 className="mt-2 truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{scopeTitle}</h1>
            <p className={`mt-1 text-sm font-semibold ${theme.text}`}>{theme.label}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${theme.chip}`}>
                <Target size={12} /> {correct} of {total} correct
              </span>
              {timeTaken !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  <Clock3 size={12} /> {timeTaken} min
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Correct', value: correct, Icon: CheckCircle2, tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-700' },
          { label: 'Wrong', value: incorrect, Icon: XCircle, tone: 'border-rose-200 bg-rose-50/70 text-rose-700' },
          { label: 'Skipped', value: skipped, Icon: MinusCircle, tone: 'border-slate-200 bg-slate-50 text-slate-500' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className={`rounded-2xl border p-3 text-center sm:p-4 ${stat.tone}`}
          >
            <stat.Icon size={20} className="mx-auto mb-1" />
            <p className="text-2xl font-black tabular-nums sm:text-3xl">{stat.value}</p>
            <p className="text-[11px] font-semibold uppercase tracking-wide">{stat.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Breakdowns */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className={`grid gap-4 ${subjectRows.length > 1 ? 'md:grid-cols-2' : ''}`}
      >
        {subjectRows.length > 1 && (
          <section className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
              <BarChart3 size={15} className="text-indigo-700" /> Subject breakdown
            </h2>
            <BreakdownBars rows={subjectRows} empty="No subject data for this test." />
          </section>
        )}
        <section className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Target size={15} className="text-amber-700" /> Topic breakdown
          </h2>
          <BreakdownBars rows={topicRows} empty="No topic tags on this test's questions yet." />
        </section>
      </motion.div>

      {/* Question review */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-5 shadow-sm"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            Question review
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200/80">
              {total}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => setShowReview((v) => !v)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E5DDD0] bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50"
            aria-expanded={showReview}
          >
            {showReview ? <>Hide <ChevronUp size={14} /></> : <>Show <ChevronDown size={14} /></>}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter questions">
          {filterOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              aria-pressed={filter === option.id}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                filter === option.id
                  ? 'border-slate-900 bg-slate-900 text-[#FFFDF9]'
                  : 'border-[#E5DDD0] bg-white text-slate-600 hover:border-amber-300 hover:text-slate-900'
              }`}
            >
              {option.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${filter === option.id ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-600'}`}>
                {option.count}
              </span>
            </button>
          ))}
        </div>

        {showReview && (
          <div className="mt-4 space-y-3">
            {filteredAnswers.length === 0 && (
              <p className="rounded-xl border border-dashed border-[#E5DDD0] bg-[#FAF8F4] px-4 py-8 text-center text-sm text-slate-500">
                No questions in this filter.
              </p>
            )}
            {filteredAnswers.map((ans, i) => {
              const q = ans.question;
              const isCorrect = ans.isCorrect;
              const userAnswer = ans.selectedAnswer;
              const correctAnswer = q.correctAnswer;
              const status = isCorrect ? 'correct' : userAnswer ? 'wrong' : 'skipped';
              const statusTone =
                status === 'correct'
                  ? { box: 'border-emerald-200 bg-emerald-50/40', chip: 'bg-emerald-100 text-emerald-800', Icon: CheckCircle2, label: 'Correct' }
                  : status === 'wrong'
                    ? { box: 'border-rose-200 bg-rose-50/40', chip: 'bg-rose-100 text-rose-800', Icon: XCircle, label: 'Wrong' }
                    : { box: 'border-slate-200 bg-slate-50/60', chip: 'bg-slate-100 text-slate-600', Icon: MinusCircle, label: 'Skipped' };

              return (
                <motion.article
                  key={ans.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.3) }}
                  className={`rounded-xl border p-4 ${statusTone.box}`}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${statusTone.chip}`}>
                        <statusTone.Icon size={12} /> {statusTone.label}
                      </span>
                      <p className="min-w-0 text-sm font-medium leading-relaxed text-slate-800">
                        <QuestionContent text={q.questionText} />
                      </p>
                    </div>
                    {q.difficulty && (
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          q.difficulty === 'EASY'
                            ? 'bg-emerald-100 text-emerald-700'
                            : q.difficulty === 'HARD'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {q.difficulty}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {OPTION_LETTERS.map((letter) => {
                      const text = getOptionText(q, letter);
                      const isCorrectOpt = letter === correctAnswer;
                      const isUserOpt = letter === userAnswer;
                      const tone = isCorrectOpt
                        ? 'border-emerald-300 bg-emerald-100/80 font-medium text-emerald-950'
                        : isUserOpt
                          ? 'border-rose-300 bg-rose-100/80 text-rose-950'
                          : 'border-[#E5DDD0] bg-white text-slate-700';
                      const badge = isCorrectOpt
                        ? 'bg-emerald-600 text-white'
                        : isUserOpt
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-600';
                      return (
                        <div key={letter} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${tone}`}>
                          <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${badge}`}>{letter}</span>
                          <span className="min-w-0 flex-1">
                            <QuestionContent text={text} />
                          </span>
                          {isCorrectOpt && <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-700" />}
                          {isUserOpt && !isCorrectOpt && <XCircle size={14} className="mt-0.5 shrink-0 text-rose-700" />}
                        </div>
                      );
                    })}
                  </div>

                  {!userAnswer && <p className="mt-2 text-xs italic text-slate-500">Not answered</p>}

                  {q.explanation && (
                    <div className="mt-3 rounded-lg border border-[#E5DDD0] bg-white/90 p-3">
                      <p className="mb-1 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-800">
                        <Lightbulb size={12} /> Explanation
                      </p>
                      <p className="text-sm leading-relaxed text-slate-700">
                        <MathText text={q.explanation} />
                      </p>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Actions */}
      <div className="flex flex-wrap justify-center gap-3 pb-8">
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={15} className="mr-1.5" /> Dashboard
        </Button>
        <Button variant="secondary" onClick={() => navigate('/analytics')}>
          <BarChart3 size={15} className="mr-1.5" /> View Analytics
        </Button>
        <Button variant="primary" onClick={() => navigate('/test')}>
          <RotateCcw size={15} className="mr-1.5" /> Take Another Test
        </Button>
      </div>
    </div>
  );
};

export default TestResultsPage;
