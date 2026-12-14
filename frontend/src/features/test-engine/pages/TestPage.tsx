import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Flag, LayoutGrid, ShieldAlert, X } from 'lucide-react';
import { api } from '../../../services/api';
import { useTestStore } from '../store/testStore';
import { useToast } from '../../../shared/hooks/useToast';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';
import { Modal } from '../../../shared/ui/Modal';
import { DEFAULT_TEST_DURATION_MINUTES, MAX_VIOLATIONS } from '../../../shared/constants';
import { ViolationModal } from '../components/ViolationModal';
import { QuestionContent } from '../../../shared/ui/QuestionContent';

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
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const isSubmitting = useRef(false);
  const isProcessingViolation = useRef(false);
  const pendingViolationRef = useRef<Promise<unknown> | null>(null);
  const violationLogRef = useRef<Array<{ type: string; timestamp: string }>>([]);
  const isModalOpen = useRef(false);
  isModalOpen.current = violationModal.isOpen;

  const isTeacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';
  const activeTestId = sessionStorage.getItem('activeTestId');

  // ── Load test ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeTestId) { if (!isSubmitting.current) navigate('/test'); return; }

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
          // Anchor the countdown to the server-side deadline when present, so
          // tampering with the client timer cannot extend the test.
          const remaining = full.expiresAt
            ? Math.max(0, Math.floor((new Date(full.expiresAt).getTime() - Date.now()) / 1000))
            : DEFAULT_TEST_DURATION_MINUTES * 60;
          setTimeLeft(remaining);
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
  const handleSubmit = useCallback(async (dueToViolation = false) => {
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

      if (pendingViolationRef.current) {
        await pendingViolationRef.current.catch(() => {});
        pendingViolationRef.current = null;
      }

      if (teacherTest) {
        const answersMap: Record<string, string> = {};
        // Use latest questions from state ref
        questions.forEach(q => {
          const letter = currentSession.answers[q.id];
          if (letter) answersMap[q.id] = letter;
        });
        await api.student.submitTeacherTest(testId, answersMap, {
          violationCount: currentSession.violations,
          autoSubmitted: dueToViolation,
          violations: violationLogRef.current,
        });
        endTest();
        sessionStorage.removeItem('activeTestId');
        sessionStorage.removeItem('activeTestIsTeacher');
        sessionStorage.removeItem('teacherTestId');
        sessionStorage.removeItem('teacherTestDuration');
        sessionStorage.removeItem('teacherClassId');
        navigate(dueToViolation ? '/analytics' : `/student/tests/${testId}/result`);
      } else {
        // Self-practice test — send all answers in body to guarantee they're saved
        const result = await api.tests.submit(testId, currentSession.answers);
        endTest();
        sessionStorage.removeItem('activeTestId');
        sessionStorage.removeItem('activeTestIsTeacher');
        navigate(dueToViolation ? '/analytics' : `/test/${result?.id || testId}/results`);
      }
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(msg || 'Failed to submit test. Please try again.');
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

  // ── Keyboard shortcuts (A-D answer, arrows navigate, M mark) ─────────────
  useEffect(() => {
    if (loading || !session || !questions.length || violationModal.isOpen || confirmSubmitOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const question = questions[currentIdx];
      if (!question) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowright') {
        setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
      } else if (key === 'arrowleft') {
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (['a', 'b', 'c', 'd'].includes(key)) {
        handleSelectAnswer(question.id, 'abcd'.indexOf(key));
      } else if (key === 'm') {
        toggleMarkForReview(question.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, session, questions, currentIdx, violationModal.isOpen, confirmSubmitOpen]);

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!session || loading) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) { handleSubmit(); return 0; }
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
  const hasSession = Boolean(session);
  useEffect(() => {
    if (!hasSession || loading) return;

    let monitoringReady = false;
    const readyTimer = setTimeout(() => { monitoringReady = true; }, 1500);

    const triggerViolation = (type: string) => {
      if (isProcessingViolation.current || isSubmitting.current || isModalOpen.current) return;
      isProcessingViolation.current = true;
      violationLogRef.current.push({ type, timestamp: new Date().toISOString() });
      const currentViolations = useTestStore.getState().session?.violations ?? 0;
      const nextViolations = currentViolations + 1;
      incrementViolations();
      if (nextViolations <= MAX_VIOLATIONS) {
        setViolationModal({ isOpen: true, type });
      }
      const testId = sessionStorage.getItem('activeTestId');
      const teacherTest = sessionStorage.getItem('activeTestIsTeacher') === 'true';
      if (testId) {
        pendingViolationRef.current = (
          teacherTest ? api.student.recordViolation(testId, type) : api.tests.recordViolation(testId, type)
        ).catch(() => {});
      }
    };

    const handleVisibility = () => { if (document.hidden) triggerViolation('tab-switch'); };
    const handleBlur = () => {
      if (monitoringReady && !document.hidden) triggerViolation('window-blur');
    };
    const handleContextMenu = (e: MouseEvent) => { e.preventDefault(); triggerViolation('right-click'); };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; return ''; };
    const handlePopState = () => { window.history.pushState(null, '', window.location.href); toast.warning('Navigation disabled during test'); };
    const handleCopyLike = (e: ClipboardEvent) => { e.preventDefault(); triggerViolation('copy-paste'); };
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        e.preventDefault();
        triggerViolation('fullscreen-exit');
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'v', 'u', 'p'].includes(key)) {
        e.preventDefault();
        triggerViolation('copy-paste');
      }
    };
    const handleFsChange = () => {
      if (!monitoringReady) return;
      const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
      if (!inFs && !isModalOpen.current && !isSubmitting.current && !isProcessingViolation.current) {
        triggerViolation('fullscreen-exit');
      }
    };

    window.history.pushState(null, '', window.location.href);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyLike);
    document.addEventListener('cut', handleCopyLike);
    document.addEventListener('paste', handleCopyLike);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);

    return () => {
      clearTimeout(readyTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyLike);
      document.removeEventListener('cut', handleCopyLike);
      document.removeEventListener('paste', handleCopyLike);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasSession, loading, incrementViolations, activeTestId, isTeacherTest, toast]);

  // ── Auto-submit on exceeding max warnings ─────────────────────────────────
  const violationCount = session?.violations ?? 0;
  useEffect(() => {
    if (violationCount > MAX_VIOLATIONS) {
      setViolationModal({ isOpen: false, type: '' });
      toast.error('Exceeded 3 warnings. Test auto-submitted.');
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
  const remainingCount = questions.length - answeredCount;
  const timerState = timeLeft <= 60 ? 'critical' : timeLeft <= 300 ? 'warning' : 'normal';
  const timerClass =
    timerState === 'critical'
      ? 'border-red-200 bg-red-50 text-red-600'
      : timerState === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-700'
        : 'border-slate-200 bg-slate-50 text-primary';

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
        onReenterFullscreen={enterFullscreen}
      />

      <Modal isOpen={confirmSubmitOpen} onClose={() => setConfirmSubmitOpen(false)} title="Submit this test?">
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-3">
              <p className="text-2xl font-bold text-emerald-700">{answeredCount}</p>
              <p className="text-xs font-medium text-emerald-800">Answered</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-3">
              <p className="text-2xl font-bold text-slate-700">{remainingCount}</p>
              <p className="text-xs font-medium text-slate-600">Unanswered</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-2 py-3">
              <p className="text-2xl font-bold text-amber-700">{session.markedForReview.size}</p>
              <p className="text-xs font-medium text-amber-800">Marked</p>
            </div>
          </div>
          <p className="text-sm text-slate-600">
            {remainingCount > 0
              ? `You still have ${remainingCount} unanswered question${remainingCount === 1 ? '' : 's'} and ${formatTime(timeLeft)} left. Unanswered questions score as incorrect.`
              : `All questions answered with ${formatTime(timeLeft)} left. Submitting ends the test immediately.`}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setConfirmSubmitOpen(false)}>Keep answering</Button>
            <Button variant="primary" onClick={() => { setConfirmSubmitOpen(false); handleSubmit(); }}>
              Submit test
            </Button>
          </div>
        </div>
      </Modal>

      <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50 flex flex-col select-none">

        {/* ── TOP BAR ── */}
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2.5 sm:px-6">
            {/* Test name + progress */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                  <LayoutGrid size={16} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-primary">{test?.subject?.name || 'Aptitude Test'}</p>
                  <p className="text-xs text-slate-500">
                    Question <span className="font-semibold text-slate-700">{currentIdx + 1}</span> of {questions.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Timer */}
            <div
              role="timer"
              className={`order-3 flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-1.5 font-mono text-lg font-bold tabular-nums transition-colors sm:order-none sm:w-auto ${timerClass}`}
            >
              <Clock size={16} className={timerState === 'critical' ? 'animate-pulse' : ''} />
              {formatTime(timeLeft)}
            </div>

            {/* Violations + Submit */}
            <div className="flex items-center gap-2">
              {session.violations > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg bg-orange-100 px-2.5 py-1.5 text-xs font-semibold text-orange-700">
                  <ShieldAlert size={14} /> {session.violations}/{MAX_VIOLATIONS}
                </div>
              )}
              <Button variant="primary" size="sm" onClick={() => setConfirmSubmitOpen(true)}>
                Submit
              </Button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-1 bg-slate-100">
            <motion.div
              className="h-full bg-gradient-to-r from-secondary to-primary"
              animate={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </header>

        {/* ── MAIN ── */}
        <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Question panel */}
          <div className="lg:col-span-8 xl:col-span-9">
            <AnimatePresence mode="wait">
              <motion.div key={currentIdx}
                initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.18 }}>

                <Card className="border-slate-200 shadow-card">
                  {/* Question header */}
                  <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                        Question {currentIdx + 1}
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
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-amber-100 text-amber-700 rounded-lg font-medium flex-shrink-0">
                        <Flag size={12} /> Marked for review
                      </span>
                    )}
                  </div>

                  {/* Question text */}
                  <p className="mb-6 text-[15px] font-medium leading-relaxed text-slate-900 sm:text-lg">
                    <QuestionContent text={q.questionText} />
                  </p>

                  {/* Options */}
                  <div className="space-y-2.5">
                    {options.map((opt, i) => {
                      const letter = OPTION_LETTERS[i];
                      const isSelected = selectedIndex === i;
                      return (
                        <button key={i} onClick={() => handleSelectAnswer(q.id, i)}
                          aria-pressed={isSelected}
                          className={`group flex w-full items-center gap-3.5 rounded-xl border-2 p-3.5 text-left transition-all sm:p-4 ${
                            isSelected
                              ? 'border-secondary bg-secondary/10 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-secondary/50 hover:bg-slate-50'
                          }`}>
                          <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold transition-colors ${
                            isSelected ? 'bg-secondary text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                          }`}>{letter}</span>
                          <span className={`min-w-0 flex-1 text-sm sm:text-base ${isSelected ? 'font-medium text-primary' : 'text-slate-700'}`}>
                            <QuestionContent text={opt} />
                          </span>
                          {isSelected ? (
                            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-white">
                              <Check size={14} />
                            </span>
                          ) : (
                            <kbd className="hidden flex-shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 sm:block">{letter}</kbd>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action row */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <div className="flex gap-2">
                      <button onClick={() => toggleMarkForReview(q.id)}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          session.markedForReview.has(q.id)
                            ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}>
                        <Flag size={12} /> {session.markedForReview.has(q.id) ? 'Unmark' : 'Mark for review'}
                      </button>
                      {selectedLetter && (
                        <button onClick={() => handleClearAnswer(q.id)}
                          className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200">
                          <X size={12} /> Clear
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setCurrentIdx(i => Math.max(0, i - 1))} disabled={currentIdx === 0}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
                        <ChevronLeft size={15} /> Prev
                      </button>
                      <button onClick={() => setCurrentIdx(i => Math.min(questions.length - 1, i + 1))} disabled={currentIdx === questions.length - 1}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40">
                        Next <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Question navigator */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="space-y-4 lg:sticky lg:top-24">
              <Card className="border-slate-200 shadow-card">
                <button
                  type="button"
                  onClick={() => setPaletteOpen((open) => !open)}
                  aria-expanded={paletteOpen}
                  className="flex w-full items-center justify-between gap-2 text-left lg:cursor-default"
                >
                  <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <LayoutGrid size={14} /> Question navigator
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-slate-400 transition-transform lg:hidden ${paletteOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <div className={paletteOpen ? 'mt-4 block' : 'hidden lg:mt-4 lg:block'}>
                  {/* Stats */}
                  <div className="mb-4 grid grid-cols-3 gap-2">
                    {[
                      { label: 'Answered', value: answeredCount, color: 'text-emerald-600', surface: 'bg-emerald-50' },
                      { label: 'Marked', value: session.markedForReview.size, color: 'text-amber-600', surface: 'bg-amber-50' },
                      { label: 'Left', value: remainingCount, color: 'text-slate-600', surface: 'bg-slate-50' },
                    ].map(s => (
                      <div key={s.label} className={`rounded-lg py-2 text-center ${s.surface}`}>
                        <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
                        <p className="text-xs text-gray-500">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Grid */}
                  <div className="mb-4 grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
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
                  <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
                    {[
                      { color: 'bg-primary', label: 'Current' },
                      { color: 'bg-emerald-500', label: 'Answered' },
                      { color: 'bg-amber-400', label: 'Marked for review' },
                      { color: 'bg-gray-300', label: 'Visited' },
                      { color: 'bg-gray-100 border border-gray-200', label: 'Not visited' },
                    ].map(l => (
                      <div key={l.label} className="flex items-center gap-2">
                        <div className={`h-3 w-3 rounded flex-shrink-0 ${l.color}`} />
                        <span className="text-xs text-gray-600">{l.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Submit card */}
              <Card className="border-secondary/20 bg-gradient-to-br from-primary/5 to-secondary/5">
                <p className="mb-3 text-xs text-gray-600">
                  {answeredCount} of {questions.length} answered
                </p>
                <div className="mb-3 h-1.5 w-full rounded-full bg-gray-200">
                  <div className="h-1.5 rounded-full bg-secondary transition-all"
                    style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
                </div>
                <Button variant="primary" className="w-full" onClick={() => setConfirmSubmitOpen(true)}>
                  Submit Test
                </Button>
              </Card>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
};

export default TestPage;
