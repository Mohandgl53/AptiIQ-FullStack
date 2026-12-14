import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { Badge } from '../../../shared/ui/Badge';
import { useToast } from '../../../shared/hooks/useToast';
import { Modal } from '../../../shared/ui/Modal';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

interface BackendClass {
  id: string;
  name: string;
  subject: string;
  code: string;
  description?: string;
  createdAt: string;
  _count?: { students: number };
}

export const ClassesPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [classToDelete, setClassToDelete] = useState<BackendClass | null>(null);
  const [newClass, setNewClass] = useState({ name: '', subject: '' });

  const { data: classes = [], isLoading } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<BackendClass[]>,
  });

  const createMutation = useMutation({
    mutationFn: ({ name, subject }: { name: string; subject: string }) =>
      api.teacher.createClass(name, subject),
    onSuccess: (data: unknown) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      setShowCreateModal(false);
      setNewClass({ name: '', subject: '' });
      const code = (data as { code?: string })?.code || '';
      toast.success(
        code
          ? `Class created successfully. Share code ${code} with your students.`
          : 'Class created successfully.'
      );
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to create class');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (classId: string) => api.teacher.deleteClass(classId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-classes'] });
      setClassToDelete(null);
      toast.success('Class deleted successfully');
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(message || 'Failed to delete class');
    },
  });

  const handleCreateClass = () => {
    if (!newClass.name.trim() || !newClass.subject.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    createMutation.mutate({ name: newClass.name, subject: newClass.subject });
  };

  const copyClassCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Class code copied to clipboard!');
  };

  const deleteClass = (id: string) => {
    setClassToDelete(classes.find((item) => item.id === id) ?? null);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        </div>
    );
  }

  return (
    <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Classrooms</p>
              <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="👥" /> My Classes</h1>
              <p className="text-sm text-slate-600 mt-0.5">Manage your classes, join codes, and enrolled students</p>
            </div>
            <div className="flex gap-3">
              <Button variant="primary" onClick={() => setShowCreateModal(true)}>+ Create Class</Button>
            </div>
          </div>
        </motion.div>

        <div className="rounded-2xl border border-[#E5DDD0] bg-amber-50/50 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <AppIcon glyph="💡" size={18} />
            <span>How Classes Work</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E5DDD0]/80 bg-[#FFFDF9] p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-900">1</span>
              <p className="text-sm leading-relaxed text-slate-700">Create a class for each subject or batch.</p>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E5DDD0]/80 bg-[#FFFDF9] p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-900">2</span>
              <p className="text-sm leading-relaxed text-slate-700">Share the join code so students can enroll.</p>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E5DDD0]/80 bg-[#FFFDF9] p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-900">3</span>
              <p className="text-sm leading-relaxed text-slate-700">Assign tests and share notes directly to the class.</p>
            </div>
          </div>
        </div>

        {classes.length === 0 ? (
          <Card className="text-center py-12 border border-[#E5DDD0] bg-[#FFFDF9]">
            <div className="text-5xl mb-3"><AppIcon glyph="📚" /></div>
            <h3 className="text-xl font-bold text-slate-900 mb-1">No Classes Yet</h3>
            <p className="text-sm text-slate-600 mb-5">Create your first class to share join codes and assign tests.</p>
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>+ Create First Class</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {classes.map((classItem, index) => (
              <motion.div key={classItem.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                <Card className="border border-[#E5DDD0] bg-[#FFFDF9] hover:border-amber-300 hover:shadow-md transition-all">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-slate-900 truncate">{classItem.name}</h3>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">{classItem.subject}</p>
                    </div>
                    <Badge variant="primary">{classItem._count?.students || 0} students</Badge>
                  </div>
                  <div className="mb-3 p-3 bg-white rounded-xl border border-dashed border-[#D8CEBE]">
                    <p className="text-[11px] text-slate-500 mb-0.5">Class Join Code</p>
                    <div className="flex items-center justify-between">
                      <p className="font-mono text-sm font-bold text-slate-900">{classItem.code}</p>
                      <button type="button" onClick={() => copyClassCode(classItem.code)} className="rounded-md p-1 text-slate-600 hover:bg-amber-50 hover:text-slate-900 transition-colors" aria-label="Copy class code"><AppIcon glyph="📋" /></button>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 mb-4">Created {new Date(classItem.createdAt).toLocaleDateString()}</div>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" className="flex-1" onClick={() => navigate(`/teacher/classes/${classItem.id}`)}>Manage</Button>
                    <Button variant="outline" size="sm" onClick={() => deleteClass(classItem.id)} className="text-rose-700 hover:bg-rose-50 border-rose-200" disabled={deleteMutation.isPending}>Delete</Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create New Class">
          <div className="space-y-4">
            <Input label="Class Name" placeholder="e.g., Mathematics - Batch A" value={newClass.name} onChange={(e) => setNewClass({ ...newClass, name: e.target.value })} />
            <Input label="Subject" placeholder="e.g., Mathematics" value={newClass.subject} onChange={(e) => setNewClass({ ...newClass, subject: e.target.value })} />
            <div className="flex gap-3 justify-end pt-4">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleCreateClass} disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Class'}
              </Button>
            </div>
          </div>
        </Modal>
        <ConfirmDialog
          isOpen={!!classToDelete}
          title="Delete this classroom?"
          description={classToDelete ? `Students in “${classToDelete.name}” will lose access to its assigned tests. This action cannot be undone.` : ''}
          confirmLabel="Delete classroom"
          isLoading={deleteMutation.isPending}
          onCancel={() => setClassToDelete(null)}
          onConfirm={() => classToDelete && deleteMutation.mutate(classToDelete.id)}
        />
      </div>
  );
};

export default ClassesPage;
