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
import { api } from '../../../services/api';
import { SkeletonCard } from '../../../shared/ui/Skeleton';

export const MyClassesPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [classCode, setClassCode] = useState('');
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

  const handleJoinClass = () => {
    if (!classCode.trim()) {
      toast.error('Please enter a class code');
      return;
    }
    joinMutation.mutate(classCode.trim());
  };

  const handleLeaveClass = (id: string, name: string) => {
    setClassToLeave({ id, name });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-primary mb-2">{<AppIcon glyph="📚" />} My Classes</h1>
            <p className="text-gray-600">Classes you've joined and their tests</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => navigate('/dashboard')}>← Back</Button>
            <Button variant="primary" onClick={() => setShowJoinModal(true)}>+ Join Class</Button>
          </div>
        </div>
      </motion.div>

      {/* Info Card */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
        <div className="flex items-start gap-4">
          <span className="text-4xl">{<AppIcon glyph="💡" />}</span>
          <div>
            <h3 className="font-bold text-primary mb-2">About Classes</h3>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Get the class code from your teacher/professor</li>
              <li>• Join a class to access tests assigned by your teacher</li>
              <li>• You can only take tests through classes you've joined</li>
              <li>• Practice tests are still available without joining a class</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Classes Grid */}
      {classes.length === 0 ? (
        <Card className="text-center py-12">
          <div className="text-6xl mb-4">{<AppIcon glyph="🎓" />}</div>
          <h3 className="text-xl font-bold text-primary mb-2">No Classes Yet</h3>
          <p className="text-gray-600 mb-6">Join your first class using the code from your teacher</p>
          <Button variant="primary" onClick={() => setShowJoinModal(true)}>+ Join a Class</Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((classItem, index) => (
            <motion.div
              key={classItem.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="hover:shadow-lg transition-all">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-primary mb-1">{classItem.name}</h3>
                    <p className="text-sm text-gray-600">{classItem.subject || 'General'}</p>
                    <p className="text-xs text-gray-500 mt-1">{<AppIcon glyph="👨‍🏫" />} {classItem.teacherName}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Badge variant="success">{classItem.testsAvailable} tests</Badge>
                    {classItem.notesCount > 0 && (
                      <Badge variant="primary">{classItem.notesCount} notes</Badge>
                    )}
                  </div>
                </div>

                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Class Code:</p>
                  <p className="font-mono font-bold text-primary">{classItem.code}</p>
                </div>

                <div className="text-xs text-gray-500 mb-4">
                  Joined {new Date(classItem.joinedAt).toLocaleDateString()}
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/classes/${classItem.id}/tests`)}
                  >
                    Open Class
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleLeaveClass(classItem.id, classItem.name)}
                    className="text-red-600 hover:bg-red-50"
                    isLoading={leaveMutation.isPending}
                  >
                    Leave
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Join Class Modal */}
      <Modal isOpen={showJoinModal} onClose={() => setShowJoinModal(false)} title="Join a Class">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Enter the class code provided by your teacher to join their class and access assigned tests.
          </p>
          <Input
            label="Class Code"
            placeholder="e.g., CLS-AB123"
            value={classCode}
            onChange={(e) => setClassCode(e.target.value.toUpperCase())}
          />
          <p className="text-xs text-gray-500">{<AppIcon glyph="💡" />} Class codes are provided by your teacher/professor</p>
          <div className="flex gap-3 justify-end pt-4">
            <Button variant="outline" onClick={() => setShowJoinModal(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={handleJoinClass}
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
