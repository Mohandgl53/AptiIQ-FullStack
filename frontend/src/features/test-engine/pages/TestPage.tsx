import { AppIcon } from '../../../shared/ui/AppIcon';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../../services/api';
import { useTestStore } from '../store/testStore';
import { useToast } from '../../../shared/hooks/useToast';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { DEFAULT_TEST_DURATION_MINUTES, MAX_VIOLATIONS } from '../../../shared/constants';
import { ViolationModal } from '../components/ViolationModal';

// ── Types ────────────────────────────────────────────────────────────────────
interface Question {
  id: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  difficulty?: string;
  subject?: { name: string };
}

interface ActiveTest {
  id: string;
  totalQuestions: number;
  testType?: string;
  subject?: { name: string } | null;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const OPTION_KEYS = ['optionA', 'optionB', 'optionC', 'optionD'] as const;

function getOptions(q: Question): string[] {
  return OPTION_KEYS.map(k => q[k]);
}

function letterToIndex(letter: string): number {
  return OPTION_LETTERS.indexOf(letter as typeof OPTION_LETTERS[number]);
}

function indexToLetter(i: number): string {
  return OPTION_LETTERS[i] ?? '';
}

function formatTime(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

declare global {
  interface Document {
    webkitFullscreenElement?: Element;
    mozFullScreenElement?: Element;
    msFullscreenElement?: Element;
    webkitExitFullscreen?: () => Promise<void>;
    mozCancelFullScreen?: () => Promise<void>;
    msExitFullscreen?: () => Promise<void>;
  }
  interface HTMLElement {
    webkitRequestFullscreen?: () => Promise<void>;
    mozRequestFullScreen?: () => Promise<void>;
    msRequestFullscreen?: () => Promise<void>;
  }
}

// ── Component ────────────────────────────────────────────────────────────────
const TestPage = () => {  const navigate = useNavigate();
  const toast = useToast();

  const { session, startTest, setAnswer, clearAnswer, toggleMarkForReview, incrementViolations, endTest } = useTestStore();

  const [test, setTest] = useState<ActiveTest | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60 * 60); // 60 min default
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [violationModal, setViolationModal] = useState({ isOpen: false, type: '' });
  const [loading, setLoading] = useState(true);

  const isSubmitting = useRef(false);
  const isProcessingViolation = useRef(false);
  const isModalOpen = useRef(false);
  isModalOpen.current = violationModal.isOpen;

  const isTeacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';
  const activeTestId = sessionStorage.getItem('activeTestId');

  // ── Load test ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeTestId) { navigate('/test'); return; }

    const load = async () => {
      try {
        if (isTeacherTest) {
          const storedDuration = Number(sessionStorage.getItem('teacherTestDuration') || 60);
          setTimeLeft(storedDuration * 60);

          // Fetch teacher test questions via the student endpoint
          const full = await api.student.getTeacherTestQuestions(activeTestId!);
          const qs: Question[] = full.questions.map(q => ({
            id: q.id,
            questionText: q.questionText,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
          }));
          setTest({ id: full.id, totalQuestions: qs.length, subject: full.subject ? { name: full.subject } : null });
          setQuestions(qs);
          // Override time with actual test duration
          setTimeLeft(full.duration * 60);
        } else {
          // Self-practice test
          const full = await api.tests.getById(activeTestId);
          const qs: Question[] = full.testAnswers.map((answer) => ({
            id: answer.question.id,
            questionText: answer.question.questionText,
            optionA: answer.question.optionA,
            optionB: answer.question.optionB,
            optionC: answer.question.optionC,
            optionD: answer.question.optionD,
            difficulty: answer.question.difficulty,
            subject: answer.question.subject ?? undefined,
          }));
          setTest({
            id: full.id,
            totalQuestions: full.totalQuestions,
            testType: full.testType,
            subject: full.subject ?? null,
          });
          setQuestions(qs);
          setTimeLeft(DEFAULT_TEST_DURATION_MINUTES * 60);
        }

        // Start store session if not already started
        if (!session) {
          startTest(activeTestId, isTeacherTest);
        }
      } catch {
        toast.error('Failed to load test');
        navigate('/test');
      } finally {
        setLoading(false);
      }
    };

    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTestId]);

  // ── Fullscreen helpers ─────────────────────────────────────────────────────
  const enterFullscreen = useCallback(() => {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (fn) fn.call(el).catch(() => {});
  }, []);

  const exitFullscreen = useCallback(async () => {
    const active = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement;
    if (!active) return;
    const fn = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
    if (fn) await fn.call(document).catch(() => {});
  }, []);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async (auto = false) => {
    // Read latest session directly from store to avoid stale closure
    const currentSession = useTestStore.getState().session;
    if (!currentSession || isSubmitting.current) return;
    isSubmitting.current = true;

    // Capture values before any async work
    const testId = sessionStorage.getItem('activeTestId');
    const teacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';

    if (!testId) { isSubmitting.current = false; return; }

    try {
      await exitFullscreen();

      if (teacherTest) {
        const answersMap: Record<string, string> = {};
        // Use latest questions from state ref
        questions.forEach(q => {
          const letter = currentSession.answers[q.id];
          if (letter) answersMap[q.id] = letter;
        });
        await api.student.submitTeacherTest(testId, answersMap);
        endTest();
        sessionStorage.removeItem('activeTestId');
        sessionStorage.removeItem('activeTestIsTeacher');
        sessionStorage.removeItem('teacherTestId');
        sessionStorage.removeItem('teacherTestDuration');
        sessionStorage.removeItem('teacherClassId');
        navigate(`/student/tests/${testId}/result`);
      } else {
        // Self-practice test — send all answers in body to guarantee they're saved
        const result = await api.tests.submit(testId, currentSession.answers);
        endTest();
        sessionStorage.removeItem('activeTestId');
        sessionStorage.removeItem('activeTestIsTeacher');
        navigate(`/test/${result?.id || testId}/results`);
      }
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error;
      if (!auto) toast.error(msg || 'Failed to submit test. Please try again.');
      isSubmitting.current = false;
    }
  }, [questions, exitFullscreen, endTest, navigate, toast]);

  // ── Save answer to backend (fire-and-forget) ───────────────────────────────
  const saveAnswerToBackend = useCallback((questionId: string, letter: string) => {
    const testId = sessionStorage.getItem('activeTestId');
    const teacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';
    if (!testId || teacherTest) return; // teacher test answers submitted all at once
    const currentSession = useTestStore.getState().session;
    api.tests.saveAnswer(testId, questionId, letter, currentSession?.markedForReview.has(questionId) ?? false, 0)
      .catch(() => {}); // non-blocking
  }, []);

  // ── Answer selection ───────────────────────────────────────────────────────
  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    const letter = indexToLetter(optionIndex);
    setAnswer(questionId, letter);
    saveAnswerToBackend(questionId, letter);
  };

  const handleClearAnswer = (questionId: string) => {
    clearAnswer(questionId);
  };

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!session || loading) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { handleSubmit(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [session, loading, handleSubmit]);

  // ── Mark visited ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!questions.length) return;
    const qId = questions[currentIdx]?.id;
    if (qId) setVisited(prev => { const s = new Set(prev); s.add(qId); return s; });
  }, [currentIdx, questions]);

  // ── Anti-cheat ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!session || loading) return;

    const triggerViolation = (type: string) => {
      if (isProcessingViolation.current || isSubmitting.current || isModalOpen.current) return;
      isProcessingViolation.current = true;
      incrementViolations();
      setViolationModal({ isOpen: true, type });
      const testId = sessionStorage.getItem('activeTestId');
      const teacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';
      if (testId && !teacherTest) {
        api.tests.recordViolation(testId, type).catch(() => {});
      }
    };

    const handleVisibility = () => { if (document.hidden) triggerViolation('tab-switch'); };
    const handleContextMenu = (e: MouseEvent) => { e.preventDefault(); triggerViolation('right-click'); };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; return ''; };
    const handlePopState = () => { window.history.pushState(null, '', window.location.href); toast.warning('Navigation disabled during test'); };
    const handleCopy = (e: ClipboardEvent) => e.preventDefault();
    const handlePaste = (e: ClipboardEvent) => e.preventDefault();

    window.history.pushState(null, '', window.location.href);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    // Fullscreen monitoring (delayed to avoid false positives on load)
    const fsTimer = setTimeout(() => {
      const handleFsChange = () => {
        const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
        if (!inFs && !isModalOpen.current && !isSubmitting.current && !isProcessingViolation.current) {
          triggerViolation('fullscreen-exit');
        }
      };
      document.addEventListener('fullscreenchange', handleFsChange);
      document.addEventListener('webkitfullscreenchange', handleFsChange);
      return () => {
        document.removeEventListener('fullscreenchange', handleFsChange);
        document.removeEventListener('webkitfullscreenchange', handleFsChange);
      };
    }, 1500);

    return () => {
      clearTimeout(fsTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [session, loading, incrementViolations, activeTestId, isTeacherTest, toast]);

  // ── Auto-submit on max violations ─────────────────────────────────────────
  const violationCount = session?.violations ?? 0;
  useEffect(() => {
    if (violationCount >= MAX_VIOLATIONS) {
      toast.error('Maximum violations reached. Test auto-submitted.');
      handleSubmit(true);
    }
  }, [violationCount, handleSubmit, toast]);

  // ── Question state helpers ─────────────────────────────────────────────────
  const getQState = (qId: string) => {
    if (!session) return 'not-visited';
    if (questions[currentIdx]?.id === qId) return 'current';
    if (session.markedForReview.has(qId)) return 'marked';
    if (session.answers[qId]) return 'answered';
    if (visited.has(qId)) return 'visited';
    return 'not-visited';
  };

  const stateStyle: Record<string, string> = {
    current: 'bg-primary text-white ring-2 ring-primary/40',
    answered: 'bg-emerald-500 text-white',
    marked: 'bg-amber-400 text-white',
    visited: 'bg-gray-300 text-gray-700',
    'not-visited': 'bg-gray-100 text-gray-500 border border-gray-200',
  };

  // ── Loading / error states ─────────────────────────────────────────────────
  if (loading || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading test...</p>
        </div>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="text-center p-8">
          <p className="text-xl font-bold text-red-600 mb-2">No questions found</p>
          <p className="text-gray-600 mb-4">This test has no questions available.</p>
          <Button variant="outline" onClick={() => navigate('/test')}>← Back</Button>
        </Card>
      </div>
    );
  }

  const q = questions[currentIdx];
  const options = getOptions(q);
  const selectedLetter = session.answers[q.id] || '';
  const selectedIndex = selectedLetter ? letterToIndex(selectedLetter) : -1;
  const answeredCount = Object.keys(session.answers).length;
  const isTimeCritical = timeLeft < 300;

  return (
    <>
      <ViolationModal
        isOpen={violationModal.isOpen}
        violationType={violationModal.type}
        currentViolations={session.violations}
        onContinue={() => {
          setViolationModal({ isOpen: false, type: '' });
          setTimeout(() => { isProcessingViolation.current = false; }, 1500);
        }}
        onReenterFullscreen={violationModal.type === 'fullscreen-exit' ? enterFullscreen : undefined}
      />

      <div className="min-h-screen bg-gray-50 flex flex-col select-none">

        {/* ── TOP BAR ── */}
        <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            {/* Test name + progress */}
            <div className="min-w-0">
              <p className="text-sm font-bold text-primary truncate">{test?.subject?.name || 'Aptitude Test'}</p>
              <p className="text-xs text-gray-500">Q {currentIdx + 1} / {questions.length}</p>
            </div>

            {/* Timer */}
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg transition-colors ${
              isTimeCritical ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-primary'
            }`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                <path strokeLinecap="round" strokeWidth="2" d="M12 6v6l4 2"/>
              </svg>
              {formatTime(timeLeft)}
            </div>

            {/* Violations + Submit */}
            <div className="flex items-center gap-3">
              {session.violations > 0 && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-100 text-orange-700 rounded-lg text-xs font-semibold">
                  {<AppIcon glyph="⚠️" />} {session.violations}/{MAX_VIOLATIONS}
                </div>
              )}
              <Button variant="primary" size="sm" onClick={() => handleSubmit(false)}>
                Submit Test
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-1 bg-gray-100">
            <motion.div
              className="h-full bg-secondary"
              animate={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* ── MAIN ── */}
        <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Question panel */}
          <div className="lg:col-span-8 xl:col-span-9">
            <AnimatePresence mode="wait">
              <motion.div key={currentIdx}
                initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.18 }}>

                <Card className="shadow-card">
                  {/* Question header */}
                  <div className="flex items-start justify-between gap-3 mb-6">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-white text-sm font-bold flex-shrink-0">
                        {currentIdx + 1}
                      </span>
                      {q.difficulty && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          q.difficulty === 'EASY' ? 'bg-emerald-100 text-emerald-700' :
                          q.difficulty === 'HARD' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>{q.difficulty}</span>
                      )}
                      {q.subject?.name && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 font-medium">
                          {q.subject.name}
                        </span>
                      )}
                    </div>
                    {session.markedForReview.has(q.id) && (
                      <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-lg font-medium flex-shrink-0">
                        {<AppIcon glyph="🚩" />} Marked
                      </span>
                    )}
                  </div>

                  {/* Question text */}
                  <p className="text-base sm:text-lg font-medium text-gray-800 leading-relaxed mb-6">
                    {q.questionText}
                  </p>

                  {/* Options */}
                  <div className="space-y-3">
                    {options.map((opt, i) => {
                      const letter = OPTION_LETTERS[i];
                      const isSelected = selectedIndex === i;
                      return (
                        <button key={i} onClick={() => handleSelectAnswer(q.id, i)}
                          className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                            isSelected
                              ? 'border-secondary bg-secondary/10 shadow-sm'
                              : 'border-gray-200 bg-white hover:border-secondary/50 hover:bg-gray-50'
                          }`}>
                          <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 transition-colors ${
                            isSelected ? 'bg-secondary text-white' : 'bg-gray-100 text-gray-600'
                          }`}>{letter}</span>
                          <span className={`flex-1 text-sm sm:text-base ${isSelected ? 'text-primary font-medium' : 'text-gray-700'}`}>
                            {opt}
                          </span>
                          {isSelected && (
                            <svg className="w-5 h-5 text-secondary flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                            </svg>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action row */}
                  <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-100">
                    <div className="flex gap-2">
                      <button onClick={() => toggleMarkForReview(q.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          session.markedForReview.has(q.id)
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}>
                        {<AppIcon glyph="🚩" />} {session.markedForReview.has(q.id) ? 'Unmark' : 'Mark for Review'}
                      </button>
                      {selectedLetter && (
                        <button onClick={() => handleClearAnswer(q.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors">
                          ✕ Clear
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setCurrentIdx(i => Math.max(0, i - 1))} disabled={currentIdx === 0}
                        className="px-4 py-1.5 rounded-lg text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                        ← Prev
                      </button>
                      <button onClick={() => setCurrentIdx(i => Math.min(questions.length - 1, i + 1))} disabled={currentIdx === questions.length - 1}
                        className="px-4 py-1.5 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                        Next →
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Question navigator */}
          <div className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-24 space-y-4">
              <Card className="shadow-card">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Question Navigator</p>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { label: 'Answered', value: answeredCount, color: 'text-emerald-600' },
                    { label: 'Marked', value: session.markedForReview.size, color: 'text-amber-600' },
                    { label: 'Left', value: questions.length - answeredCount, color: 'text-gray-500' },
                  ].map(s => (
                    <div key={s.label} className="text-center bg-gray-50 rounded-lg py-2">
                      <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                      <p className="text-xs text-gray-500">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Grid */}
                <div className="grid grid-cols-5 gap-1.5 mb-4">
                  {questions.map((question, i) => {
                    const state = getQState(question.id);
                    return (
                      <button key={question.id} onClick={() => setCurrentIdx(i)}
                        className={`aspect-square rounded-lg text-xs font-bold transition-all hover:scale-105 ${stateStyle[state]}`}
                        title={`Q${i + 1} — ${state}`}>
                        {i + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="space-y-1.5">
                  {[
                    { color: 'bg-primary', label: 'Current' },
                    { color: 'bg-emerald-500', label: 'Answered' },
                    { color: 'bg-amber-400', label: 'Marked for Review' },
                    { color: 'bg-gray-300', label: 'Visited' },
                    { color: 'bg-gray-100 border border-gray-200', label: 'Not Visited' },
                  ].map(l => (
                    <div key={l.label} className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded ${l.color} flex-shrink-0`} />
                      <span className="text-xs text-gray-600">{l.label}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Submit card */}
              <Card className="bg-gradient-to-br from-primary/5 to-secondary/5 border-secondary/20">
                <p className="text-xs text-gray-600 mb-3">
                  {answeredCount} of {questions.length} answered
                </p>
                <div className="w-full bg-gray-200 rounded-full h-1.5 mb-3">
                  <div className="bg-secondary h-1.5 rounded-full transition-all"
                    style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
                </div>
                <Button variant="primary" className="w-full" onClick={() => handleSubmit(false)}>
                  Submit Test
                </Button>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default TestPage;
