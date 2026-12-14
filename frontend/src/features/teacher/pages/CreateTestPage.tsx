import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { useToast } from '../../../shared/hooks/useToast';
import { TeacherNav } from '../components/TeacherNav';
import { api } from '../../../services/api';

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
}

interface BackendClass {
  id: string;
  name: string;
  subject: string;
  code: string;
  _count?: { students: number };
}

export const CreateTestPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const idCounterRef = useRef(0);

  const [testInfo, setTestInfo] = useState({
    title: '',
    subject: '',
    duration: '',
    totalMarks: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    isScheduled: false,
    classId: '',
  });

  const [questions, setQuestions] = useState<Question[]>([
    { id: '1', text: '', options: ['', '', '', ''], correctAnswer: 0 },
  ]);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const { data: classes = [] } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<BackendClass[]>,
  });

  const createTestMutation = useMutation({
    mutationFn: (testData: Parameters<typeof api.teacher.createTest>[0]) =>
      api.teacher.createTest(testData),
    onSuccess: (data: unknown) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-tests'] });
      const code = (data as { code?: string })?.code || '';
      const scheduleInfo = testInfo.isScheduled
        ? ` Scheduled ${testInfo.startDate} ${testInfo.startTime}–${testInfo.endDate} ${testInfo.endTime}.`
        : '';
      toast.success(
        code
          ? `Test created. Share code ${code} with your students.${scheduleInfo}`
          : `Test created successfully.${scheduleInfo}`
      );
      navigate('/teacher/dashboard');
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to create test');
    },
  });

  const addQuestion = () => {
    idCounterRef.current += 1;
    setQuestions([...questions, { id: `q-${idCounterRef.current}`, text: '', options: ['', '', '', ''], correctAnswer: 0 }]);
  };

  const updateQuestion = (id: string, field: keyof Question, value: string | number | string[]) => {
    setQuestions(questions.map(q => (q.id === id ? { ...q, [field]: value } : q)));
  };

  const updateOption = (questionId: string, optionIndex: number, value: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        const newOptions = [...q.options];
        newOptions[optionIndex] = value;
        return { ...q, options: newOptions };
      }
      return q;
    }));
  };

  const removeQuestion = (id: string) => {
    if (questions.length > 1) setQuestions(questions.filter(q => q.id !== id));
  };

  const duplicateQuestion = (id: string) => {
    const q = questions.find(q => q.id === id);
    if (q) {
      idCounterRef.current += 1;
      const newQ = { ...q, id: `dup-${id}-${idCounterRef.current}` };
      const index = questions.findIndex(q => q.id === id);
      const newQuestions = [...questions];
      newQuestions.splice(index + 1, 0, newQ);
      setQuestions(newQuestions);
      toast.success('Question duplicated!');
    }
  };

  const parseBulkQuestions = () => {
    try {
      const lines = bulkText.trim().split('\n').filter(line => line.trim());
      const newQuestions: Question[] = [];
      let currentQuestion: { text: string; correctAnswer: number } | null = null;
      let options: string[] = [];

      for (const line of lines) {
        const trimmedLine = line.trim();
        if (/^Q\d+\./.test(trimmedLine)) {
          if (currentQuestion && options.length === 4) {
            newQuestions.push({ id: `bulk-${Math.random().toString(36).slice(2)}`, text: currentQuestion.text, options, correctAnswer: currentQuestion.correctAnswer });
          }
          currentQuestion = { text: trimmedLine.replace(/^Q\d+\.\s*/, '').replace(/\?$/, '').trim() + '?', correctAnswer: 0 };
          options = [];
        } else if (/^[A-D]\./.test(trimmedLine)) {
          options.push(trimmedLine.substring(2).trim());
        } else if (/^Correct:\s*[A-D]/i.test(trimmedLine)) {
          const correctLetter = trimmedLine.match(/^Correct:\s*([A-D])/i)?.[1].toUpperCase();
          if (correctLetter && currentQuestion) {
            currentQuestion.correctAnswer = correctLetter.charCodeAt(0) - 'A'.charCodeAt(0);
          }
        }
      }
      if (currentQuestion && options.length === 4) {
        newQuestions.push({ id: `bulk-end-${Math.random().toString(36).slice(2)}`, text: currentQuestion.text, options, correctAnswer: currentQuestion.correctAnswer });
      }
      if (newQuestions.length > 0) {
        setQuestions([...questions, ...newQuestions]);
        setBulkText('');
        setShowBulkImport(false);
        toast.success(`Added ${newQuestions.length} questions!`);
      } else {
        toast.error('No valid questions found. Check the format.');
      }
    } catch {
      toast.error('Error parsing questions. Please check the format.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        if (file.name.endsWith('.json')) {
          const data = JSON.parse(content);
          if (Array.isArray(data)) {
            const newQuestions = data.map((q: Record<string, unknown>) => ({
              id: `import-${Math.random().toString(36).slice(2)}`,
              text: (q.text as string) || (q.question as string) || '',
              options: (q.options as string[]) || [],
              correctAnswer: (q.correctAnswer as number) || 0,
            }));
            setQuestions([...questions, ...newQuestions]);
            toast.success(`Imported ${newQuestions.length} questions!`);
          }
        } else if (file.name.endsWith('.csv')) {
          setBulkText(content);
          setShowBulkImport(true);
        }
      } catch {
        toast.error('Error reading file. Please check the format.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testInfo.classId) { toast.error('Please select a class to assign this test'); return; }
    if (testInfo.isScheduled) {
      if (!testInfo.startDate || !testInfo.startTime || !testInfo.endDate || !testInfo.endTime) { toast.error('Please fill in all scheduling fields'); return; }
      const startDateTime = new Date(`${testInfo.startDate}T${testInfo.startTime}`);
      const endDateTime = new Date(`${testInfo.endDate}T${testInfo.endTime}`);
      if (startDateTime >= endDateTime) { toast.error('End date/time must be after start date/time'); return; }
      if (startDateTime < new Date()) { toast.error('Start date/time cannot be in the past'); return; }
    }

    const startDate = testInfo.isScheduled && testInfo.startDate && testInfo.startTime
      ? new Date(`${testInfo.startDate}T${testInfo.startTime}`).toISOString() : undefined;
    const endDate = testInfo.isScheduled && testInfo.endDate && testInfo.endTime
      ? new Date(`${testInfo.endDate}T${testInfo.endTime}`).toISOString() : undefined;

    createTestMutation.mutate({
      title: testInfo.title,
      subject: testInfo.subject,
      duration: parseInt(testInfo.duration),
      totalMarks: parseInt(testInfo.totalMarks),
      classId: testInfo.classId,
      questions: questions.map(q => ({ text: q.text, options: q.options, correctAnswer: q.correctAnswer, marks: 1 })),
      startDate,
      endDate,
      isScheduled: testInfo.isScheduled,
    });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
      <TeacherNav />
      <div className="flex-1 min-w-0 max-w-4xl space-y-5 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Teaching Tools</p>
            <h1 className="mt-0.5 text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="🧪" /> Create Test for Students</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Design a class assessment and generate a shareable test code</p>
          </div>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4">Test Information</h2>
            <div className="mb-4 sm:mb-6 p-3.5 sm:p-4 bg-amber-50/50 border border-[#E5DDD0] rounded-xl">
              <label className="block text-xs sm:text-sm font-medium text-primary mb-2">Assign to Class <span className="text-red-500">*</span></label>
              {classes.length === 0 ? (
                <div className="text-center py-3 sm:py-4">
                  <p className="text-xs sm:text-sm text-gray-600 mb-2 sm:mb-3">You haven't created any classes yet</p>
                  <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/teacher/classes')}>Create a Class First</Button>
                </div>
              ) : (
                <>
                  <select value={testInfo.classId} onChange={(e) => setTestInfo({ ...testInfo, classId: e.target.value })} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" required>
                    <option value="">Select a class...</option>
                    {classes.map((cls) => (<option key={cls.id} value={cls.id}>{cls.name} - {cls.subject} ({cls.code})</option>))}
                  </select>
                  <p className="text-xs text-gray-600 mt-2">{<AppIcon glyph="💡" />} Only students who have joined this class can access this test</p>
                </>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Test Title" placeholder="e.g., Algebra Mid-term Test" value={testInfo.title} onChange={(e) => setTestInfo({ ...testInfo, title: e.target.value })} required />
              <Input label="Subject" placeholder="e.g., Mathematics" value={testInfo.subject} onChange={(e) => setTestInfo({ ...testInfo, subject: e.target.value })} required />
              <Input label="Duration (minutes)" type="number" placeholder="e.g., 60" value={testInfo.duration} onChange={(e) => setTestInfo({ ...testInfo, duration: e.target.value })} required />
              <Input label="Total Marks" type="number" placeholder="e.g., 100" value={testInfo.totalMarks} onChange={(e) => setTestInfo({ ...testInfo, totalMarks: e.target.value })} required />
            </div>
          </Card>

          <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
            <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
              <input type="checkbox" id="schedule-test" checked={testInfo.isScheduled} onChange={(e) => setTestInfo({ ...testInfo, isScheduled: e.target.checked })} className="w-4 h-4 sm:w-5 sm:h-5 rounded border-gray-300" />
              <label htmlFor="schedule-test" className="text-base sm:text-lg lg:text-xl font-bold text-primary cursor-pointer">{<AppIcon glyph="📅" />} Schedule Test (Optional)</label>
            </div>
            {testInfo.isScheduled && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-3 sm:space-y-4">
                <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4">Set a time window when students can access this test.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Start Date <span className="text-red-500">*</span></label>
                    <input type="date" value={testInfo.startDate} onChange={(e) => setTestInfo({ ...testInfo, startDate: e.target.value })} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" required={testInfo.isScheduled} />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">Start Time <span className="text-red-500">*</span></label>
                    <input type="time" value={testInfo.startTime} onChange={(e) => setTestInfo({ ...testInfo, startTime: e.target.value })} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" required={testInfo.isScheduled} />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">End Date <span className="text-red-500">*</span></label>
                    <input type="date" value={testInfo.endDate} onChange={(e) => setTestInfo({ ...testInfo, endDate: e.target.value })} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" required={testInfo.isScheduled} />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">End Time <span className="text-red-500">*</span></label>
                    <input type="time" value={testInfo.endTime} onChange={(e) => setTestInfo({ ...testInfo, endTime: e.target.value })} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" required={testInfo.isScheduled} />
                  </div>
                </div>
              </motion.div>
            )}
          </Card>

          <div className="space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3">
              <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary">Questions ({questions.length})</h2>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={addQuestion}>+ Add One</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setShowBulkImport(!showBulkImport)}>{<AppIcon glyph="📋" />} Bulk Import</Button>
                <label className="cursor-pointer">
                  <input type="file" accept=".json,.csv,.txt" onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-smooth">{<AppIcon glyph="📁" />} Upload File</span>
                </label>
              </div>
            </div>

            {showBulkImport && (
              <Card className="bg-blue-50 border-2 border-blue-200">
                <h3 className="font-bold text-primary mb-2">{<AppIcon glyph="📋" />} Bulk Import Questions</h3>
                <pre className="bg-white p-2 rounded border border-gray-300 text-xs overflow-x-auto mb-3">{`Q1. Your question here?\nA. Option one\nB. Option two\nC. Option three\nD. Option four\nCorrect: A`}</pre>
                <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="Paste your questions here..." className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary text-sm font-mono" rows={10} />
                <div className="flex gap-2 mt-3">
                  <Button type="button" variant="primary" size="sm" onClick={parseBulkQuestions}>Import Questions</Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => { setShowBulkImport(false); setBulkText(''); }}>Cancel</Button>
                </div>
              </Card>
            )}

            {questions.map((question, qIndex) => (
              <Card key={question.id}>
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-primary">Question {qIndex + 1}</h3>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => duplicateQuestion(question.id)} title="Duplicate">{<AppIcon glyph="📋" />}</Button>
                      {questions.length > 1 && (<Button type="button" variant="outline" size="sm" onClick={() => removeQuestion(question.id)}>{<AppIcon glyph="🗑️" />}</Button>)}
                    </div>
                  </div>
                  <textarea placeholder="Enter question text..." value={question.text} onChange={(e) => updateQuestion(question.id, 'text', e.target.value)} className="w-full px-3 sm:px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary" rows={2} required />
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-medium text-gray-700">Options:</p>
                    {question.options.map((option, oIndex) => (
                      <div key={oIndex} className="flex items-center gap-3">
                        <input type="radio" name={`correct-${question.id}`} checked={question.correctAnswer === oIndex} onChange={() => updateQuestion(question.id, 'correctAnswer', oIndex)} className="w-4 h-4" />
                        <Input placeholder={`Option ${oIndex + 1}`} value={option} onChange={(e) => updateOption(question.id, oIndex, e.target.value)} required />
                      </div>
                    ))}
                    <p className="text-xs text-gray-500">Select the correct answer</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
              <Button type="button" variant="outline" onClick={() => navigate('/teacher/dashboard')}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={createTestMutation.isPending}>
                {createTestMutation.isPending ? 'Creating...' : 'Create Test'}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
};

export default CreateTestPage;
