import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { Input } from '../../../shared/ui/Input';
import { TeacherNav } from '../components/TeacherNav';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

interface BackendTest {
  id: string;
  title: string;
  code: string;
  subject?: string;
  duration: number;
  totalMarks: number;
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  isScheduled: boolean;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  class?: { name: string };
  _count?: { questions: number; submissions: number };
}

interface TestResult {
  id: string;
  testName: string;
  className: string;
  totalStudents: number;
  completed: number;
  date: string;
  status: 'active' | 'completed' | 'scheduled';
}

function mapStatus(status: BackendTest['status']): TestResult['status'] {
  switch (status) {
    case 'ACTIVE': return 'active';
    case 'COMPLETED':
    case 'ARCHIVED': return 'completed';
    default: return 'scheduled';
  }
}

function mapTestToResult(test: BackendTest): TestResult {
  return {
    id: test.id,
    testName: test.title,
    className: test.class?.name || 'No class',
    totalStudents: test._count?.submissions || 0,
    completed: test._count?.submissions || 0,
    date: new Date(test.createdAt).toLocaleDateString(),
    status: mapStatus(test.status),
  };
}

export const TeacherTestResultsPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'completed' | 'scheduled'>('all');
  const navigate = useNavigate();

  const { data: tests = [], isLoading } = useQuery({
    queryKey: ['teacher-tests'],
    queryFn: () => api.teacher.getTests() as Promise<BackendTest[]>,
  });

  const results: TestResult[] = tests.map(mapTestToResult);

  const filteredResults = results.filter(result => {
    const matchesSearch =
      result.testName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      result.className.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || result.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge variant="warning">Active</Badge>;
      case 'completed': return <Badge variant="success">Completed</Badge>;
      case 'scheduled': return <Badge variant="primary">Scheduled</Badge>;
      default: return <Badge variant="default">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-primary mb-1 sm:mb-2">{<AppIcon glyph="📋" />} Test Results</h1>
          <p className="text-xs sm:text-sm text-gray-600">View and analyze test results from all your classes</p>
        </motion.div>

        <Card>
          <div className="flex flex-col md:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <Input placeholder="Search by test name or class..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {(['all', 'active', 'completed', 'scheduled'] as const).map((s) => (
                <Button key={s} variant={filterStatus === s ? 'primary' : 'outline'} size="sm" onClick={() => setFilterStatus(s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </Card>

        <div className="space-y-3 sm:space-y-4">
          {filteredResults.map((result, index) => (
            <motion.div key={result.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
              <Card hover className="cursor-pointer">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-primary">{result.testName}</h3>
                    <p className="text-xs sm:text-sm text-gray-600">{result.className}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusBadge(result.status)}
                    <span className="text-xs sm:text-sm text-gray-600">{result.date}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4">
                  <div className="text-center p-2 sm:p-3 bg-gray-50 rounded-lg">
                    <p className="text-lg sm:text-xl font-bold text-primary">{result.completed}</p>
                    <p className="text-xs text-gray-600">Submissions</p>
                  </div>
                  <div className="text-center p-2 sm:p-3 bg-blue-50 rounded-lg">
                    <p className="text-lg sm:text-xl font-bold text-blue-600">{result.status}</p>
                    <p className="text-xs text-gray-600">Status</p>
                  </div>
                  <div className="text-center p-2 sm:p-3 bg-purple-50 rounded-lg">
                    <p className="text-lg sm:text-xl font-bold text-purple-600">{result.date}</p>
                    <p className="text-xs text-gray-600">Created</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Button variant="primary" size="sm" className="flex-1" onClick={() => navigate('/teacher/grade')}>View Submissions</Button>
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                    const rows = [['Test', 'Class', 'Submissions', 'Status', 'Date']];
                    rows.push([result.testName, result.className, String(result.completed), result.status, result.date]);
                    const csv = rows.map(r => r.join(',')).join('\n');
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = `${result.testName}-report.csv`; a.click();
                    URL.revokeObjectURL(url);
                  }}>Download Report</Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {filteredResults.length === 0 && (
          <Card className="text-center py-12">
            <p className="text-4xl mb-4">{<AppIcon glyph="📋" />}</p>
            <p className="text-lg text-gray-600 mb-2">No test results found</p>
            <p className="text-sm text-gray-500">Try adjusting your search or filters</p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default TeacherTestResultsPage;
