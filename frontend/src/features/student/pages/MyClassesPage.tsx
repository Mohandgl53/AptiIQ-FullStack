import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardList,
  Copy,
  FileText,
  GraduationCap,
  LogOut,
  Plus,
  UserCheck,
} from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { Badge } from '../../../shared/ui/Badge';
import { useToast } from '../../../shared/hooks/useToast';
import { Modal } from '../../../shared/ui/Modal';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

export const MyClassesPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [classCode, setClassCode] = useState('');
  const [inlineCode, setInlineCode] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [classToLeave, setClassToLeave] = useState<{ id: string; name: string } | null>(null);

  const { data: classes = [], isLoading } = useQuery({
    queryKey: ['student-classes'],
    queryFn: api.student.getMyClasses,
  });

  const joinMutation = useMutation({
    mutationFn: (code: string) => api.student.joinClassByCode(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-classes'] });
      setShowJoinModal(false);
      setClassCode('');
      setInlineCode('');
      toast.success('Successfully joined class!');
    },
    onError: (error: unknown) => {
      const message = (error as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(message || 'Failed to join class. Check the code and try again.');
    },
  });

  const leaveMutation = useMutation({
    mutationFn: (classId: string) => api.student.leaveClass(classId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-classes'] });
      setClassToLeave(null);
      toast.success('Left class successfully');
    },
    onError: () => {
      toast.error('Failed to leave class');
    },
  });

  const submitCode = (rawCode: string) => {
    const trimmed = rawCode.trim().toUpperCase();
    if (!trimmed) {
      toast.error('Please enter a class code');
      return;
    }
    joinMutation.mutate(trimmed);
  };

  const handleCopyCode = (e: React.MouseEvent, id: string, code: string) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(code);
    setCopiedId(id);
    toast.success('Class code copied');
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-5">
        <div className="h-10 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6">
      {/* Header + Inline Join Bar */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-8 shadow-sm"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
              <GraduationCap size={15} /> Classroom Hub
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">My Classes</h1>
            <p className="max-w-xl text-sm text-slate-600">
              Join your teacher’s class with a class code to access assigned tests, study materials, and announcements.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCode(inlineCode);
            }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl border border-indigo-200/70 bg-white/90 p-2.5 shadow-sm"
          >
            <input
              type="text"
              value={inlineCode}
              onChange={(e) => setInlineCode(e.target.value.toUpperCase())}
              placeholder="Enter code (e.g. CLS-AB123)"
              aria-label="Class code"
              className="min-h-10 rounded-xl border border-slate-200 bg-[#FFFDF9] px-3.5 py-2 text-sm font-mono font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <Button type="submit" variant="primary" size="sm" isLoading={joinMutation.isPending}>
              <Plus size={16} /> Join Class
            </Button>
          </form>
        </div>
      </motion.header>

      {/* Classes Grid */}
      {classes.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/90 bg-[#FFFDF9] p-10 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
            <GraduationCap size={28} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">No Classes Joined Yet</h2>
          <p className="mx-auto max-w-md text-sm text-slate-600 mb-6">
            Ask your teacher for a class code and enter it above, or click below to join your first class. Self-practice tests remain available anytime.
          </p>
          <Button variant="primary" onClick={() => setShowJoinModal(true)}>
            <Plus size={16} /> Join with Class Code
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((classItem, index) => (
            <motion.article
              key={classItem.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.06 }}
              onClick={() => navigate(`/classes/${classItem.id}/tests`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/classes/${classItem.id}/tests`);
                }
              }}
              className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-[#FFFDF9] p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <BookOpen size={20} />
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <Badge variant="success">{classItem.testsAvailable} tests</Badge>
                    {classItem.notesCount > 0 && (
                      <Badge variant="primary">{classItem.notesCount} notes</Badge>
                    )}
                  </div>
                </div>

                <h2 className="mt-4 text-lg font-bold text-slate-900 group-hover:text-indigo-800">
                  {classItem.name}
                </h2>
                <p className="mt-0.5 text-sm font-medium text-slate-600">{classItem.subject || 'General Aptitude'}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <UserCheck size={13} className="text-amber-700" /> {classItem.teacherName}
                </p>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Class Code</p>
                    <p className="font-mono text-sm font-bold text-slate-800">{classItem.code}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleCopyCode(e, classItem.id, classItem.code)}
                    aria-label={`Copy code ${classItem.code}`}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {copiedId === classItem.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 group-hover:text-indigo-900">
                  <ClipboardList size={15} /> Open Class <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setClassToLeave({ id: classItem.id, name: classItem.name });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut size={13} /> Leave
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Helpful Note Footer */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <FileText size={18} className="mt-0.5 shrink-0 text-indigo-700" />
          <p className="text-xs sm:text-sm text-slate-700">
            Joined classes give you access to teacher-assigned tests, downloadable notes, and announcements. Self-practice tests are always available on the Test page.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/test')} className="shrink-0">
          Go to Self-Practice
        </Button>
      </div>

      {/* Join Class Modal */}
      <Modal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} title="Join a Class">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Enter the class code provided by your teacher to join their class and access assigned tests.
          </p>
          <Input
            label="Class Code"
            placeholder="e.g., CLS-AB123"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value.toUpperCase())}
          />
          <div className="flex gap-3 justify-end pt-3">
            <Button variant="outline" onClick={() => setShowJoinModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => submitCode(classCode)}
              isLoading={joinMutation.isPending}
            >
              Join Class
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!classToLeave}
        title="Leave this class?"
        description={classToLeave ? `You’ll lose access to assigned tests and materials in “${classToLeave.name}”. You can rejoin later with the class code.` : ''}
        confirmLabel="Leave class"
        isLoading={leaveMutation.isPending}
        onCancel={() => setClassToLeave(null)}
        onConfirm={() => classToLeave && leaveMutation.mutate(classToLeave.id)}
      />
    </div>
  );
};

export default MyClassesPage;
