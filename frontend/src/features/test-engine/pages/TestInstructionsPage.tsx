import { AppIcon } from '../../../shared/ui/AppIcon';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { useToast } from '../../../shared/hooks/useToast';
import { api } from '../../../services/api';
import type { CurriculumTestScope } from '../../../shared/types';
import { getErrorMessage } from '../../../shared/utils/errors';
import { MAX_VIOLATIONS } from '../../../shared/constants';

// Extend vendor-prefix fullscreen types
declare global {
  interface HTMLElement {
    webkitRequestFullscreen?: () => Promise<void>;
    mozRequestFullScreen?: () => Promise<void>;
    msRequestFullscreen?: () => Promise<void>;
  }
}

const TestInstructionsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);

  const testType = sessionStorage.getItem('testType') || 'practice';
  const testSubject = sessionStorage.getItem('testSubject');
  const testChapters = sessionStorage.getItem('testChapters');
  const testScopeRaw = sessionStorage.getItem('testScope');
  const teacherTestId = sessionStorage.getItem('teacherTestId');

  const getTestTitle = () => {
    if (teacherTestId) return "Teacher's Test";
    const labels: Record<string, string> = {
      practice: 'Practice Test',
      mock: 'Mock Test',
      advanced: 'Advanced Test',
    };
    return labels[testType] || 'Aptitude Test';
  };

  const rules = [
    { icon: '⏱️', title: 'Time Limit', description: '60 minutes to complete all questions' },
    { icon: '🖥️', title: 'Fullscreen Required', description: 'Test must be taken in fullscreen mode' },
    { icon: '🚫', title: 'No Tab Switching', description: 'Switching tabs will be recorded as a violation' },
    { icon: '🖱️', title: 'No Right-Click', description: 'Right-click is disabled during the test' },
    { icon: '📋', title: 'Mark for Review', description: 'Flag questions to revisit before submitting' },
  ];

  const violationRules = [
    { icon: '⚠️', title: 'Violation System', description: `You are allowed ${MAX_VIOLATIONS} violations maximum` },
    { icon: '🔔', title: 'Violation Warning', description: 'Each violation shows a warning popup' },
    { icon: '🔄', title: 'Continue Option', description: 'You can continue after each violation (if under limit)' },
    { icon: '🛑', title: 'Auto-Submit', description: `Test auto-submits after ${MAX_VIOLATIONS} violations` },
  ];

  const requestFullscreen = async () => {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (fn) {
      try { await fn.call(el); } catch { /* non-fatal */ }
    }
  };

  const handleStartTest = async () => {
    if (!agreed || starting) return;
    setStarting(true);

    try {
      let testId: string;

      if (teacherTestId) {
        // Teacher test — no need to call start, just navigate with the stored ID
        testId = teacherTestId;
        sessionStorage.setItem('activeTestId', testId);
        sessionStorage.setItem('activeTestIsTeacher', 'true');
      } else {
        // Self-practice test — start via API
        const typeMap: Record<string, 'PRACTICE' | 'CHAPTER' | 'FULL'> = {
          practice: 'PRACTICE',
          mock: 'PRACTICE',
          advanced: 'FULL',
        };
        const backendType = typeMap[testType] || 'PRACTICE';
        const chapters = testChapters ? JSON.parse(testChapters) as string[] : [];
        if (!testScopeRaw && chapters.length > 1) throw new Error('Choose a single chapter or select a curriculum scope before starting.');
        const scope = testScopeRaw ? JSON.parse(testScopeRaw) as CurriculumTestScope : undefined;
        const chapterId = chapters.length === 1 ? chapters[0] : undefined;

        const test = await api.tests.start(
          backendType,
          testSubject || undefined,
          chapterId,
          15,
          scope
        ) as { id: string };

        testId = test.id;
        sessionStorage.setItem('activeTestId', testId);
        sessionStorage.setItem('activeTestIsTeacher', 'false');
      }

      // Enter fullscreen (best-effort — non-blocking)
      await requestFullscreen();
      sessionStorage.setItem('testFullscreenActive', 'true');

      navigate('/test/active');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to start test. Please try again.'));
      setStarting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 px-3 sm:px-4 lg:px-0">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-start gap-3 mb-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/test')} className="shrink-0">
            ← <span className="hidden sm:inline">Tests</span>
          </Button>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-1">{getTestTitle()}</h1>
            <p className="text-sm text-gray-600">Please read all instructions carefully before starting</p>
            {testChapters && JSON.parse(testChapters).length > 0 && (
              <p className="text-xs text-secondary mt-1">
                {<AppIcon glyph="📚" />} {JSON.parse(testChapters).length} chapter(s) selected
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Rules */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card>
          <div className="flex items-center gap-3 mb-5">
            <span className="text-2xl">{<AppIcon glyph="📋" />}</span>
            <h2 className="text-xl font-bold text-primary">Test Rules</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rules.map((rule, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}
                className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                <span className="text-xl flex-shrink-0"><AppIcon glyph={rule.icon} /></span>
                <div>
                  <p className="font-semibold text-primary text-sm">{rule.title}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{rule.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Violation system */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="border-2 border-orange-200 bg-orange-50/30">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-2xl">{<AppIcon glyph="⚠️" />}</span>
            <h2 className="text-xl font-bold text-primary">Violation System</h2>
            <Badge variant="warning" className="ml-auto">Max {MAX_VIOLATIONS}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {violationRules.map((rule, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.05 }}
                className="flex items-start gap-3 p-3 bg-white rounded-xl">
                <span className="text-xl flex-shrink-0"><AppIcon glyph={rule.icon} /></span>
                <div>
                  <p className="font-semibold text-primary text-sm">{rule.title}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{rule.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>
      </motion.div>

      {/* Notes */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="bg-blue-50/40 border-2 border-blue-200">
          <div className="flex items-start gap-3">
            <span className="text-2xl">{<AppIcon glyph="💡" />}</span>
            <div>
              <p className="font-bold text-primary mb-2">Important Notes</p>
              <ul className="space-y-1.5 text-sm text-gray-700">
                {[
                  'All test data is tracked and used for analytics',
                  'Your performance will be visible in your analytics dashboard',
                  'You can mark questions for review and return to them later',
                  'Test will auto-submit when time expires',
                  'Violations are tracked to ensure test integrity',
                ].map((note, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-secondary mt-0.5 flex-shrink-0">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Agreement + Start */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Card className="bg-gradient-to-r from-primary/5 to-secondary/5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 accent-secondary" />
              <span className="text-sm font-medium text-gray-700">
                I have read and understood all instructions and rules
              </span>
            </label>
            <Button variant="primary" size="lg" onClick={handleStartTest}
              disabled={!agreed} isLoading={starting} className="w-full sm:w-auto">
              {starting ? 'Starting...' : 'Start Test →'}
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

export default TestInstructionsPage;
