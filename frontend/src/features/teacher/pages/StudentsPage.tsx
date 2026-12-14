import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { Input } from '../../../shared/ui/Input';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';

interface BackendClass {
  id: string;
  name: string;
  subject: string;
  code: string;
  _count?: { students: number };
}

interface ClassStudentMembership {
  id: string;
  joinedAt?: string | null;
  student: {
    id: string;
    name: string;
    email: string;
    college?: string | null;
  };
}

function ClassStudents({
  classItem,
  searchQuery,
  expandedStudent,
  setExpandedStudent,
}: {
  classItem: BackendClass;
  searchQuery: string;
  expandedStudent: string | null;
  setExpandedStudent: (id: string | null) => void;
}) {
  const navigate = useNavigate();
  const { data: students = [], isLoading } = useQuery({
    queryKey: ['teacher-class-students', classItem.id],
    queryFn: () => api.teacher.getClassStudents(classItem.id) as Promise<ClassStudentMembership[]>,
  });

  const filtered = students.filter(({ student }) =>
    searchQuery === '' ||
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const studentCount = classItem._count?.students || 0;

  return (
    <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-[#EFE7DA]">
        <div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-slate-900">{classItem.name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <Badge variant="secondary" size="sm">
              <AppIcon glyph="📚" className="!text-white" />
              <span>{classItem.subject}</span>
            </Badge>
            <span className="inline-flex items-center rounded-full border border-[#D8CEBE] bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
              Code: {classItem.code}
            </span>
            <span className="text-xs sm:text-sm text-slate-600">
              {studentCount} {studentCount === 1 ? 'student' : 'students'}
            </span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate(`/teacher/classes/${classItem.id}`)}>View Class</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(2)].map((_, i) => (<div key={i} className="h-16 bg-amber-50/70 rounded-xl animate-pulse" />))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500 text-center py-6">
          {searchQuery ? 'No students match your search' : 'No students in this class yet'}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((membership, studentIndex) => {
            const student = membership.student;
            const joinedAt = membership.joinedAt ? new Date(membership.joinedAt) : null;
            const joinedLabel = joinedAt && !Number.isNaN(joinedAt.getTime())
              ? joinedAt.toLocaleDateString()
              : 'Date unavailable';

            return (
              <motion.div key={membership.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: studentIndex * 0.04 }} className="border border-[#E5DDD0] rounded-xl overflow-hidden bg-white hover:border-amber-300 transition-colors">
                <div className="p-3.5 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">{student.name}</h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <AppIcon glyph="📧" />
                          <span>{student.email}</span>
                        </span>
                        {student.college && (
                          <span className="inline-flex items-center gap-1.5">
                            <AppIcon glyph="🎓" />
                            <span>{student.college}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <Button variant="outline" size="sm" aria-expanded={expandedStudent === student.id} onClick={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}>
                      {expandedStudent === student.id ? 'Hide details' : 'View details'}
                    </Button>
                  </div>
                </div>

                {expandedStudent === student.id && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3.5 sm:p-4 bg-amber-50/40 border-t border-[#EFE7DA]">
                    <h4 className="text-sm font-bold text-slate-900 mb-2">Student details</h4>
                    <div className="space-y-1.5 text-sm text-slate-700">
                      <p>Email: {student.email}</p>
                      {student.college && <p>College: {student.college}</p>}
                      <p>Joined this class: {joinedLabel}</p>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export const StudentsPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);

  const { data: classes = [], isLoading: classesLoading } = useQuery({
    queryKey: ['teacher-classes'],
    queryFn: () => api.teacher.getClasses() as Promise<BackendClass[]>,
  });

  const filteredClasses = selectedClass === 'all' ? classes : classes.filter((cls) => cls.id === selectedClass);
  const totalStudents = filteredClasses.reduce((acc, cls) => acc + (cls._count?.students || 0), 0);

  if (classesLoading) {
    return (
      <div className="space-y-6">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          {[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
    );
  }

  return (
    <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Roster</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2"><AppIcon glyph="👥" /> My Students</h1>
            <p className="text-sm text-slate-600 mt-0.5">Search enrolled students by class and review their activity</p>
          </div>
        </motion.div>

        <Card className="border border-[#E5DDD0] bg-[#FFFDF9]">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <Input placeholder="Search by name or email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
              <Button variant={selectedClass === 'all' ? 'primary' : 'outline'} size="sm" onClick={() => setSelectedClass('all')}>All Classes</Button>
              {classes.map((cls) => (
                <Button key={cls.id} variant={selectedClass === cls.id ? 'primary' : 'outline'} size="sm" onClick={() => setSelectedClass(cls.id)}>{cls.subject}</Button>
              ))}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-xl">
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]"><p className="text-xs font-medium text-slate-500 mb-1">Student enrollments</p><p className="text-2xl sm:text-3xl font-bold text-slate-900">{totalStudents}</p></Card>
          <Card className="border border-[#E5DDD0] bg-[#FFFDF9]"><p className="text-xs font-medium text-slate-500 mb-1">Classes shown</p><p className="text-2xl sm:text-3xl font-bold text-emerald-700">{filteredClasses.length}</p></Card>
        </div>

        <div className="space-y-4 sm:space-y-6">
          {filteredClasses.length === 0 ? (
            <Card className="text-center py-12">
              <p className="text-4xl mb-4">{<AppIcon glyph="📚" />}</p>
              <p className="text-lg text-gray-600">No classes found</p>
            </Card>
          ) : (
            filteredClasses.map((classItem, classIndex) => (
              <motion.div key={classItem.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: classIndex * 0.1 }}>
                <ClassStudents classItem={classItem} searchQuery={searchQuery} expandedStudent={expandedStudent} setExpandedStudent={setExpandedStudent} />
              </motion.div>
            ))
          )}
        </div>
      </div>
  );
};

export default StudentsPage;
