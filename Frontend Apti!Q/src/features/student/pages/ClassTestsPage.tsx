import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { useToast } from '../../../shared/hooks/useToast';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

type Tab = 'tests' | 'materials' | 'announcements';

const TYPE_ICONS: Record<string, string> = { NOTE: '📝', DOCUMENT: '📄', LINK: '🔗', VIDEO: '🎥' };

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

  const materials = allMaterials.filter(m => m.category === 'NOTE');
  const announcements = allMaterials.filter(m => m.category === 'ANNOUNCEMENT');

  const handleStartTest = (test: typeof tests[0]) => {
    if (!test.isAvailable) { toast.error('This test is not available yet or has ended'); return; }
    if (test.submission) { toast.error('You have already submitted this test'); return; }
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
  const className = (classData as any)?.name || 'Class';

  const tabs: { key: Tab; label: string }[] = [
    { key: 'tests', label: `Tests (${tests.length})` },
    { key: 'materials', label: `Materials (${materials.length})` },
    { key: 'announcements', label: `Announcements (${announcements.length})` },
  ];

  if (isLoading) return (
    <div className="space-y-6">
      <div className="h-10 w-64 bg-gray-200 rounded animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}</div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary">{<AppIcon glyph="📚" />} {className}</h1>
            <p className="text-sm text-gray-600">Class materials, tests, and announcements</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/my-classes')}>← Back to Classes</Button>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)}
            className={`pb-3 px-4 text-sm font-medium whitespace-nowrap transition-all ${activeTab === t.key ? 'text-secondary border-b-2 border-secondary' : 'text-gray-600 hover:text-primary'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* TESTS TAB */}
      {activeTab === 'tests' && (
        <>
          {tests.length === 0 ? (
            <Card className="text-center py-12">
              <p className="text-4xl mb-4">{<AppIcon glyph="📋" />}</p>
              <h3 className="text-lg font-bold text-primary mb-2">No Tests Yet</h3>
              <p className="text-sm text-gray-600 mb-4">Your teacher hasn't assigned any tests yet</p>
              <Button variant="outline" size="sm" onClick={() => navigate('/my-classes')}>Back to Classes</Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {tests.map((test, index) => (
                <motion.div key={test.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}>
                  <Card className={`${!test.isAvailable && !test.submission ? 'opacity-60' : 'hover:shadow-lg'} transition-all`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-base sm:text-lg font-bold text-primary mb-1">{test.title}</h3>
                        <p className="text-sm text-gray-600">{test.subject || 'General'}</p>
                      </div>
                      <div className="shrink-0">
                        {test.submission ? (
                          <Badge variant="success">{<AppIcon glyph="✅" />} Submitted</Badge>
                        ) : test.isScheduled ? (
                          <Badge variant={test.isAvailable ? 'success' : 'warning'}>
                            {test.isAvailable ? 'Available' : 'Scheduled'}
                          </Badge>
                        ) : (
                          <Badge variant="primary">Open</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mb-3 text-xs text-gray-600">
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <p className="font-bold text-primary text-sm">{test.duration}m</p>
                        <p>Duration</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <p className="font-bold text-primary text-sm">{test.questionsCount}</p>
                        <p>Questions</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2 text-center">
                        <p className="font-bold text-primary text-sm">{test.totalMarks}</p>
                        <p>Marks</p>
                      </div>
                    </div>

                    {test.isScheduled && test.startDate && test.endDate && (
                      <div className="mb-3 p-2 bg-blue-50 rounded-lg border border-blue-200 text-xs">
                        <p className="text-gray-600">{<AppIcon glyph="📅" />} {new Date(test.startDate).toLocaleString()} — {new Date(test.endDate).toLocaleString()}</p>
                      </div>
                    )}

                    {test.submission && (
                      <div className="mb-3 p-3 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-xs text-gray-600 mb-1">Your Score</p>
                        <p className="text-lg font-bold text-green-700">{test.submission.score} / {test.totalMarks}</p>
                        <p className="text-xs text-gray-500">Submitted {new Date(test.submission.submittedAt).toLocaleDateString()}</p>
                      </div>
                    )}

                    <Button
                      variant={test.submission ? 'outline' : test.isAvailable ? 'primary' : 'outline'}
                      className="w-full text-sm"
                      onClick={() => test.submission ? navigate(`/student/tests/${test.id}/result`) : handleStartTest(test)}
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
            <div className="space-y-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : materials.length === 0 ? (
            <Card className="text-center py-12">
              <p className="text-4xl mb-4">{<AppIcon glyph="📚" />}</p>
              <h3 className="text-lg font-bold text-primary mb-2">No Materials Yet</h3>
              <p className="text-sm text-gray-600">Your teacher hasn't shared any study materials yet</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {materials.map((material, index) => (
                <motion.div key={material.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
                  <Card className="hover:shadow-md transition-all">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl flex-shrink-0"><AppIcon glyph={TYPE_ICONS[material.type] || '📝'} /></span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-bold text-primary">{material.title}</h3>
                          <Badge variant="primary" size="sm">{material.type}</Badge>
                        </div>
                        {material.description && (
                          <p className="text-sm text-gray-600 mb-2">{material.description}</p>
                        )}
                        {material.content && (
                          <p className="text-sm text-gray-700 mb-3 whitespace-pre-wrap">{material.content}</p>
                        )}
                        {material.fileUrl && (
                          <div className="flex items-center gap-3 mt-2">
                            <button
                              onClick={() => handleDownload(material.fileUrl!, material.fileName)}
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg text-sm font-medium hover:bg-secondary/20 transition-colors"
                            >
                              {<AppIcon glyph="⬇️" />} {material.fileName ? `Download ${material.fileName}` : 'Download File'}
                            </button>
                            <a href={material.fileUrl} target="_blank" rel="noopener noreferrer"
                              className="text-xs text-gray-500 hover:text-secondary hover:underline">
                              Open in browser {<AppIcon glyph="↗" />}
                            </a>
                          </div>
                        )}
                        <p className="text-xs text-gray-400 mt-2">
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
            <div className="space-y-3">{[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}</div>
          ) : announcements.length === 0 ? (
            <Card className="text-center py-12">
              <p className="text-4xl mb-4">{<AppIcon glyph="📢" />}</p>
              <h3 className="text-lg font-bold text-primary mb-2">No Announcements</h3>
              <p className="text-sm text-gray-600">Your teacher hasn't posted any announcements yet</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann, index) => (
                <motion.div key={ann.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.06 }}>
                  <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-orange-400">
                    <div className="flex items-start gap-3">
                      <span className="text-2xl flex-shrink-0">{<AppIcon glyph="📢" />}</span>
                      <div className="flex-1">
                        <h3 className="font-bold text-primary mb-1">{ann.title}</h3>
                        <p className="text-sm text-gray-800">{ann.content}</p>
                        <p className="text-xs text-gray-500 mt-2">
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
