import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../../../services/api';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const OPTION_KEYS = ['optionA', 'optionB', 'optionC', 'optionD'] as const;

function scoreColor(pct: number) {
  if (pct >= 80) return 'text-emerald-600';
  if (pct >= 60) return 'text-amber-600';
  return 'text-red-600';
}
function scoreBg(pct: number) {
  if (pct >= 80) return 'from-emerald-50 to-green-50 border-emerald-200';
  if (pct >= 60) return 'from-amber-50 to-yellow-50 border-amber-200';
  return 'from-red-50 to-rose-50 border-red-200';
}
function scoreLabel(pct: number) {
  if (pct >= 90) return { text: 'Excellent', color: 'text-emerald-600' };
  if (pct >= 75) return { text: 'Good job', color: 'text-emerald-600' };
  if (pct >= 60) return { text: 'Keep practicing', color: 'text-amber-600' };
  return { text: 'Needs improvement', color: 'text-red-600' };
}

const StudentTeacherTestResultPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showReview, setShowReview] = useState(false);
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong'>('all');

  const { data: result, isLoading } = useQuery({
    queryKey: ['student-test-result', id],
    queryFn: () => api.student.getTestResult(id!) as Promise<{
      id: string;
      testId: string;
      testTitle: string;
      score: number;
      totalMarks: number;
      isGraded: boolean;
      feedback?: string | null;
      submittedAt: string;
      answers: Record<string, { selected: string; correct: string; isCorrect: boolean }>;
      questions: Array<{
        id: string;
        questionText: string;
        optionA: string;
        optionB: string;
        optionC: string;
        optionD: string;
        correctAnswer: string;
        marks: number;
      }>;
    }>,
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center">
        <p className="text-xl text-gray-600 mb-4">Results not found</p>
        <Button variant="outline" onClick={() => navigate('/my-classes')}>← My Classes</Button>
      </div>
    );
  }

  const pct = result.totalMarks > 0 ? Math.round((result.score / result.totalMarks) * 100) : 0;
  const label = scoreLabel(pct);
  const correct = result.questions.filter(q => result.answers[q.id]?.isCorrect).length;
  const wrong = result.questions.filter(q => result.answers[q.id] && !result.answers[q.id].isCorrect).length;
  const skipped = result.questions.length - correct - wrong;

  const filteredQs = result.questions.filter(q => {
    const ans = result.answers[q.id];
    if (filter === 'correct') return ans?.isCorrect;
    if (filter === 'wrong') return ans && !ans.isCorrect;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-3 sm:px-4 lg:px-0 py-6">
      {/* Score hero */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className={`bg-gradient-to-br ${scoreBg(pct)} border-2 text-center`}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}>
            <div className={`text-6xl sm:text-7xl font-black mb-2 ${scoreColor(pct)}`}>{pct}%</div>
          </motion.div>
          <p className={`text-lg font-bold mb-1 ${label.color}`}>{label.text}</p>
          <p className="text-sm text-gray-600">
            {result.testTitle} · {result.score}/{result.totalMarks} marks
          </p>
          {result.feedback && (
            <div className="mt-3 p-3 bg-white/70 rounded-xl text-sm text-gray-700">
              <span className="font-semibold">Teacher feedback: </span>{result.feedback}
            </div>
          )}
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Correct', value: correct, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Wrong', value: wrong, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Skipped', value: skipped, color: 'text-gray-500', bg: 'bg-gray-50' },
        ].map(s => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className={`${s.bg} text-center`}>
              <p className={`text-2xl sm:text-3xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-600 mt-1">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Question review */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-primary">{<AppIcon glyph="📝" />} Question Review</h2>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
              {(['all', 'correct', 'wrong'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 font-medium transition-colors capitalize ${filter === f ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                  {f === 'all' ? `All (${result.questions.length})` : f === 'correct' ? `✓ ${correct}` : `✕ ${wrong}`}
                </button>
              ))}
            </div>
            <button onClick={() => setShowReview(v => !v)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50">
              {showReview ? 'Hide ▲' : 'Show ▼'}
            </button>
          </div>
        </div>

        {showReview && (
          <div className="mt-4 space-y-4">
            {filteredQs.map((q, i) => {
              const ans = result.answers[q.id];
              const isCorrect = ans?.isCorrect ?? false;
              const userAnswer = ans?.selected || '';
              const correctAnswer = q.correctAnswer;

              return (
                <motion.div key={q.id}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                  className={`rounded-xl border-2 p-4 ${isCorrect ? 'border-emerald-200 bg-emerald-50/50' : 'border-red-200 bg-red-50/50'}`}>
                  <div className="flex items-start gap-2 mb-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${isCorrect ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                      {isCorrect ? '✓' : '✕'}
                    </span>
                    <p className="text-sm font-medium text-gray-800">{q.questionText}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {OPTION_LETTERS.map((letter, idx) => {
                      const text = q[OPTION_KEYS[idx]];
                      const isCorrectOpt = letter === correctAnswer;
                      const isUserOpt = letter === userAnswer;
                      return (
                        <div key={letter} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                          isCorrectOpt ? 'bg-emerald-100 border border-emerald-300 font-medium' :
                          isUserOpt && !isCorrect ? 'bg-red-100 border border-red-300' :
                          'bg-white border border-gray-100'
                        }`}>
                          <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                            isCorrectOpt ? 'bg-emerald-500 text-white' :
                            isUserOpt && !isCorrect ? 'bg-red-500 text-white' :
                            'bg-gray-200 text-gray-600'
                          }`}>{letter}</span>
                          <span className="flex-1">{text}</span>
                          {isCorrectOpt && <span className="text-emerald-600 text-xs">✓</span>}
                          {isUserOpt && !isCorrect && <span className="text-red-600 text-xs">✕</span>}
                        </div>
                      );
                    })}
                  </div>
                  {!userAnswer && <p className="text-xs text-gray-500 italic mt-2">— Not answered</p>}
                </motion.div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-center pb-8">
        <Button variant="outline" onClick={() => navigate('/my-classes')}>← My Classes</Button>
        <Button variant="secondary" onClick={() => navigate('/analytics')}>View Analytics</Button>
        <Button variant="primary" onClick={() => navigate('/dashboard')}>Dashboard</Button>
      </div>
    </div>
  );
};

export default StudentTeacherTestResultPage;
