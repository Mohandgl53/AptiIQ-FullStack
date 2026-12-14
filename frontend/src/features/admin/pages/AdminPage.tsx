import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Badge } from '../../../shared/ui/Badge';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { api } from '../../../services/api';
import { useAuthStore } from '../../auth/store/authStore';
import { useNavigate } from 'react-router-dom';

type Section = 'overview' | 'users' | 'questions' | 'topics';

// ─── Question form state ───────────────────────────────────────────────────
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
  subjectId: '', chapterId: '', topicId: '', questionText: '',
  optionA: '', optionB: '', optionC: '', optionD: '',
  correctAnswer: 'A', difficulty: 'MEDIUM', explanation: '',
});

export const AdminPage = () => {
  const { logout } = useAuthStore();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [section, setSection] = useState<Section>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [qSubject, setQSubject] = useState('');
  const [qChapter, setQChapter] = useState('');
  const [qDifficulty, setQDifficulty] = useState('');
  const [qTopicId, setQTopicId] = useState('');
  const [qUnclassified, setQUnclassified] = useState(false);
  const [lessonUnclassified, setLessonUnclassified] = useState(true);
  const [showQForm, setShowQForm] = useState(false);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qForm, setQForm] = useState<QuestionForm>(emptyForm());
  const [topicSubject, setTopicSubject] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // ─── Queries ────────────────────────────────────────────────────────────────
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: api.admin.getStats,
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users', userSearch, userRoleFilter],
    queryFn: () => api.admin.getUsers(userSearch || undefined, userRoleFilter || undefined),
    enabled: section === 'users',
  });

  const { data: questions, isLoading: questionsLoading } = useQuery({
    queryKey: ['admin-questions', qSubject, qChapter, qDifficulty, qTopicId, qUnclassified],
    queryFn: () => api.admin.getQuestions(qSubject || undefined, qChapter || undefined, qDifficulty || undefined, { topicId: qTopicId || undefined, unclassified: qUnclassified }),
    enabled: section === 'questions',
  });

  const { data: subjects } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: api.admin.getSubjects,
  });

  const { data: chapters } = useQuery({
    queryKey: ['admin-chapters', topicSubject || qSubject],
    queryFn: () => api.admin.getChaptersBySubject(topicSubject || qSubject),
    enabled: !!(topicSubject || qSubject),
  });

  const { data: curriculum = [] } = useQuery({ queryKey: ['admin-curriculum'], queryFn: api.curriculum.getAll });
  const { data: lessonsToClassify = [], isLoading: lessonsLoading } = useQuery({
    queryKey: ['admin-lessons-classification', lessonUnclassified, topicSubject],
    queryFn: () => api.admin.getLessonsForClassification({ subjectId: topicSubject || undefined, unclassified: lessonUnclassified }),
    enabled: section === 'topics',
  });

  // ─── Mutations ──────────────────────────────────────────────────────────────
  const blockUser = useMutation({
    mutationFn: (id: string) => api.admin.blockUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const unblockUser = useMutation({
    mutationFn: (id: string) => api.admin.unblockUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => api.admin.deleteUser(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); setPendingConfirm(null); },
  });

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.admin.changeUserRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const createQuestion = useMutation({
    mutationFn: (data: Parameters<typeof api.admin.createQuestion>[0]) => api.admin.createQuestion(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-questions'] }); setShowQForm(false); setQForm(emptyForm()); setEditingQId(null); },
  });

  const updateQuestion = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) => api.admin.updateQuestion(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-questions'] }); setShowQForm(false); setQForm(emptyForm()); setEditingQId(null); },
  });

  const deleteQuestion = useMutation({
    mutationFn: (id: string) => api.admin.deleteQuestion(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-questions'] }); setPendingConfirm(null); },
  });

  const assignLessonTopic = useMutation({
    mutationFn: ({ lessonId, topicId }: { lessonId: string; topicId: string | null }) => api.admin.setLessonTopic(lessonId, topicId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-lessons-classification'] }); qc.invalidateQueries({ queryKey: ['admin-curriculum'] }); },
  });

  // ─── Helpers ────────────────────────────────────────────────────────────────
  const handleLogout = async () => { await logout(); navigate('/login'); };

  const openEditQuestion = (q: typeof questions extends Array<infer T> ? T : never) => {
    setQForm({
      subjectId: q.subject.id, chapterId: q.chapter?.id ?? '',
      topicId: q.topicId ?? '',
      questionText: q.questionText,
      optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
      correctAnswer: q.correctAnswer, difficulty: q.difficulty,
      explanation: q.explanation || '',
    });
    setEditingQId(q.id);
    setShowQForm(true);
  };

  const handleQSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      subjectId: qForm.subjectId,
      chapterId: qForm.chapterId || undefined,
      topicId: qForm.topicId || null,
      questionText: qForm.questionText,
      optionA: qForm.optionA, optionB: qForm.optionB, optionC: qForm.optionC, optionD: qForm.optionD,
      correctAnswer: qForm.correctAnswer,
      difficulty: qForm.difficulty,
      explanation: qForm.explanation || undefined,
    };
    if (editingQId) {
      updateQuestion.mutate({ id: editingQId, data: payload });
    } else {
      createQuestion.mutate(payload);
    }
  };

  const isBlocked = (u: { lockedUntil?: string | null }) =>
    !!u.lockedUntil && new Date(u.lockedUntil) > new Date();

  const navItems: { id: Section; label: string; icon: string }[] = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'questions', label: 'Question Bank', icon: '❓' },
    { id: 'topics', label: 'Curriculum & lessons', icon: '📚' },
  ];

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 p-6 gap-2 fixed h-full z-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-primary">{<AppIcon glyph="⚡" />} AptiIQ</h1>
          <p className="text-xs text-gray-500 mt-1">Admin Panel</p>
        </div>
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
              section === item.id
                ? 'bg-primary text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span><AppIcon glyph={item.icon} /></span>
            {item.label}
          </button>
        ))}
        <div className="mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-all"
          >
            <span>{<AppIcon glyph="🚪" />}</span> Logout
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex z-20">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            className={`flex-1 flex flex-col items-center py-3 text-xs font-medium transition-all ${
              section === item.id ? 'text-primary' : 'text-gray-500'
            }`}
          >
            <span className="text-lg"><AppIcon glyph={item.icon} /></span>
            {item.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <main className="flex-1 lg:ml-64 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>

          {/* ── OVERVIEW ── */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-primary">{<AppIcon glyph="📊" />} Platform Overview</h2>
                <p className="text-sm text-gray-500 mt-1">Real-time platform statistics</p>
              </div>
              {statsLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[...Array(7)].map((_, i) => <SkeletonCard key={i} />)}
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: stats?.totalUsers ?? 0, color: 'text-primary', icon: '👤' },
                    { label: 'Students', value: stats?.totalStudents ?? 0, color: 'text-blue-600', icon: '🎓' },
                    { label: 'Teachers', value: stats?.totalTeachers ?? 0, color: 'text-purple-600', icon: '👨‍🏫' },
                    { label: 'Active Today', value: stats?.activeToday ?? 0, color: 'text-green-600', icon: '🟢' },
                    {
                      label: 'Total Tests',
                      value: stats?.totalTests ?? 0,
                      detail: `${stats?.teacherTests ?? 0} teacher · ${stats?.completedPracticeTests ?? 0} practice attempts`,
                      color: 'text-orange-600',
                      icon: '📝',
                    },
                    { label: 'Questions', value: stats?.totalQuestions ?? 0, color: 'text-red-600', icon: '❓' },
                    { label: 'Subjects', value: stats?.totalSubjects ?? 0, color: 'text-teal-600', icon: '📚' },
                  ].map(s => (
                    <Card key={s.label}>
                      <p className="text-2xl mb-1"><AppIcon glyph={s.icon} /></p>
                      <p className={`text-2xl lg:text-3xl font-bold ${s.color}`}>{s.value}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                      {'detail' in s && <p className="text-[11px] text-gray-400 mt-1">{s.detail}</p>}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── USERS ── */}
          {section === 'users' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-primary">{<AppIcon glyph="👥" />} User Management</h2>
                <p className="text-sm text-gray-500 mt-1">Search, block, delete, and manage roles</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <select
                  value={userRoleFilter}
                  onChange={e => setUserRoleFilter(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All Roles</option>
                  <option value="STUDENT">Student</option>
                  <option value="TEACHER">Teacher</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              {usersLoading ? (
                <div className="space-y-3">{[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}</div>
              ) : (
                <Card>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200 text-left text-gray-500">
                          <th className="pb-3 pr-4 font-medium">Name</th>
                          <th className="pb-3 pr-4 font-medium hidden sm:table-cell">Email</th>
                          <th className="pb-3 pr-4 font-medium">Role</th>
                          <th className="pb-3 pr-4 font-medium hidden md:table-cell">Tests</th>
                          <th className="pb-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(users || []).map(u => (
                          <tr key={u.id} className="hover:bg-gray-50">
                            <td className="py-3 pr-4">
                              <p className="font-medium text-gray-800">{u.name}</p>
                              <p className="text-xs text-gray-400 sm:hidden">{u.email}</p>
                              {isBlocked(u) && <span className="text-xs text-red-500">{<AppIcon glyph="🔒" />} Blocked</span>}
                            </td>
                            <td className="py-3 pr-4 text-gray-600 hidden sm:table-cell">{u.email}</td>
                            <td className="py-3 pr-4">
                              <select
                                value={u.role}
                                onChange={e => changeRole.mutate({ id: u.id, role: e.target.value })}
                                className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                              >
                                <option value="STUDENT">Student</option>
                                <option value="TEACHER">Teacher</option>
                                <option value="ADMIN">Admin</option>
                              </select>
                            </td>
                            <td className="py-3 pr-4 text-gray-600 hidden md:table-cell">{u._count.tests}</td>
                            <td className="py-3">
                              <div className="flex items-center gap-2">
                                {isBlocked(u) ? (
                                  <button
                                    onClick={() => unblockUser.mutate(u.id)}
                                    className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-lg hover:bg-green-200 transition-colors"
                                  >Unblock</button>
                                ) : (
                                  <button
                                    onClick={() => blockUser.mutate(u.id)}
                                    className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded-lg hover:bg-yellow-200 transition-colors"
                                  >Block</button>
                                )}
                                <button
                                  onClick={() => setPendingConfirm({
                                    title: `Delete ${u.name}?`,
                                    description: 'This removes the user account and its access to AptiIQ. This action cannot be undone.',
                                    confirmLabel: 'Delete user',
                                    onConfirm: () => deleteUser.mutate(u.id),
                                  })}
                                  className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-lg hover:bg-red-200 transition-colors"
                                >Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {(users || []).length === 0 && (
                          <tr><td colSpan={5} className="py-8 text-center text-gray-400">No users found</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* ── QUESTION BANK ── */}
          {section === 'questions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl lg:text-3xl font-bold text-primary">{<AppIcon glyph="❓" />} Question Bank</h2>
                  <p className="text-sm text-gray-500 mt-1">Create, edit, and delete questions</p>
                </div>
                <button
                  onClick={() => { setShowQForm(true); setEditingQId(null); setQForm(emptyForm()); }}
                  className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
                >+ Add Question</button>
              </div>

              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={qSubject}
                  onChange={e => { setQSubject(e.target.value); setQChapter(''); }}
                  className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All Subjects</option>
                  {(subjects || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select
                  value={qChapter}
                  onChange={e => setQChapter(e.target.value)}
                  disabled={!qSubject}
                  className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                >
                  <option value="">All Chapters</option>
                  {(chapters || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select
                  value={qDifficulty}
                  onChange={e => setQDifficulty(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">All Difficulties</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
                <select value={qTopicId} onChange={e => setQTopicId(e.target.value)} className="border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="">All Topics</option>
                  {curriculum.flatMap(domain => domain.units.flatMap(unit => unit.topics.map(topic => <option key={topic.id} value={topic.id}>{domain.name} › {unit.name} › {topic.name}</option>)))}
                </select>
                <label className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
                  <input type="checkbox" checked={qUnclassified} onChange={e => setQUnclassified(e.target.checked)} />
                  Unclassified only
                </label>
              </div>

              {/* Question Form Modal */}
              {showQForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                    <h3 className="text-lg font-bold text-primary mb-4">{editingQId ? 'Edit Question' : 'New Question'}</h3>
                    <form onSubmit={handleQSubmit} className="space-y-4">
                      {!editingQId && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-xs font-medium text-gray-600 mb-1 block">Subject *</label>
                            <select required value={qForm.subjectId} onChange={e => setQForm(f => ({ ...f, subjectId: e.target.value, chapterId: '' }))}
                              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                              <option value="">Select subject</option>
                              {(subjects || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-gray-600 mb-1 block">Chapter</label>
                            <select value={qForm.chapterId} onChange={e => setQForm(f => ({ ...f, chapterId: e.target.value }))} disabled={!qForm.subjectId}
                              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50">
                              <option value="">No chapter</option>
                              {(chapters || []).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                          </div>
                        </div>
                      )}
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1 block">Curriculum Topic (optional)</label>
                        <select value={qForm.topicId} onChange={e => setQForm(f => ({ ...f, topicId: e.target.value }))}
                          className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                          <option value="">Unclassified</option>
                          {curriculum.filter(domain => !qForm.subjectId || domain.id === qForm.subjectId).flatMap(domain => domain.units.flatMap(unit => unit.topics.map(topic => <option key={topic.id} value={topic.id}>{domain.name} › {unit.name} › {topic.name}</option>)))}
                        </select>
                        <p className="mt-1 text-xs text-slate-500">Only assign a topic when it is verified for this question.</p>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1 block">Question Text *</label>
                        <textarea required rows={3} value={qForm.questionText} onChange={e => setQForm(f => ({ ...f, questionText: e.target.value }))}
                          className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {(['A', 'B', 'C', 'D'] as const).map(opt => (
                          <div key={opt}>
                            <label className="text-xs font-medium text-gray-600 mb-1 block">Option {opt} *</label>
                            <input required type="text" value={qForm[`option${opt}` as keyof QuestionForm]}
                              onChange={e => setQForm(f => ({ ...f, [`option${opt}`]: e.target.value }))}
                              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-medium text-gray-600 mb-1 block">Correct Answer *</label>
                          <select required value={qForm.correctAnswer} onChange={e => setQForm(f => ({ ...f, correctAnswer: e.target.value }))}
                            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                            <option value="A">A</option><option value="B">B</option>
                            <option value="C">C</option><option value="D">D</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-600 mb-1 block">Difficulty *</label>
                          <select required value={qForm.difficulty} onChange={e => setQForm(f => ({ ...f, difficulty: e.target.value }))}
                            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                            <option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 mb-1 block">Explanation</label>
                        <textarea rows={2} value={qForm.explanation} onChange={e => setQForm(f => ({ ...f, explanation: e.target.value }))}
                          className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
                      </div>
                      <div className="flex gap-3 pt-2">
                        <button type="submit" className="flex-1 bg-primary text-white py-2 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">
                          {editingQId ? 'Update' : 'Create'}
                        </button>
                        <button type="button" onClick={() => { setShowQForm(false); setEditingQId(null); setQForm(emptyForm()); }}
                          className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* Questions list */}
              {questionsLoading ? (
                <div className="space-y-3">{[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}</div>
              ) : (
                <div className="space-y-3">
                  {(questions || []).map(q => (
                    <Card key={q.id}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 mb-2">{q.questionText}</p>
                          <div className="grid grid-cols-2 gap-1 text-xs text-gray-500 mb-2">
                            <span>A: {q.optionA}</span><span>B: {q.optionB}</span>
                            <span>C: {q.optionC}</span><span>D: {q.optionD}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="success" size="sm">✓ {q.correctAnswer}</Badge>
                            <Badge variant={q.difficulty === 'EASY' ? 'success' : q.difficulty === 'HARD' ? 'danger' : 'warning'} size="sm">
                              {q.difficulty}
                            </Badge>
                            <span className="text-xs text-gray-400">{q.subject.name}{q.chapter ? ` › ${q.chapter.name}` : ''}</span>
                            <span className={`text-xs ${q.topic ? 'text-emerald-700' : 'text-amber-700'}`}>{q.topic ? `Topic: ${q.topic.name}` : 'Unclassified'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button onClick={() => openEditQuestion(q)}
                            className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-lg hover:bg-blue-200 transition-colors">Edit</button>
                          <button onClick={() => setPendingConfirm({
                            title: 'Delete this question?',
                            description: 'This question will be removed from the question bank and any future test creation. This action cannot be undone.',
                            confirmLabel: 'Delete question',
                            onConfirm: () => deleteQuestion.mutate(q.id),
                          })}
                            className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-lg hover:bg-red-200 transition-colors">Delete</button>
                        </div>
                      </div>
                    </Card>
                  ))}
                  {(questions || []).length === 0 && (
                    <Card><p className="text-center text-gray-400 py-8">No questions found. Try adjusting filters or add a new question.</p></Card>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── TOPICS ── */}
          {section === 'topics' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl lg:text-3xl font-bold text-primary">{<AppIcon glyph="📚" />} Curriculum &amp; lesson assignment</h2>
                <p className="text-sm text-gray-500 mt-1">Review the canonical Domain → Unit → Topic map and assign lessons only when the match is known. Existing lessons remain unclassified until an admin assigns them.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {curriculum.map(domain => <Card key={domain.id} className="!p-4"><p className="font-semibold text-slate-900">{domain.name}</p><p className="mt-1 text-xs text-slate-600">{domain.units.length} units · {domain.topicCount} topics</p></Card>)}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select value={topicSubject} onChange={e => setTopicSubject(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="">All domains</option>{(subjects || []).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={lessonUnclassified} onChange={e => setLessonUnclassified(e.target.checked)} /> Show unclassified lessons only</label>
                <span className="text-xs text-slate-500">No topic is inferred from chapter names.</span>
              </div>
              {lessonsLoading ? <SkeletonCard /> : <div className="space-y-2">
                {lessonsToClassify.map(lesson => {
                  const options = curriculum.filter(domain => domain.id === lesson.chapter.subjectId).flatMap(domain => domain.units.flatMap(unit => unit.topics.map(topic => ({ id: topic.id, label: `${unit.name} › ${topic.name}` }))));
                  return <Card key={lesson.id} className="!p-3"><div className="grid gap-3 sm:grid-cols-[1fr_minmax(220px,360px)] sm:items-center"><div><p className="font-medium text-slate-900">{lesson.name}</p><p className="mt-1 text-xs text-slate-500">{lesson.chapter.subject.name} › {lesson.chapter.name} · {lesson.topic ? `Currently: ${lesson.topic.name}` : 'Unclassified'}</p></div><select aria-label={`Assign topic for ${lesson.name}`} value={lesson.topicId ?? ''} disabled={assignLessonTopic.isPending} onChange={e => assignLessonTopic.mutate({ lessonId: lesson.id, topicId: e.target.value || null })} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="">Unclassified</option>{options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></div></Card>;
                })}
                {lessonsToClassify.length === 0 && <Card><p className="py-6 text-center text-sm text-slate-500">No lessons match this filter.</p></Card>}
              </div>}
              <h3 className="pt-2 text-lg font-semibold text-slate-900">Legacy chapter inventory</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(subjects || []).map(s => (
                  <Card key={s.id}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-bold text-gray-800">{s.icon && <span className="mr-1"><AppIcon glyph={s.icon} /></span>}{s.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{s._count.chapters} chapters · {s._count.questions} questions</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setTopicSubject(topicSubject === s.id ? '' : s.id)}
                      className="text-xs text-primary font-medium hover:underline"
                    >
                      {topicSubject === s.id ? 'Hide chapters ▲' : 'View chapters ▼'}
                    </button>
                    {topicSubject === s.id && (
                      <div className="mt-3 space-y-2">
                        {(chapters || []).map(c => (
                          <div key={c.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                            <span className="text-sm text-gray-700">{c.name}</span>
                            <span className="text-xs text-gray-400">{c._count.lessons} lessons · {c._count.questions} Qs</span>
                          </div>
                        ))}
                        {(chapters || []).length === 0 && (
                          <p className="text-xs text-gray-400 text-center py-2">No chapters yet</p>
                        )}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}

        </motion.div>
      </main>
      <ConfirmDialog
        isOpen={!!pendingConfirm}
        title={pendingConfirm?.title ?? ''}
        description={pendingConfirm?.description ?? ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        isLoading={deleteUser.isPending || deleteQuestion.isPending}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => pendingConfirm?.onConfirm()}
      />
    </div>
  );
};

export default AdminPage;
