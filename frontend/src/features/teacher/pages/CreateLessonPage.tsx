import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { useToast } from '../../../shared/hooks/useToast';
import { api } from '../../../services/api';
import { getErrorMessage } from '../../../shared/utils/errors';

export const CreateLessonPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedChapterId, setSelectedChapterId] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    content: '',
  });

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.subjects.getAll() as Promise<Array<{ id: string; name: string; icon?: string }>>,
  });

  const { data: chapters = [] } = useQuery({
    queryKey: ['chapters', selectedSubjectId],
    queryFn: () => api.chapters.getBySubject(selectedSubjectId) as Promise<Array<{ id: string; name: string }>>,
    enabled: !!selectedSubjectId,
  });

  const createMutation = useMutation({
    mutationFn: () => api.lessons.createLesson(selectedChapterId, {
      name: formData.name,
      content: formData.content,
    }),
    onSuccess: () => {
      toast.success('Lesson created successfully!');
      setTimeout(() => navigate('/teacher/dashboard'), 1500);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, 'Failed to create lesson'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChapterId) {
      toast.error('Please select a chapter');
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-3 sm:px-4 lg:px-0">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-2">{<AppIcon glyph="📝" />} Create New Lesson</h1>
        <p className="text-sm text-gray-600">Add a lesson to an existing chapter</p>
      </motion.div>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Subject + Chapter */}
          <div>
            <h2 className="text-lg font-bold text-primary mb-4">Select Location</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Subject *</label>
                <select
                  required
                  value={selectedSubjectId}
                  onChange={e => { setSelectedSubjectId(e.target.value); setSelectedChapterId(''); }}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a subject</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Chapter *</label>
                <select
                  required
                  value={selectedChapterId}
                  onChange={e => setSelectedChapterId(e.target.value)}
                  disabled={!selectedSubjectId}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                >
                  <option value="">Select a chapter</option>
                  {chapters.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Lesson Info */}
          <div>
            <h2 className="text-lg font-bold text-primary mb-4">Lesson Details</h2>
            <Input
              label="Lesson Title *"
              placeholder="e.g., Introduction to Algebra"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lesson Content * <span className="text-gray-400 font-normal">(Markdown supported)</span>
            </label>
            <textarea
              placeholder={`# Lesson Title\n\nWrite your lesson content here...\n\n## Key Concepts\n- Point 1\n- Point 2`}
              value={formData.content}
              onChange={e => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm resize-none"
              rows={14}
              required
            />
            <p className="text-xs text-gray-500 mt-1">Use markdown: # Heading, **bold**, - bullet points</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => navigate('/teacher/dashboard')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={createMutation.isPending}>
              Create Lesson
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default CreateLessonPage;
