import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { useToast } from '../../../shared/hooks/useToast';
import { Modal } from '../../../shared/ui/Modal';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { TeacherNav } from '../components/TeacherNav';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { FileDropZone } from '../../../shared/ui/FileDropZone';
import { api } from '../../../services/api';
import { API_BASE_URL } from '../../../shared/constants';

// Derive the backend origin from the API base URL (strip /api suffix)
const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

interface BackendClass {
  id: string; name: string; subject: string; code: string; description?: string;
  _count?: { students: number };
}

interface BackendMaterial {
  id: string; title: string; content?: string; description?: string;
  fileUrl?: string; fileName?: string; type: string;
  category: 'NOTE' | 'ANNOUNCEMENT'; createdAt: string; teacherName?: string;
}

type Tab = 'notes' | 'announcements' | 'tests';

const TYPE_ICONS: Record<string, string> = { NOTE: '📝', DOCUMENT: '📄', LINK: '🔗', VIDEO: '🎥' };
const TYPE_COLORS: Record<string, string> = {
  NOTE: 'bg-blue-100 text-blue-700',
  DOCUMENT: 'bg-green-100 text-green-700',
  LINK: 'bg-purple-100 text-purple-700',
  VIDEO: 'bg-red-100 text-red-700',
};

export const ClassDetailPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { classId } = useParams<{ classId: string }>();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<Tab>('notes');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<{ id: string; type: 'note' | 'announcement' } | null>(null);
  const [noteForm, setNoteForm] = useState({
    title: '', content: '', fileUrl: '', fileName: '',
    type: 'NOTE' as 'NOTE' | 'DOCUMENT' | 'LINK' | 'VIDEO',
  });
  const [annTitle, setAnnTitle] = useState('');
  const [annText, setAnnText] = useState('');

  const { data: classData, isLoading: classLoading } = useQuery({
    queryKey: ['teacher-class', classId],
    queryFn: () => api.teacher.getClassById(classId!) as Promise<BackendClass>,
    enabled: !!classId,
  });

  const { data: materials = [], isLoading: materialsLoading } = useQuery({
    queryKey: ['teacher-materials', classId],
    queryFn: () => api.teacher.getMaterials(classId!) as Promise<BackendMaterial[]>,
    enabled: !!classId,
  });

  const notes = materials.filter(m => m.category === 'NOTE');
  const announcements = materials.filter(m => m.category === 'ANNOUNCEMENT');

  const addNoteMutation = useMutation({
    mutationFn: () => api.teacher.createMaterial({
      title: noteForm.title,
      content: noteForm.content || undefined,
      fileUrl: noteForm.fileUrl || undefined,
      fileName: noteForm.fileName || undefined,
      type: noteForm.type,
      category: 'NOTE',
      classId: classId!,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-materials', classId] });
      setShowNoteModal(false);
      setNoteForm({ title: '', content: '', fileUrl: '', fileName: '', type: 'NOTE' });
      toast.success('Note added!');
    },
    onError: () => toast.error('Failed to add note'),
  });

  const addAnnouncementMutation = useMutation({
    mutationFn: () => api.teacher.createMaterial({
      title: annTitle, content: annText,
      type: 'NOTE', category: 'ANNOUNCEMENT', classId: classId!,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-materials', classId] });
      setShowAnnouncementModal(false);
      setAnnTitle(''); setAnnText('');
      toast.success('Announcement posted!');
    },
    onError: () => toast.error('Failed to post announcement'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.teacher.deleteMaterial(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-materials', classId] });
      setMaterialToDelete(null);
      toast.success('Deleted');
    },
    onError: () => toast.error('Failed to delete'),
  });

  const copyCode = () => {
    if (classData) { navigator.clipboard.writeText(classData.code); toast.success('Code copied!'); }
  };

  const resetNoteModal = () => {
    setShowNoteModal(false);
    setNoteForm({ title: '', content: '', fileUrl: '', fileName: '', type: 'NOTE' });
  };

  if (classLoading) return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
        <div className="h-10 w-64 bg-gray-200 rounded animate-pulse" />
        <SkeletonCard /><SkeletonCard />
      </div>
    </div>
  );

  if (!classData) return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 text-center py-12">
        <p className="text-gray-600">Class not found.</p>
        <Button variant="outline" onClick={() => navigate('/teacher/classes')} className="mt-4">← Back</Button>
      </div>
    </div>
  );

  const tabs: { key: Tab; label: string }[] = [
    { key: 'notes', label: `Notes (${notes.length})` },
    { key: 'announcements', label: `Announcements (${announcements.length})` },
    { key: 'tests', label: 'Tests' },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary">{classData.name}</h1>
              <p className="text-sm text-gray-500">{classData.subject}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/teacher/classes')}>← Back</Button>
          </div>
        </motion.div>

        {/* Class info banner */}
        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs text-gray-500 mb-1">Class Code</p>
              <div className="flex items-center gap-2">
                <p className="text-xl font-mono font-bold text-primary">{classData.code}</p>
                <button onClick={copyCode} className="text-secondary hover:text-primary text-lg">{<AppIcon glyph="📋" />}</button>
              </div>
            </div>
            <div className="h-10 w-px bg-gray-300 hidden sm:block" />
            <div><p className="text-xs text-gray-500 mb-1">Students</p><p className="text-xl font-bold text-primary">{classData._count?.students || 0}</p></div>
            <div className="h-10 w-px bg-gray-300 hidden sm:block" />
            <div><p className="text-xs text-gray-500 mb-1">Notes</p><p className="text-xl font-bold text-primary">{notes.length}</p></div>
            <div className="h-10 w-px bg-gray-300 hidden sm:block" />
            <div><p className="text-xs text-gray-500 mb-1">Announcements</p><p className="text-xl font-bold text-primary">{announcements.length}</p></div>
          </div>
        </Card>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setActiveTab(t.key)}
              className={`pb-3 px-4 text-sm font-medium whitespace-nowrap transition-all ${activeTab === t.key ? 'text-secondary border-b-2 border-secondary' : 'text-gray-600 hover:text-primary'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── NOTES TAB ── */}
        {activeTab === 'notes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-primary">Study Notes & Materials</h2>
              <Button variant="primary" size="sm" onClick={() => setShowNoteModal(true)}>+ Add Note</Button>
            </div>

            {materialsLoading ? (
              <div className="space-y-3">{[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}</div>
            ) : notes.length === 0 ? (
              <Card className="text-center py-10">
                <p className="text-4xl mb-3">{<AppIcon glyph="📚" />}</p>
                <p className="text-sm text-gray-600 mb-4">No notes yet. Share study materials with your students.</p>
                <Button variant="primary" size="sm" onClick={() => setShowNoteModal(true)}>+ Add First Note</Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {notes.map((note, i) => (
                  <motion.div key={note.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <Card>
                      <div className="flex items-start gap-3">
                        <span className="text-2xl flex-shrink-0"><AppIcon glyph={TYPE_ICONS[note.type] || '📝'} /></span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h3 className="font-bold text-primary text-sm sm:text-base">{note.title}</h3>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[note.type] || 'bg-gray-100 text-gray-600'}`}>
                                {note.type}
                              </span>
                              <button onClick={() => setMaterialToDelete({ id: note.id, type: 'note' })}
                                className="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors">
                                Delete
                              </button>
                            </div>
                          </div>
                          {note.content && <p className="text-sm text-gray-700 mb-2 whitespace-pre-wrap">{note.content}</p>}
                          {note.fileUrl && (
                            <div className="flex items-center gap-3 mt-2">
                              <a href={`${BACKEND_ORIGIN}${note.fileUrl}`} download={note.fileName}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg text-xs font-medium hover:bg-secondary/20 transition-colors">
                                {<AppIcon glyph="⬇️" />} {note.fileName || 'Download File'}
                              </a>
                              <a href={`${BACKEND_ORIGIN}${note.fileUrl}`} target="_blank" rel="noopener noreferrer"
                                className="text-xs text-gray-400 hover:text-secondary hover:underline">
                                Open {<AppIcon glyph="↗" />}
                              </a>
                            </div>
                          )}
                          <p className="text-xs text-gray-400 mt-2">{new Date(note.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ANNOUNCEMENTS TAB ── */}
        {activeTab === 'announcements' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-primary">Class Announcements</h2>
              <Button variant="primary" size="sm" onClick={() => setShowAnnouncementModal(true)}>+ Post Announcement</Button>
            </div>
            {materialsLoading ? (
              <div className="space-y-3">{[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}</div>
            ) : announcements.length === 0 ? (
              <Card className="text-center py-10">
                <p className="text-4xl mb-3">{<AppIcon glyph="📢" />}</p>
                <p className="text-sm text-gray-600 mb-4">No announcements yet.</p>
                <Button variant="primary" size="sm" onClick={() => setShowAnnouncementModal(true)}>+ Post First Announcement</Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {announcements.map((ann, i) => (
                  <motion.div key={ann.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                    <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-orange-400">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="font-bold text-primary mb-1 text-sm sm:text-base">{<AppIcon glyph="📢" />} {ann.title}</p>
                          <p className="text-sm text-gray-800">{ann.content}</p>
                          <p className="text-xs text-gray-500 mt-2">{new Date(ann.createdAt).toLocaleString()}</p>
                        </div>
                        <button onClick={() => setMaterialToDelete({ id: ann.id, type: 'announcement' })}
                          className="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors shrink-0">
                          Delete
                        </button>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TESTS TAB ── */}
        {activeTab === 'tests' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-primary">Assigned Tests</h2>
              <Button variant="primary" size="sm" onClick={() => navigate('/teacher/create-test')}>+ Create Test</Button>
            </div>
            <Card className="text-center py-10">
              <p className="text-4xl mb-3">{<AppIcon glyph="🧪" />}</p>
              <p className="text-sm text-gray-600 mb-4">Create tests and assign them to this class from the Create Test page.</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/teacher/create-test')}>Create Test</Button>
            </Card>
          </div>
        )}

        {/* ── ADD NOTE MODAL ── */}
        <Modal isOpen={showNoteModal} onClose={resetNoteModal} title="Add Study Note / Material">
          <div className="space-y-4">
            {/* Type selector */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Material Type</label>
              <div className="grid grid-cols-4 gap-2">
                {(['NOTE', 'DOCUMENT', 'LINK', 'VIDEO'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setNoteForm(f => ({ ...f, type: t }))}
                    className={`py-2 rounded-xl border-2 text-xs font-medium transition-all ${noteForm.type === t ? 'border-secondary bg-secondary/10 text-secondary' : 'border-gray-200 hover:border-gray-400 text-gray-600'}`}>
                    {TYPE_ICONS[t]} {t}
                  </button>
                ))}
              </div>
            </div>

            <Input label="Title *" placeholder="e.g., Chapter 5 — Quadratic Equations"
              value={noteForm.title} onChange={e => setNoteForm(f => ({ ...f, title: e.target.value }))} />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description / Notes</label>
              <textarea rows={3} placeholder="Key points, formulas, instructions for students..."
                value={noteForm.content} onChange={e => setNoteForm(f => ({ ...f, content: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-secondary resize-none" />
            </div>

            {/* File upload — shown for NOTE and DOCUMENT types */}
            {(noteForm.type === 'NOTE' || noteForm.type === 'DOCUMENT') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attach File <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <FileDropZone
                  onUploaded={f => setNoteForm(prev => ({ ...prev, fileUrl: f.fileUrl, fileName: f.fileName }))}
                  onClear={() => setNoteForm(prev => ({ ...prev, fileUrl: '', fileName: '' }))}
                  currentFile={noteForm.fileUrl ? { fileUrl: noteForm.fileUrl, fileName: noteForm.fileName } : null}
                  label="Drag & drop a file here, or click to browse"
                />
              </div>
            )}

            {/* URL input — shown for LINK and VIDEO types */}
            {(noteForm.type === 'LINK' || noteForm.type === 'VIDEO') && (
              <div className="space-y-3">
                <Input
                  label={noteForm.type === 'VIDEO' ? 'Video URL *' : 'Link URL *'}
                  placeholder={noteForm.type === 'VIDEO' ? 'https://youtube.com/...' : 'https://...'}
                  value={noteForm.fileUrl}
                  onChange={e => setNoteForm(f => ({ ...f, fileUrl: e.target.value }))}
                />
                <Input label="Display Name (optional)" placeholder="e.g., Chapter 5 Video Lecture"
                  value={noteForm.fileName} onChange={e => setNoteForm(f => ({ ...f, fileName: e.target.value }))} />
              </div>
            )}

            <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
              <Button variant="outline" onClick={resetNoteModal}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (!noteForm.title.trim()) { toast.error('Title is required'); return; }
                if ((noteForm.type === 'LINK' || noteForm.type === 'VIDEO') && !noteForm.fileUrl.trim()) {
                  toast.error('URL is required for this type'); return;
                }
                addNoteMutation.mutate();
              }} isLoading={addNoteMutation.isPending}>
                Add Note
              </Button>
            </div>
          </div>
        </Modal>

        {/* ── ANNOUNCEMENT MODAL ── */}
        <Modal isOpen={showAnnouncementModal} onClose={() => { setShowAnnouncementModal(false); setAnnTitle(''); setAnnText(''); }} title="Post Announcement">
          <div className="space-y-4">
            <Input label="Title *" placeholder="e.g., Test scheduled for Monday"
              value={annTitle} onChange={e => setAnnTitle(e.target.value)} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
              <textarea rows={4} placeholder="e.g., Please prepare chapters 1-5. Test will cover all topics discussed in class."
                value={annText} onChange={e => setAnnText(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-secondary resize-none" />
            </div>
            <div className="flex gap-3 justify-end pt-2 border-t border-gray-100">
              <Button variant="outline" onClick={() => { setShowAnnouncementModal(false); setAnnTitle(''); setAnnText(''); }}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (!annTitle.trim() || !annText.trim()) { toast.error('Title and message are required'); return; }
                addAnnouncementMutation.mutate();
              }} isLoading={addAnnouncementMutation.isPending}>Post Announcement</Button>
            </div>
          </div>
        </Modal>

        <ConfirmDialog
          isOpen={!!materialToDelete}
          title={`Delete this ${materialToDelete?.type ?? 'item'}?`}
          description={`This ${materialToDelete?.type ?? 'item'} will be removed for everyone in this class. This action cannot be undone.`}
          confirmLabel={`Delete ${materialToDelete?.type ?? 'item'}`}
          isLoading={deleteMutation.isPending}
          onCancel={() => setMaterialToDelete(null)}
          onConfirm={() => materialToDelete && deleteMutation.mutate(materialToDelete.id)}
        />

      </div>
    </div>
  );
};

export default ClassDetailPage;
