import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { Input } from '../../../shared/ui/Input';
import { TeacherNav } from '../components/TeacherNav';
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

  return (
    <Card>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-gray-200">
        <div>
          <h2 className="text-base sm:text-lg lg:text-xl font-bold text-primary">{classItem.name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <Badge variant="secondary" size="sm">{<AppIcon glyph="📚" />} {classItem.subject}</Badge>
            <Badge variant="primary" size="sm">Code: {classItem.code}</Badge>
            <span className="text-xs sm:text-sm text-gray-600">{classItem._count?.students || 0} students</span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate(`/teacher/classes/${classItem.id}`)}>View Class</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(2)].map((_, i) => (<div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-6">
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
              <motion.div key={membership.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: studentIndex * 0.05 }} className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-all">
                <div className="p-3 sm:p-4 bg-gray-50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <h3 className="text-sm sm:text-base font-bold text-primary mb-2">{student.name}</h3>
                      <div className="flex flex-wrap gap-2 text-xs sm:text-sm text-gray-600">
                        <span>{<AppIcon glyph="📧" />} {student.email}</span>
                        {student.college && (<><span>•</span><span>{<AppIcon glyph="🎓" />} {student.college}</span></>)}
                      </div>
                    </div>
                    <Button variant="outline" size="sm" aria-expanded={expandedStudent === student.id} onClick={() => setExpandedStudent(expandedStudent === student.id ? null : student.id)}>
                      {expandedStudent === student.id ? 'Hide details' : 'View details'}
                    </Button>
                  </div>
                </div>

                {expandedStudent === student.id && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3 sm:p-4 bg-white border-t border-gray-200">
                    <h4 className="text-sm font-bold text-primary mb-3">Student details</h4>
                    <div className="space-y-2 text-sm text-gray-700">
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
      <div className="flex gap-8">
        <TeacherNav />
        <div className="flex-1 space-y-6">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          {[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-8">
      <TeacherNav />
      <div className="flex-1 space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-primary mb-2">{<AppIcon glyph="👥" />} My Students</h1>
          <p className="text-sm sm:text-base text-gray-600">Manage students by class and track their activities</p>
        </motion.div>

        <Card>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Input placeholder="Search by name or email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex gap-2 overflow-x-auto">
              <Button variant={selectedClass === 'all' ? 'primary' : 'outline'} size="sm" onClick={() => setSelectedClass('all')}>All Classes</Button>
              {classes.map((cls) => (
                <Button key={cls.id} variant={selectedClass === cls.id ? 'primary' : 'outline'} size="sm" onClick={() => setSelectedClass(cls.id)}>{cls.subject}</Button>
              ))}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-xl">
          <Card><p className="text-xs sm:text-sm text-gray-600 mb-1">Student enrollments</p><p className="text-2xl sm:text-3xl font-bold text-primary">{totalStudents}</p></Card>
          <Card><p className="text-xs sm:text-sm text-gray-600 mb-1">Classes shown</p><p className="text-2xl sm:text-3xl font-bold text-green-700">{filteredClasses.length}</p></Card>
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
    </div>
  );
};

export default StudentsPage;
