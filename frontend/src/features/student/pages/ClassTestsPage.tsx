import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  Megaphone,
} from 'lucide-react';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { useToast } from '../../../shared/hooks/useToast';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

type Tab = 'tests' | 'materials' | 'announcements';

export const ClassTestsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { classId } = useParams<{ classId: string }>();
  const [activeTab, setActiveTab] = useState<Tab>('tests');

  const { data: classData, isLoading: classLoading } = useQuery({
    queryKey: ['student-class', classId],
    queryFn: () => api.student.getClassById(classId!),
    enabled: !!classId,
  });

  const { data: tests = [], isLoading: testsLoading } = useQuery({
    queryKey: ['student-class-tests', classId],
    queryFn: () => api.student.getClassTests(classId!),
    enabled: !!classId,
  });

  const { data: allMaterials = [], isLoading: materialsLoading } = useQuery({
    queryKey: ['student-class-materials', classId],
    queryFn: () => api.student.getClassMaterials(classId!),
    enabled: !!classId,
  });

  const materials = allMaterials.filter((m) => m.category === 'NOTE');
  const announcements = allMaterials.filter((m) => m.category === 'ANNOUNCEMENT');

  const handleStartTest = (test: typeof tests[0]) => {
    if (!test.isAvailable) {
      toast.error('This test is not available yet or has ended');
      return;
    }
    if (test.submission) {
      toast.error('You have already submitted this test');
      return;
    }
    sessionStorage.setItem('teacherTestId', test.id);
    sessionStorage.setItem('teacherTestDuration', String(test.duration));
    sessionStorage.setItem('teacherClassId', classId!);
    sessionStorage.setItem('testType', 'teacher');
    navigate('/test/instructions');
  };

  const handleDownload = (fileUrl: string, fileName?: string | null) => {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (fileName) a.download = fileName;
    a.click();
  };

  const isLoading = classLoading || testsLoading;
  const className = classData?.name || 'Class';

  const tabs: { key: Tab; label: string; count: number; Icon: typeof ClipboardList }[] = [
    { key: 'tests', label: 'Tests', count: tests.length, Icon: ClipboardList },
    { key: 'materials', label: 'Materials', count: materials.length, Icon: BookOpen },
    { key: 'announcements', label: 'Announcements', count: announcements.length, Icon: Megaphone },
  ];

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-5">
        <div className="h-10 w-64 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-5 sm:px-6">
      {/* Header */}
      <button
        type="button"
        onClick={() => navigate('/my-classes')}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Back to My Classes
      </button>

      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-8 shadow-sm"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-amber-800">Classroom Workspace</p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">{className}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {classData?.subject ? `${classData.subject} · ` : ''}Assigned tests, study notes, and teacher announcements.
        </p>

        {/* Pill Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map(({ key, label, count, Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'border border-slate-200 bg-white/90 text-slate-700 hover:border-indigo-300 hover:text-slate-900'
                }`}
              >
                <Icon size={15} className={active ? 'text-amber-300' : 'text-slate-500'} />
                <span>{label}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </motion.header>

      {/* TESTS TAB */}
      {activeTab === 'tests' && (
        <>
          {tests.length === 0 ? (
            <Card className="border border-slate-200/90 bg-[#FFFDF9] text-center py-12">
              <ClipboardList size={32} className="mx-auto mb-3 text-slate-400" />
              <h2 className="text-lg font-bold text-slate-900 mb-1">No Tests Assigned Yet</h2>
              <p className="text-sm text-slate-600">Your teacher hasn’t assigned any tests to this class yet.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {tests.map((test, index) => (
                <motion.div
                  key={test.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.06 }}
                >
                  <Card className={`border border-slate-200/90 bg-[#FFFDF9] !p-5 flex h-full flex-col justify-between ${!test.isAvailable && !test.submission ? 'opacity-70' : 'hover:shadow-md'}`}>
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="min-w-0 flex-1">
                          <h2 className="text-lg font-bold text-slate-900 truncate">{test.title}</h2>
                          <p className="text-sm text-slate-600">{test.subject || 'General Aptitude'}</p>
                        </div>
                        <div className="shrink-0">
                          {test.submission ? (
                            <Badge variant="success">Submitted</Badge>
                          ) : test.isScheduled ? (
                            <Badge variant={test.isAvailable ? 'success' : 'warning'}>
                              {test.isAvailable ? 'Available' : 'Scheduled'}
                            </Badge>
                          ) : (
                            <Badge variant="primary">Open</Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 mb-4 text-xs">
                        <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2.5 text-center">
                          <p className="font-bold text-slate-900 text-sm inline-flex items-center gap-1"><Clock3 size={13} /> {test.duration}m</p>
                          <p className="text-slate-500 mt-0.5">Duration</p>
                        </div>
                        <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2.5 text-center">
                          <p className="font-bold text-slate-900 text-sm">{test.questionsCount}</p>
                          <p className="text-slate-500 mt-0.5">Questions</p>
                        </div>
                        <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2.5 text-center">
                          <p className="font-bold text-slate-900 text-sm">{test.totalMarks}</p>
                          <p className="text-slate-500 mt-0.5">Marks</p>
                        </div>
                      </div>

                      {test.isScheduled && test.startDate && test.endDate && (
                        <div className="mb-4 rounded-xl border border-indigo-200/70 bg-indigo-50/60 px-3 py-2 text-xs text-slate-700 flex items-center gap-2">
                          <Calendar size={14} className="shrink-0 text-indigo-700" />
                          <span>{new Date(test.startDate).toLocaleString()} — {new Date(test.endDate).toLocaleString()}</span>
                        </div>
                      )}

                      {test.submission && (
                        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-center justify-between">
                          <div>
                            <p className="text-xs font-medium text-emerald-800">Your Score</p>
                            <p className="text-lg font-bold text-emerald-900">{test.submission.score} / {test.totalMarks}</p>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                            <CheckCircle2 size={14} /> {new Date(test.submission.submittedAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <Button
                      variant={test.submission ? 'outline' : test.isAvailable ? 'primary' : 'outline'}
                      className="w-full text-sm"
                      onClick={() => (test.submission ? navigate(`/student/tests/${test.id}/result`) : handleStartTest(test))}
                      disabled={!test.isAvailable && !test.submission}
                    >
                      {test.submission ? 'View Result' : test.isAvailable ? 'Start Test →' : 'Not Available Yet'}
                    </Button>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {/* MATERIALS TAB */}
      {activeTab === 'materials' && (
        <>
          {materialsLoading ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
          ) : materials.length === 0 ? (
            <Card className="border border-slate-200/90 bg-[#FFFDF9] text-center py-12">
              <BookOpen size={32} className="mx-auto mb-3 text-slate-400" />
              <h2 className="text-lg font-bold text-slate-900 mb-1">No Materials Yet</h2>
              <p className="text-sm text-slate-600">Your teacher hasn’t shared any study materials yet.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {materials.map((material, index) => (
                <motion.div
                  key={material.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5 hover:shadow-sm">
                    <div className="flex items-start gap-3.5">
                      <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-700 shrink-0">
                        <FileText size={20} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h2 className="font-bold text-slate-900">{material.title}</h2>
                          <Badge variant="primary" size="sm">{material.type}</Badge>
                        </div>
                        {material.description && <p className="text-sm text-slate-600 mb-2">{material.description}</p>}
                        {material.content && <p className="text-sm text-slate-700 mb-3 whitespace-pre-wrap">{material.content}</p>}
                        {material.fileUrl && (
                          <div className="flex flex-wrap items-center gap-3 mt-2">
                            <button
                              type="button"
                              onClick={() => handleDownload(material.fileUrl!, material.fileName)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-100"
                            >
                              <Download size={14} /> {material.fileName ? `Download ${material.fileName}` : 'Download File'}
                            </button>
                            <a
                              href={material.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-700 hover:underline"
                            >
                              Open in browser <ExternalLink size={12} />
                            </a>
                          </div>
                        )}
                        <p className="text-xs text-slate-400 mt-3">
                          By {material.teacherName} · {new Date(material.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ANNOUNCEMENTS TAB */}
      {activeTab === 'announcements' && (
        <>
          {materialsLoading ? (
            <div className="space-y-3">{[0, 1].map((i) => <SkeletonCard key={i} />)}</div>
          ) : announcements.length === 0 ? (
            <Card className="border border-slate-200/90 bg-[#FFFDF9] text-center py-12">
              <Megaphone size={32} className="mx-auto mb-3 text-slate-400" />
              <h2 className="text-lg font-bold text-slate-900 mb-1">No Announcements</h2>
              <p className="text-sm text-slate-600">Your teacher hasn’t posted any announcements yet.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann, index) => (
                <motion.div
                  key={ann.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="border border-amber-200/80 bg-gradient-to-r from-amber-50/80 to-[#FFFDF9] border-l-4 border-l-amber-500">
                    <div className="flex items-start gap-3">
                      <span className="rounded-xl bg-amber-100 p-2 text-amber-800 shrink-0">
                        <Megaphone size={18} />
                      </span>
                      <div className="flex-1">
                        <h2 className="font-bold text-slate-900 mb-1">{ann.title}</h2>
                        <p className="text-sm text-slate-800">{ann.content}</p>
                        <p className="text-xs text-slate-500 mt-2">
                          By {ann.teacherName} · {new Date(ann.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ClassTestsPage;
