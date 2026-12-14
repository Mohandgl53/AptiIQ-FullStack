import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { Input } from '../../../shared/ui/Input';
import { Modal } from '../../../shared/ui/Modal';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { useToast } from '../../../shared/hooks/useToast';
import { TeacherNav } from '../components/TeacherNav';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { FileDropZone } from '../../../shared/ui/FileDropZone';
import { api } from '../../../services/api';

interface BackendClass { id: string; name: string; subject: string; code: string; }
interface BackendMaterial {
  id: string; title: string; content?: string; description?: string;
  fileUrl?: string; fileName?: string; type: string;
  category: 'NOTE' | 'ANNOUNCEMENT'; classId?: string; createdAt: string; teacherName?: string;
}

const TYPE_ICONS: Record<string, string> = { NOTE: '📝', DOCUMENT: '📄', LINK: '🔗', VIDEO: '🎥' };
type ActiveTab = 'notes' | 'announcements';

export const NotesPage = () => {
  const toast = useToast();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'NOTE' | 'DOCUMENT' | 'LINK' | 'VIDEO'>('all');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [materialToDelete, setMaterialToDelete] = useState<{ id: string; title: string; type: 'note' | 'announcement' } | null>(null);
  const [noteForm, setNoteForm] = useState({
    title: '', content: '', fileUrl: '', fileName: '',
    classId: '', type: 'NOTE' as 'NOTE' | 'DOCUMENT' | 'LINK' | 'VIDEO',
  });
  const [annForm, setAnnForm] = useState({ title: '', content: '', classId: '' });

  const { data: classes = [] } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<BackendClass[]>,
  });

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ['teacher-materials'],
    queryFn: () => api.teacher.getMaterials() as Promise<BackendMaterial[]>,
  });

  const notes = materials.filter(m => m.category === 'NOTE');
  const announcements = materials.filter(m => m.category === 'ANNOUNCEMENT');

  const createNoteMutation = useMutation({
    mutationFn: () => api.teacher.createMaterial({
      title: noteForm.title, content: noteForm.content || undefined,
      fileUrl: noteForm.fileUrl || undefined, fileName: noteForm.fileName || undefined,
      type: noteForm.type, category: 'NOTE',
      classId: noteForm.classId || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-materials'] });
      setShowNoteModal(false);
      setNoteForm({ title: '', content: '', fileUrl: '', fileName: '', classId: '', type: 'NOTE' });
      toast.success('Note created!');
    },
    onError: () => toast.error('Failed to create note'),
  });

  const createAnnouncementMutation = useMutation({
    mutationFn: () => api.teacher.createMaterial({
      title: annForm.title, content: annForm.content,
      type: 'NOTE', category: 'ANNOUNCEMENT',
      classId: annForm.classId || undefined,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['teacher-materials'] });
      setShowAnnouncementModal(false);
      setAnnForm({ title: '', content: '', classId: '' });
      toast.success('Announcement posted!');
    },
    onError: () => toast.error('Failed to post announcement'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.teacher.deleteMaterial(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['teacher-materials'] }); setMaterialToDelete(null); toast.success('Deleted'); },
    onError: () => toast.error('Failed to delete'),
  });

  const filteredNotes = notes.filter(m => {
    const matchSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.content || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchType = filterType === 'all' || m.type === filterType;
    return matchSearch && matchType;
  });

  const filteredAnnouncements = announcements.filter(m =>
    m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.content || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
        <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
        {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
      <TeacherNav />
      <div className="flex-1 min-w-0 space-y-5 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Teaching Tools</p>
              <h1 className="mt-0.5 text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="📝" /> Notes & Announcements</h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">Share study materials and post class announcements</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAnnouncementModal(true)}><AppIcon glyph="📢" /> Announce</Button>
              <Button variant="primary" size="sm" onClick={() => setShowNoteModal(true)}>+ Add Note</Button>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[#E5DDD0] pb-2">
          <button onClick={() => setActiveTab('notes')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-1.5 ${activeTab === 'notes' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'}`}>
            <AppIcon glyph="📚" /> Notes ({notes.length})
          </button>
          <button onClick={() => setActiveTab('announcements')}
            className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-1.5 ${activeTab === 'announcements' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'}`}>
            <AppIcon glyph="📢" /> Announcements ({announcements.length})
          </button>
        </div>

        {/* Search + filter */}
        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <Input placeholder={`Search ${activeTab}...`} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
            </div>
            {activeTab === 'notes' && (
              <div className="flex gap-2 overflow-x-auto">
                {(['all', 'NOTE', 'DOCUMENT', 'LINK', 'VIDEO'] as const).map(t => (
                  <Button key={t} variant={filterType === t ? 'primary' : 'outline'} size="sm"
                    onClick={() => setFilterType(t)}>
                    {t === 'all' ? 'All' : `${TYPE_ICONS[t]} ${t}`}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* NOTES LIST */}
        {activeTab === 'notes' && (
          <div className="space-y-3">
            {filteredNotes.length === 0 ? (
              <Card className="text-center py-10">
                <p className="text-4xl mb-3">{<AppIcon glyph="📚" />}</p>
                <p className="text-gray-600 mb-4">{searchQuery || filterType !== 'all' ? 'No notes match your filters' : 'No notes yet'}</p>
                {!searchQuery && filterType === 'all' && (
                  <Button variant="primary" size="sm" onClick={() => setShowNoteModal(true)}>+ Add First Note</Button>
                )}
              </Card>
            ) : filteredNotes.map((note, i) => (
              <motion.div key={note.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card hover>
                  <div className="flex items-start gap-3">
                    <span className="text-2xl flex-shrink-0"><AppIcon glyph={TYPE_ICONS[note.type] || '📝'} /></span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-bold text-primary">{note.title}</h3>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="primary" size="sm">{note.type}</Badge>
                          {note.classId && (
                            <Badge variant="secondary" size="sm">
                              {classes.find(c => c.id === note.classId)?.name || 'Class'}
                            </Badge>
                          )}
                          <Button variant="outline" size="sm" onClick={() => setMaterialToDelete({ id: note.id, title: note.title, type: 'note' })}
                            className="text-red-600 hover:bg-red-50 text-xs px-2 py-1">Delete</Button>
                        </div>
                      </div>
                      {note.content && <p className="text-sm text-gray-700 mb-2 line-clamp-3">{note.content}</p>}
                      {note.fileUrl && (
                        <a href={note.fileUrl} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-secondary hover:underline">
                          {<AppIcon glyph="📎" />} {note.fileName || 'Download File'}
                        </a>
                      )}
                      <p className="text-xs text-gray-400 mt-2">{new Date(note.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* ANNOUNCEMENTS LIST */}
        {activeTab === 'announcements' && (
          <div className="space-y-3">
            {filteredAnnouncements.length === 0 ? (
              <Card className="text-center py-10">
                <p className="text-4xl mb-3">{<AppIcon glyph="📢" />}</p>
                <p className="text-gray-600 mb-4">{searchQuery ? 'No announcements match your search' : 'No announcements yet'}</p>
                {!searchQuery && (
                  <Button variant="primary" size="sm" onClick={() => setShowAnnouncementModal(true)}>+ Post First Announcement</Button>
                )}
              </Card>
            ) : filteredAnnouncements.map((ann, i) => (
              <motion.div key={ann.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-orange-400">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-primary">{<AppIcon glyph="📢" />} {ann.title}</p>
                        {ann.classId && (
                          <Badge variant="warning" size="sm">
                            {classes.find(c => c.id === ann.classId)?.name || 'Class'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-800">{ann.content}</p>
                      <p className="text-xs text-gray-500 mt-2">{new Date(ann.createdAt).toLocaleString()}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setMaterialToDelete({ id: ann.id, title: ann.title, type: 'announcement' })}
                      className="text-red-600 hover:bg-red-50 text-xs px-2 py-1 shrink-0">Delete</Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* ADD NOTE MODAL */}
        <Modal isOpen={showNoteModal} onClose={() => { setShowNoteModal(false); setNoteForm({ title: '', content: '', fileUrl: '', fileName: '', classId: '', type: 'NOTE' }); }} title="Add Note / Material">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
              <div className="grid grid-cols-4 gap-2">
                {(['NOTE', 'DOCUMENT', 'LINK', 'VIDEO'] as const).map(t => (
                  <button key={t} type="button" onClick={() => setNoteForm(f => ({ ...f, type: t }))}
                    className={`py-2 rounded-xl border-2 text-xs font-medium transition-all ${noteForm.type === t ? 'border-secondary bg-secondary/10 text-secondary' : 'border-gray-200 hover:border-gray-400 text-gray-600'}`}>
                    {TYPE_ICONS[t]} {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class (optional)</label>
              <select value={noteForm.classId} onChange={e => setNoteForm(f => ({ ...f, classId: e.target.value }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary">
                <option value="">All classes</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Input label="Title *" placeholder="e.g., Chapter 5 Notes" value={noteForm.title}
              onChange={e => setNoteForm(f => ({ ...f, title: e.target.value }))} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description / Notes</label>
              <textarea rows={3} placeholder="Key points, formulas, explanations..."
                value={noteForm.content} onChange={e => setNoteForm(f => ({ ...f, content: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-secondary resize-none" />
            </div>

            {/* Drag-and-drop upload for NOTE and DOCUMENT */}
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

            {/* URL input for LINK and VIDEO */}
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
              <Button variant="outline" onClick={() => { setShowNoteModal(false); setNoteForm({ title: '', content: '', fileUrl: '', fileName: '', classId: '', type: 'NOTE' }); }}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (!noteForm.title.trim()) { toast.error('Title is required'); return; }
                if ((noteForm.type === 'LINK' || noteForm.type === 'VIDEO') && !noteForm.fileUrl.trim()) {
                  toast.error('URL is required for this type'); return;
                }
                createNoteMutation.mutate();
              }} isLoading={createNoteMutation.isPending}>Create Note</Button>
            </div>
          </div>
        </Modal>

        {/* ANNOUNCEMENT MODAL */}
        <Modal isOpen={showAnnouncementModal} onClose={() => setShowAnnouncementModal(false)} title="Post Announcement">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class (optional)</label>
              <select value={annForm.classId} onChange={e => setAnnForm(f => ({ ...f, classId: e.target.value }))}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-secondary">
                <option value="">All classes</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Input label="Title *" placeholder="e.g., Test scheduled for Monday"
              value={annForm.title} onChange={e => setAnnForm(f => ({ ...f, title: e.target.value }))} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message *</label>
              <textarea rows={4} placeholder="e.g., Please prepare chapters 1-5. Test will cover all topics."
                value={annForm.content} onChange={e => setAnnForm(f => ({ ...f, content: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-secondary resize-none" />
            </div>
            <div className="flex gap-3 justify-end pt-2 border-t">
              <Button variant="outline" onClick={() => setShowAnnouncementModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (!annForm.title.trim() || !annForm.content.trim()) { toast.error('Title and message required'); return; }
                createAnnouncementMutation.mutate();
              }} isLoading={createAnnouncementMutation.isPending}>Post Announcement</Button>
            </div>
          </div>
        </Modal>

        <ConfirmDialog
          isOpen={!!materialToDelete}
          title={`Delete this ${materialToDelete?.type ?? 'item'}?`}
          description={materialToDelete ? `“${materialToDelete.title}” will be removed from your teaching materials. This action cannot be undone.` : ''}
          confirmLabel={`Delete ${materialToDelete?.type ?? 'item'}`}
          isLoading={deleteMutation.isPending}
          onCancel={() => setMaterialToDelete(null)}
          onConfirm={() => materialToDelete && deleteMutation.mutate(materialToDelete.id)}
        />
      </div>
    </div>
  );
};

export default NotesPage;
