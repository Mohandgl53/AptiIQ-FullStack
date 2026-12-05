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
import { TeacherNav } from '../components/TeacherNav';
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
      <div className="flex gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-primary mb-2">{<AppIcon glyph="👥" />} My Classes</h1>
              <p className="text-gray-600">Manage your classes and students</p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => navigate('/teacher/dashboard')}>← Back</Button>
              <Button variant="primary" onClick={() => setShowCreateModal(true)}>+ Create Class</Button>
            </div>
          </div>
        </motion.div>

        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
          <div className="flex items-start gap-4">
            <span className="text-4xl">{<AppIcon glyph="💡" />}</span>
            <div>
              <h3 className="font-bold text-primary mb-2">How Classes Work</h3>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>• Create classes for different subjects or batches</li>
                <li>• Share the class code with your students</li>
                <li>• Students must join a class to access your tests</li>
                <li>• Assign tests to specific classes when creating them</li>
              </ul>
            </div>
          </div>
        </Card>

        {classes.length === 0 ? (
          <Card className="text-center py-12">
            <div className="text-6xl mb-4">{<AppIcon glyph="📚" />}</div>
            <h3 className="text-xl font-bold text-primary mb-2">No Classes Yet</h3>
            <p className="text-gray-600 mb-6">Create your first class to get started</p>
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>+ Create First Class</Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map((classItem, index) => (
              <motion.div key={classItem.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                <Card className={`border ${['bg-sky-50/80 border-sky-100', 'bg-emerald-50/80 border-emerald-100', 'bg-violet-50/80 border-violet-100', 'bg-amber-50/80 border-amber-100'][index % 4]} hover:shadow-lg transition-all`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-primary mb-1">{classItem.name}</h3>
                      <p className="text-sm text-gray-600">{classItem.subject}</p>
                    </div>
                    <Badge variant="primary">{classItem._count?.students || 0} students</Badge>
                  </div>
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                    <p className="text-xs text-gray-500 mb-1">Class Code:</p>
                    <div className="flex items-center justify-between">
                      <p className="font-mono font-bold text-primary">{classItem.code}</p>
                      <button onClick={() => copyClassCode(classItem.code)} className="text-secondary hover:text-primary transition-smooth">{<AppIcon glyph="📋" />}</button>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mb-4">Created {new Date(classItem.createdAt).toLocaleDateString()}</div>
                  <div className="flex gap-2">
                    <Button variant="primary" size="sm" className="flex-1" onClick={() => navigate(`/teacher/classes/${classItem.id}`)}>Manage</Button>
                    <Button variant="outline" size="sm" onClick={() => deleteClass(classItem.id)} className="text-red-600 hover:bg-red-50" disabled={deleteMutation.isPending}>Delete</Button>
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
    </div>
  );
};

export default ClassesPage;
