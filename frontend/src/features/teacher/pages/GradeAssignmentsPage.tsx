import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { TeacherNav } from '../components/TeacherNav';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { useToast } from '../../../shared/hooks/useToast';
import { api } from '../../../services/api';

interface BackendTest {
  id: string;
  title: string;
  code: string;
  subject?: string;
  totalMarks: number;
  status: string;
}

interface BackendSubmission {
  id: string;
  score?: number;
  isGraded: boolean;
  submittedAt: string;
  student?: { id: string; name: string; email: string };
}

interface DisplayAssignment {
  id: string;
  student: string;
  title: string;
  submittedAt: string;
  status: 'pending' | 'graded';
  score?: number;
  maxScore: number;
}

export const GradeAssignmentsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [selectedAssignment, setSelectedAssignment] = useState<DisplayAssignment | null>(null);
  const [gradeInput, setGradeInput] = useState('');
  const [feedback, setFeedback] = useState('');

  const { data: tests = [], isLoading: testsLoading } = useQuery({
    queryKey: ['teacher-tests'],
    queryFn: () => api.teacher.getTests() as Promise<BackendTest[]>,
  });

  const { data: submissions = [], isLoading: submissionsLoading } = useQuery({
    queryKey: ['teacher-submissions', selectedTestId],
    queryFn: () => api.teacher.getTestSubmissions(selectedTestId) as Promise<BackendSubmission[]>,
    enabled: !!selectedTestId,
  });

  const selectedTest = tests.find(t => t.id === selectedTestId);

  const assignments: DisplayAssignment[] = submissions.map(sub => ({
    id: sub.id,
    student: sub.student?.name || 'Unknown Student',
    title: selectedTest?.title || 'Test',
    submittedAt: new Date(sub.submittedAt).toLocaleString(),
    status: sub.isGraded ? 'graded' : 'pending',
    score: sub.score != null ? Number(sub.score) : undefined,
    maxScore: selectedTest?.totalMarks || 100,
  }));

  const pendingCount = assignments.filter(a => a.status === 'pending').length;

  const gradeMutation = useMutation({
    mutationFn: ({ submissionId, score, feedback }: { submissionId: string; score: number; feedback?: string }) =>
      api.teacher.gradeSubmission(submissionId, score, feedback),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-submissions', selectedTestId] });
      toast.success('Assignment graded successfully!');
      setSelectedAssignment(null);
      setGradeInput('');
      setFeedback('');
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to grade assignment');
    },
  });

  const handleGrade = () => {
    if (!selectedAssignment || !gradeInput) return;
    const score = parseInt(gradeInput);
    if (isNaN(score) || score < 0 || score > selectedAssignment.maxScore) {
      toast.error(`Score must be between 0 and ${selectedAssignment.maxScore}`);
      return;
    }
    gradeMutation.mutate({ submissionId: selectedAssignment.id, score, feedback: feedback || undefined });
  };

  if (testsLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-64 bg-gray-200 rounded animate-pulse" />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
      <TeacherNav />
      <div className="flex-1 min-w-0 space-y-5 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Teaching Tools</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="✅" /> Grade Assignments</h1>
            <p className="text-sm text-slate-600 mt-0.5">Review student test submissions and provide feedback</p>
          </div>
        </motion.div>

        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <h2 className="text-base font-bold text-slate-900 mb-3">Select a Test</h2>
          {tests.length === 0 ? (
            <p className="text-sm text-slate-500">No tests created yet.</p>
          ) : (
            <select value={selectedTestId} onChange={(e) => { setSelectedTestId(e.target.value); setSelectedAssignment(null); setGradeInput(''); setFeedback(''); }} className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8CEBE] rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500">
              <option value="">Choose a test to view submissions...</option>
              {tests.map((test) => (<option key={test.id} value={test.id}>{test.title}{test.subject ? ` — ${test.subject}` : ''} ({test.code})</option>))}
            </select>
          )}
        </Card>

        {selectedTestId && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border border-[#E5DDD0] bg-[#FFFDF9]"><p className="text-xs font-medium text-slate-500 mb-1">Total Submissions</p><p className="text-2xl sm:text-3xl font-bold text-slate-900">{assignments.length}</p></Card>
            <Card className="border border-[#E5DDD0] bg-[#FFFDF9]"><p className="text-xs font-medium text-slate-500 mb-1">Pending</p><p className="text-2xl sm:text-3xl font-bold text-amber-700">{pendingCount}</p></Card>
            <Card className="border border-[#E5DDD0] bg-[#FFFDF9]"><p className="text-xs font-medium text-slate-500 mb-1">Graded</p><p className="text-2xl sm:text-3xl font-bold text-emerald-700">{assignments.length - pendingCount}</p></Card>
          </div>
        )}

        {selectedTestId && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <h2 className="text-xl font-bold text-primary mb-4">Submissions</h2>
              {submissionsLoading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => (<div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />))}</div>
              ) : assignments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-4xl mb-3">{<AppIcon glyph="📭" />}</p>
                  <p className="text-gray-600">No submissions yet for this test</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {assignments.map((assignment, index) => (
                    <motion.div key={assignment.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} onClick={() => setSelectedAssignment(assignment)} className={`p-4 rounded-lg border-2 cursor-pointer transition-smooth ${selectedAssignment?.id === assignment.id ? 'border-secondary bg-secondary/10' : 'border-gray-200 hover:border-gray-300'}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="font-bold text-primary">{assignment.student}</p>
                          <p className="text-sm text-gray-700">{assignment.title}</p>
                          <p className="text-xs text-gray-500 mt-1">{assignment.submittedAt}</p>
                        </div>
                        <Badge variant={assignment.status === 'graded' ? 'success' : 'warning'}>
                          {assignment.status === 'graded' ? `${assignment.score}/${assignment.maxScore}` : 'Pending'}
                        </Badge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              {selectedAssignment ? (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-primary mb-2">Grade Assignment</h2>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="font-bold text-primary">{selectedAssignment.student}</p>
                      <p className="text-sm text-gray-700">{selectedAssignment.title}</p>
                      <p className="text-xs text-gray-500 mt-1">Submitted {selectedAssignment.submittedAt}</p>
                    </div>
                  </div>
                  {selectedAssignment.status === 'graded' ? (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">Current Grade</p>
                      <p className="text-3xl font-bold text-green-600">{selectedAssignment.score}/{selectedAssignment.maxScore}</p>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Score (out of {selectedAssignment.maxScore})</label>
                        <input type="number" min="0" max={selectedAssignment.maxScore} value={gradeInput} onChange={(e) => setGradeInput(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" placeholder="Enter score" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Feedback (Optional)</label>
                        <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" rows={4} placeholder="Provide feedback to the student..." />
                      </div>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <p className="text-sm text-blue-800">{<AppIcon glyph="💡" />} Tip: Provide constructive feedback to help students improve</p>
                      </div>
                      <Button variant="primary" className="w-full" onClick={handleGrade} disabled={!gradeInput || gradeMutation.isPending}>
                        {gradeMutation.isPending ? 'Submitting...' : 'Submit Grade'}
                      </Button>
                    </>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-4xl mb-4">{<AppIcon glyph="📝" />}</p>
                  <p className="text-gray-600">Select a submission to grade</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {!selectedTestId && tests.length > 0 && (
          <Card className="text-center py-12">
            <p className="text-4xl mb-4">{<AppIcon glyph="📋" />}</p>
            <p className="text-lg text-gray-600 mb-2">Select a test above to view submissions</p>
            <p className="text-sm text-gray-500">Choose from your {tests.length} created test{tests.length !== 1 ? 's' : ''}</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default GradeAssignmentsPage;
