import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { api } from '../../../services/api';
import { getErrorMessage } from '../../../shared/utils/errors';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { MathText } from '../../../shared/ui/MathText';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const OPTION_KEYS = ['optionA', 'optionB', 'optionC', 'optionD'] as const;

function getOptionText(q: { optionA: string; optionB: string; optionC: string; optionD: string }, letter: string): string {
  const idx = OPTION_LETTERS.indexOf(letter as typeof OPTION_LETTERS[number]);
  return idx >= 0 ? q[OPTION_KEYS[idx]] : '';
}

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

const TestResultsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showReview, setShowReview] = useState(false);
  const [filterCorrect, setFilterCorrect] = useState<'all' | 'correct' | 'wrong'>('all');

  const { data: result, isLoading, error } = useQuery({
    queryKey: ['test-result', id],
    queryFn: () => api.tests.getResult(id!),
    enabled: !!id,
    retry: 1,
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
        <p className="text-4xl mb-4">{<AppIcon glyph="😕" />}</p>
        <p className="text-xl text-gray-600 mb-2">Results not found</p>
        {error && <p className="text-sm text-red-500 mb-4">{getErrorMessage(error, 'Could not load test results')}</p>}
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => navigate('/dashboard')}>← Dashboard</Button>
          <Button variant="primary" onClick={() => navigate('/analytics')}>View Analytics</Button>
        </div>
      </div>
    );
  }

  const score = Number(result.score ?? 0);
  const total = result.totalQuestions;
  // Derive from actual answer records for accuracy
  const correct = result.testAnswers.filter(a => a.isCorrect === true).length;
  const incorrect = result.testAnswers.filter(a => a.isCorrect === false).length;
  const unanswered = total - correct - incorrect;
  const pct = Math.round(score);
  const timeTaken = result.durationSeconds ? Math.ceil(result.durationSeconds / 60) : null;
  const label = scoreLabel(pct);
  const scopeLabels: Record<string, string> = {
    TOPIC: 'Topic Test',
    TOPICS: 'Multi-Topic Test',
    UNIT: 'Unit Test',
    DOMAIN: 'Domain Test',
    LEGACY_CHAPTER: 'Chapter Test',
    ALL: 'Full-Length Test',
  };
  const topicMap: Record<string, { correct: number; total: number }> = {};
  for (const ans of result.testAnswers) {
    const topicName = ans.topicNameSnapshot || ans.topic?.name;
    if (!topicName) continue;
    if (!topicMap[topicName]) topicMap[topicName] = { correct: 0, total: 0 };
    topicMap[topicName].total++;
    if (ans.isCorrect) topicMap[topicName].correct++;
  }

  // Subject breakdown from answers
  const subjectMap: Record<string, { correct: number; total: number }> = {};
  for (const ans of result.testAnswers) {
    const subj = ans.question.subject?.name || 'General';
    if (!subjectMap[subj]) subjectMap[subj] = { correct: 0, total: 0 };
    subjectMap[subj].total++;
    if (ans.isCorrect) subjectMap[subj].correct++;
  }

  const filteredAnswers = result.testAnswers.filter(a => {
    if (filterCorrect === 'correct') return a.isCorrect === true;
    if (filterCorrect === 'wrong') return a.isCorrect === false;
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
            {result.scopeNameSnapshot ? `${result.scopeNameSnapshot}${result.scopeType && scopeLabels[result.scopeType] ? ` · ${scopeLabels[result.scopeType]}` : ''}` : `${result.subject?.name || result.testType} Test`}
            {timeTaken && ` · ${timeTaken} min`}
          </p>
        </Card>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Correct', value: correct, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: '✓' },
          { label: 'Wrong', value: incorrect, color: 'text-red-600', bg: 'bg-red-50', icon: '✕' },
          { label: 'Skipped', value: unanswered, color: 'text-gray-500', bg: 'bg-gray-50', icon: '—' },
        ].map(s => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className={`${s.bg} text-center`}>
              <p className={`text-2xl sm:text-3xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-600 mt-1">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Subject breakdown */}
      {Object.keys(subjectMap).length > 1 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="📊" />} Subject Breakdown</h2>
            <div className="space-y-3">
              {Object.entries(subjectMap).map(([subj, data]) => {
                const subjPct = Math.round((data.correct / data.total) * 100);
                return (
                  <div key={subj}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{subj}</span>
                      <span className={`text-sm font-bold ${scoreColor(subjPct)}`}>
                        {data.correct}/{data.total} ({subjPct}%)
                      </span>
                    </div>
                    <div className="bg-gray-100 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${subjPct}%` }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className={`h-2 rounded-full ${subjPct >= 70 ? 'bg-emerald-500' : subjPct >= 50 ? 'bg-amber-400' : 'bg-red-400'}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </motion.div>
      )}

      {Object.keys(topicMap).length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <Card>
            <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="🎯" />} Topic Breakdown</h2>
            <div className="space-y-3">
              {Object.entries(topicMap).map(([topicName, data]) => {
                const topicPct = Math.round((data.correct / data.total) * 100);
                return (
                  <div key={topicName}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{topicName}</span>
                      <span className={`text-sm font-bold ${scoreColor(topicPct)}`}>
                        {data.correct}/{data.total} ({topicPct}%)
                      </span>
                    </div>
                    <div className="bg-gray-100 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${topicPct}%` }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className={`h-2 rounded-full ${topicPct >= 70 ? 'bg-emerald-500' : topicPct >= 50 ? 'bg-amber-400' : 'bg-red-400'}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Question review toggle */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-primary">{<AppIcon glyph="📝" />} Question Review</h2>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
                {(['all', 'correct', 'wrong'] as const).map(f => (
                  <button key={f} onClick={() => setFilterCorrect(f)}
                    className={`px-3 py-1.5 font-medium transition-colors capitalize ${
                      filterCorrect === f ? 'bg-primary text-white' : 'text-gray-600 hover:bg-gray-50'
                    }`}>
                    {f === 'all' ? `All (${total})` : f === 'correct' ? `✓ ${correct}` : `✕ ${incorrect}`}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowReview(v => !v)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                {showReview ? 'Hide ▲' : 'Show ▼'}
              </button>
            </div>
          </div>

          {showReview && (
            <div className="mt-4 space-y-4">
              {filteredAnswers.map((ans, i) => {
                const q = ans.question;
                const isCorrect = ans.isCorrect;
                const userAnswer = ans.selectedAnswer;
                const correctAnswer = q.correctAnswer;

                return (
                  <motion.div key={ans.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    className={`rounded-xl border-2 p-4 ${isCorrect ? 'border-emerald-200 bg-emerald-50/50' : 'border-red-200 bg-red-50/50'}`}>

                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-2 flex-1">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
                          isCorrect ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                        }`}>{isCorrect ? '✓' : '✕'}</span>
                        <p className="text-sm font-medium text-gray-800"><MathText text={q.questionText} /></p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {q.difficulty && (
                          <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                            q.difficulty === 'EASY' ? 'bg-emerald-100 text-emerald-700' :
                            q.difficulty === 'HARD' ? 'bg-red-100 text-red-700' :
                            'bg-amber-100 text-amber-700'
                          }`}>{q.difficulty}</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                      {OPTION_LETTERS.map(letter => {
                        const text = getOptionText(q, letter);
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
                            <span className="flex-1"><MathText text={text} /></span>
                            {isCorrectOpt && <span className="text-emerald-600 text-xs">✓ Correct</span>}
                            {isUserOpt && !isCorrect && <span className="text-red-600 text-xs">Your answer</span>}
                          </div>
                        );
                      })}
                    </div>

                    {!userAnswer && (
                      <p className="text-xs text-gray-500 italic mb-2">— Not answered</p>
                    )}

                    {q.explanation && (
                      <div className="mt-2 p-3 bg-white rounded-lg border border-gray-200">
                        <p className="text-xs font-semibold text-gray-500 mb-1">{<AppIcon glyph="💡" />} Explanation</p>
                        <p className="text-sm text-gray-700"><MathText text={q.explanation} /></p>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </Card>
      </motion.div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-center pb-8">
        <Button variant="outline" onClick={() => navigate('/dashboard')}>← Dashboard</Button>
        <Button variant="secondary" onClick={() => navigate('/analytics')}>View Analytics</Button>
        <Button variant="primary" onClick={() => navigate('/test')}>Take Another Test</Button>
      </div>
    </div>
  );
};

export default TestResultsPage;
