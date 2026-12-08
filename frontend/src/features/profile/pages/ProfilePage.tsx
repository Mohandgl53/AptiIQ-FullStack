import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { useToast } from '../../../shared/hooks/useToast';
import { useAuthStore } from '../../auth/store/authStore';
import { getErrorMessage } from '../../../shared/utils/errors';
import type { TestHistoryItem } from '../../../shared/types';

type ContentTab = 'test history' | 'lessons' | 'achievements' | 'solutions';
interface ProfileForm { name: string; college: string; linkedinUrl: string; }
interface PasswordForm { currentPassword: string; newPassword: string; confirmPassword: string; }

// ── Circular ring component ──────────────────────────────────────────────────
function Ring({ value, max, label, color }: { value: number; max: number; label: string; color: string }) {
  const r = 28;
  const circ = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const dash = pct * circ;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-16 h-16">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r={r} fill="none" stroke="#e5e7eb" strokeWidth="5" />
          <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5"
            strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm font-bold text-gray-800">{value}</span>
        <span className={`absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full`} style={{ background: color }} />
      </div>
      <span className="font-mono text-xs" style={{ color }}>{label}</span>
    </div>
  );
}

// ── Heatmap ──────────────────────────────────────────────────────────────────
function Heatmap({ testHistory }: { testHistory: TestHistoryItem[] }) {
  const today = new Date();
  const cells: { date: string; count: number }[] = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const count = testHistory.filter(t => t.completedAt?.slice(0, 10) === ds).length;
    cells.push({ date: ds, count });
  }
  const colors = ['#e5e7eb', '#bbf7d0', '#4ade80', '#16a34a', '#14532d'];
  return (
    <div>
      <p className="font-mono text-xs text-gray-400 mb-2">past 3 months</p>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(13, 1fr)' }}>
        {cells.map((c, i) => (
          <div key={i} title={`${c.date}: ${c.count} tests`}
            className="w-4 h-4 rounded-sm"
            style={{ background: colors[Math.min(c.count, 4)] }} />
        ))}
      </div>
      <div className="flex items-center gap-1 mt-2">
        <span className="font-mono text-xs text-gray-400">less</span>
        {colors.map((c, i) => <div key={i} className="w-3 h-3 rounded-sm" style={{ background: c }} />)}
        <span className="font-mono text-xs text-gray-400">more</span>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
const ProfilePage = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const currentUser = useAuthStore((s) => s.user);
  const [contentTab, setContentTab] = useState<ContentTab>('test history');
  const [showEdit, setShowEdit] = useState(false);
  const [showSecurity, setShowSecurity] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: profile, isLoading } = useQuery({ queryKey: [QUERY_KEYS.PROFILE], queryFn: api.profile.get });
  const { data: testHistory = [] } = useQuery({ queryKey: ['profile-test-history'], queryFn: () => api.profile.getTestHistory(20) });
  const { data: analytics } = useQuery({ queryKey: ['student-analytics'], queryFn: api.analytics.get });
  const { data: teacherAnalytics } = useQuery({ queryKey: ['teacher-analytics'], queryFn: api.teacher.getAnalytics, enabled: currentUser?.role === 'teacher' });

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileForm>({
    values: { name: profile?.name || '', college: profile?.college || '', linkedinUrl: profile?.linkedinUrl || '' },
  });
  const { register: regPwd, handleSubmit: handlePwd, reset: resetPwd, watch, formState: { errors: pwdErrors } } = useForm<PasswordForm>();

  const updateMutation = useMutation({
    mutationFn: (d: ProfileForm) => api.profile.update({ name: d.name, college: d.college, linkedinUrl: d.linkedinUrl }),
    onSuccess: (u) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
      if (currentUser) setUser({ ...currentUser, name: u.name, college: u.college });
      toast.success('Profile updated!'); setShowEdit(false);
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const passwordMutation = useMutation({
    mutationFn: (d: PasswordForm) => api.profile.changePassword(d.currentPassword, d.newPassword),
    onSuccess: () => { toast.success('Password changed!'); resetPwd(); setShowSecurity(false); },
    onError: (e) => toast.error(getErrorMessage(e, 'Failed')),
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    try {
      setUploadingImage(true);
      
      // Upload file
      const uploadResult = await api.upload.file(file);
      
      // Update profile with new image URL
      await api.profile.update({ profilePictureUrl: uploadResult.fileUrl });
      
      // Refresh profile data
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
      
      // Update auth store
      if (currentUser) {
        setUser({ ...currentUser, profilePicture: uploadResult.fileUrl });
      }
      
      toast.success('Profile picture updated!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to upload image'));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  if (isLoading) return (
    <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
      <div className="max-w-6xl w-full mx-auto px-4 py-8 space-y-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-white/60 rounded-xl animate-pulse" />)}
      </div>
    </div>
  );

  if (!profile) return (
    <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center">
      <div className="text-center">
        <p className="font-mono text-gray-500 mb-3">could not load profile</p>
        <button onClick={() => window.location.reload()} className="font-mono text-xs text-amber-500 hover:underline">retry →</button>
      </div>
    </div>
  );

  const role = profile?.role?.toLowerCase() || 'student';
  const initials = profile?.name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  const joinedStr = profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '';
  const memberDays = profile?.createdAt ? Math.floor((Date.now() - new Date(profile.createdAt).getTime()) / 86400000) : 0;

  // Difficulty breakdown from analytics
  const easy = analytics?.difficultyBreakdown?.EASY ?? 0;
  const medium = analytics?.difficultyBreakdown?.MEDIUM ?? 0;
  const hard = analytics?.difficultyBreakdown?.HARD ?? 0;
  const totalSolved = easy + medium + hard;

  const contentTabs: ContentTab[] = ['test history', 'lessons', 'achievements', 'solutions'];

  return (
    <div className="min-h-screen bg-[#f5f0e8]" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
      <div className="max-w-6xl mx-auto px-3 py-5 sm:px-5 sm:py-8 lg:px-7 space-y-4 sm:space-y-5">

        {/* ── HEADER CARD ── */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            {/* Avatar with upload */}
            <div className="relative group h-24 w-24 flex-shrink-0 self-start sm:h-28 sm:w-28 lg:h-32 lg:w-32">
              <div className="h-full w-full rounded-full bg-[#1a1a1a] flex items-center justify-center font-mono font-bold text-3xl text-amber-400 ring-4 ring-amber-100 sm:text-4xl">
                {profile?.profilePictureUrl
                  ? <img src={profile.profilePictureUrl} alt="" className="w-full h-full rounded-full object-cover" />
                  : initials}
              </div>
              {/* Upload overlay */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                aria-label="Change profile picture"
                className="absolute bottom-0 right-0 flex h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-white bg-slate-900 shadow-md transition-opacity cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 sm:inset-0 sm:h-auto sm:w-auto sm:rounded-full sm:border-0 sm:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                title="Change profile picture"
              >
                {uploadingImage ? (
                  <svg className="w-6 h-6 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-1">{profile?.name}</h1>
              <p className="font-mono text-sm sm:text-base text-gray-500 mb-3 break-all">{profile?.email}</p>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex min-h-9 items-center gap-1 bg-[#1a1a1a] text-amber-400 font-mono text-sm px-3 py-1 rounded">
                  {<AppIcon glyph="★" />} {role}
                </span>
                <span className="inline-flex min-h-9 items-center gap-1 border border-gray-300 text-gray-600 font-mono text-sm px-3 py-1 rounded">
                  {<AppIcon glyph="★" />} rank —
                </span>
                {profile?.college && (
                  <span className="inline-flex min-h-9 items-center font-mono text-sm text-gray-600 border border-gray-200 px-3 py-1 rounded">{profile.college}</span>
                )}
              </div>
              <p className="font-mono text-sm text-gray-500">
                joined {joinedStr} · member for {memberDays}d
              </p>
              {profile?.linkedinUrl && (
                <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer"
                  className="font-mono text-sm text-blue-600 hover:underline mt-2 inline-flex min-h-10 items-center">
                  linkedin {<AppIcon glyph="↗" />}
                </a>
              )}
            </div>
            {/* Edit button */}
            <div className="flex w-full gap-2 sm:ml-auto sm:w-auto sm:flex-shrink-0">
              <button onClick={() => { setShowEdit(!showEdit); setShowSecurity(false); }}
                className="min-h-[44px] flex-1 font-mono text-sm border border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors sm:flex-none">
                {showEdit ? 'cancel' : 'edit profile'}
              </button>
              <button onClick={() => { setShowSecurity(!showSecurity); setShowEdit(false); }}
                className="min-h-[44px] flex-1 font-mono text-sm border border-gray-300 text-gray-700 hover:border-gray-500 hover:text-gray-900 px-4 py-2 rounded-lg transition-colors sm:flex-none">
                {showSecurity ? 'cancel' : 'security'}
              </button>
            </div>
          </div>

          {/* Edit form */}
          {showEdit && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="mt-5 pt-5 border-t border-gray-100">
              <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="grid sm:grid-cols-2 gap-4">
                <Input label="Full Name" error={errors.name?.message}
                  {...register('name', { required: 'Required', minLength: { value: 2, message: 'Min 2 chars' } })} />
                <Input label="College / Institution" placeholder="e.g. IIT Bombay" {...register('college')} />
                <Input label="LinkedIn URL" placeholder="https://linkedin.com/in/..." {...register('linkedinUrl')} />
                <div className="flex items-end">
                  <Button type="submit" variant="primary" isLoading={updateMutation.isPending} className="w-full">save changes</Button>
                </div>
              </form>
            </motion.div>
          )}

          {/* Security form */}
          {showSecurity && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="mt-5 pt-5 border-t border-gray-100">
              <form onSubmit={handlePwd((d) => {
                if (d.newPassword !== d.confirmPassword) { toast.error("Passwords don't match"); return; }
                passwordMutation.mutate(d);
              })} className="grid sm:grid-cols-3 gap-4">
                <Input label="Current Password" type="password" showPasswordToggle error={pwdErrors.currentPassword?.message}
                  {...regPwd('currentPassword', { required: 'Required' })} />
                <Input label="New Password" type="password" showPasswordToggle error={pwdErrors.newPassword?.message}
                  {...regPwd('newPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
                <Input label="Confirm Password" type="password" showPasswordToggle error={pwdErrors.confirmPassword?.message}
                  {...regPwd('confirmPassword', { required: 'Required', validate: v => v === watch('newPassword') || "No match" })} />
                <div className="sm:col-span-3">
                  <Button type="submit" variant="primary" isLoading={passwordMutation.isPending}>update password</Button>
                </div>
              </form>
            </motion.div>
          )}
        </div>

        {/* ── MAIN GRID ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* ── LEFT COLUMN ── */}
          <div className="space-y-4">
            {/* Activity */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <p className="font-mono text-xs text-gray-400 uppercase tracking-widest mb-4">activity</p>
              <div className="space-y-3">
                {[
                  { dot: '#ef4444', label: 'streak', value: `${profile?.currentStreak ?? 0}d` },
                  { dot: '#f59e0b', label: 'best streak', value: `${profile?.longestStreak ?? 0}d` },
                  { dot: '#22c55e', label: 'badges', value: String(profile?.badges?.length ?? 0) },
                  { dot: '#3b82f6', label: 'solutions', value: String(totalSolved) },
                ].map(({ dot, label, value }) => (
                  <div key={label} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: dot }} />
                      <span className="font-mono text-sm text-gray-600">{label}</span>
                    </div>
                    <span className="font-mono text-sm text-gray-800 font-semibold">{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <p className="font-mono text-xs text-gray-400 uppercase tracking-widest mb-3">submission heatmap</p>
              <Heatmap testHistory={testHistory} />
            </div>

            {/* Teacher: top performers */}
            {role === 'teacher' && teacherAnalytics?.topPerformers && teacherAnalytics.topPerformers.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-5">
                <p className="font-mono text-xs text-gray-400 uppercase tracking-widest mb-4">top performers</p>
                <div className="space-y-2">
                  {teacherAnalytics.topPerformers.map((s, i) => (
                    <div key={s.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-gray-400 w-4">{i + 1}.</span>
                        <span className="font-mono text-sm text-gray-700">{s.name}</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-emerald-600">{s.avgScore}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="lg:col-span-2 space-y-4">
            {/* Stat boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(() => {
                const boxes = role === 'student'
                  ? [
                      { value: profile?.stats?.totalTests ?? 0, label: 'tests\ntaken' },
                      { value: profile?.stats?.completedLessons ?? 0, label: 'lessons\ndone' },
                      { value: analytics?.averageScore ? Math.round(analytics.averageScore) + '%' : '—', label: 'avg score' },
                      { value: analytics?.highestScore ? Math.round(analytics.highestScore) + '%' : '—', label: 'best score' },
                    ]
                  : role === 'teacher'
                  ? [
                      { value: teacherAnalytics?.totalStudents ?? 0, label: 'students' },
                      { value: teacherAnalytics?.totalTests ?? 0, label: 'tests\ncreated' },
                      { value: teacherAnalytics?.totalSubmissions ?? 0, label: 'submissions' },
                      { value: teacherAnalytics?.avgScore ? Math.round(teacherAnalytics.avgScore) + '%' : '—', label: 'avg score' },
                    ]
                  : [
                      { value: profile?.stats?.totalTests ?? 0, label: 'total tests' },
                      { value: profile?.stats?.completedLessons ?? 0, label: 'lessons' },
                      { value: '—', label: 'avg score' },
                      { value: '—', label: 'best score' },
                    ];
                return boxes.map(({ value, label }) => (
                  <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                    <p className="font-mono text-2xl font-bold text-gray-900">{value}</p>
                    <p className="font-mono text-xs text-gray-400 mt-1 whitespace-pre-line">{label}</p>
                  </div>
                ));
              })()}
            </div>

            {/* Problem solving rings */}
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <p className="font-mono text-xs text-gray-400 uppercase tracking-widest mb-5">
                {role === 'teacher' ? 'score distribution' : 'problem solving'}
              </p>
              {role === 'student' ? (
                <div className="flex items-center justify-around">
                  <Ring value={easy} max={Math.max(totalSolved, 1)} label="easy" color="#22c55e" />
                  <Ring value={medium} max={Math.max(totalSolved, 1)} label="medium" color="#f59e0b" />
                  <Ring value={hard} max={Math.max(totalSolved, 1)} label="hard" color="#ef4444" />
                </div>
              ) : role === 'teacher' && teacherAnalytics ? (
                <div className="flex items-center justify-around">
                  <Ring value={teacherAnalytics.scoreDistribution.excellent} max={Math.max(teacherAnalytics.totalSubmissions, 1)} label="excellent" color="#22c55e" />
                  <Ring value={teacherAnalytics.scoreDistribution.good} max={Math.max(teacherAnalytics.totalSubmissions, 1)} label="good" color="#f59e0b" />
                  <Ring value={teacherAnalytics.scoreDistribution.needHelp} max={Math.max(teacherAnalytics.totalSubmissions, 1)} label="needs help" color="#ef4444" />
                </div>
              ) : (
                <p className="font-mono text-sm text-gray-400 text-center py-4">no data yet</p>
              )}
            </div>

            {/* Tabbed content */}
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {/* Tab bar */}
              <div className="flex overflow-x-auto border-b border-gray-100">
                {contentTabs.map(t => (
                  <button key={t} onClick={() => setContentTab(t)}
                    className={`min-h-[44px] shrink-0 px-3 sm:px-4 py-3 font-mono text-sm transition-colors ${contentTab === t ? 'text-gray-900 font-bold border-b-2 border-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                    {t}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div className="p-5 min-h-[200px]">
                {contentTab === 'test history' && (
                  testHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="font-mono text-sm text-gray-400">no test history yet</p>
                      <button onClick={() => navigate('/test')} className="font-mono text-xs text-amber-500 hover:underline">take a test →</button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {testHistory.map((t) => {
                        const pct = Math.round(t.score);
                        return (
                          <div key={t.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                            <div className={`w-10 h-10 rounded flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 ${pct >= 75 ? 'bg-emerald-50 text-emerald-700' : pct >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                              {pct}%
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-mono text-sm text-gray-800 truncate">{t.testType.toLowerCase()}{t.subject ? ` · ${t.subject}` : ''}</p>
                              <p className="font-mono text-xs text-gray-400">{t.correctAnswers}/{t.totalQuestions} correct · {t.completedAt ? new Date(t.completedAt).toLocaleDateString() : ''}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}

                {contentTab === 'lessons' && (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <p className="font-mono text-2xl font-bold text-gray-800">{profile?.stats?.completedLessons ?? 0}</p>
                    <p className="font-mono text-sm text-gray-400">lessons completed</p>
                    <button onClick={() => navigate('/subjects')} className="font-mono text-xs text-amber-500 hover:underline">continue learning →</button>
                  </div>
                )}

                {contentTab === 'achievements' && (
                  profile?.badges && profile.badges.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                      {profile.badges.map((b) => (
                        <div key={b.id} title={`${b.name}: ${b.description}`}
                          className="aspect-square flex flex-col items-center justify-center gap-1 bg-gray-50 rounded-lg hover:bg-amber-50 transition-colors cursor-default p-2">
                          <span className="text-2xl"><AppIcon glyph={b.icon} /></span>
                          <span className="font-mono text-xs text-gray-500 text-center leading-tight truncate w-full text-center">{b.name}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <p className="font-mono text-sm text-gray-400">no badges yet</p>
                      <button onClick={() => navigate('/test')} className="font-mono text-xs text-amber-500 hover:underline">earn your first badge →</button>
                    </div>
                  )
                )}

                {contentTab === 'solutions' && (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <p className="font-mono text-2xl font-bold text-gray-800">{totalSolved}</p>
                    <p className="font-mono text-sm text-gray-400">problems solved</p>
                    <div className="flex gap-4 mt-2">
                      <span className="font-mono text-xs text-emerald-600">{easy} easy</span>
                      <span className="font-mono text-xs text-amber-500">{medium} medium</span>
                      <span className="font-mono text-xs text-red-500">{hard} hard</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
