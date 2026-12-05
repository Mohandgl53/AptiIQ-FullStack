import { Link, useLocation } from 'react-router-dom';
import { Card } from '../../../shared/ui/Card';

export const TeacherNav = () => {
  const location = useLocation();

  const navItems = [
    { path: '/teacher/dashboard', label: 'Overview', icon: '📊' },
    { path: '/teacher/classes', label: 'My Classes', icon: '🏫' },
    { path: '/teacher/students', label: 'Students', icon: '👥' },
    { path: '/teacher/create-test', label: 'Create Test', icon: '🧪' },
    { path: '/teacher/create-lesson', label: 'Create Lesson', icon: '📖' },
    { path: '/teacher/test-results', label: 'Test Results', icon: '📋' },
    { path: '/teacher/grade', label: 'Grade Assignments', icon: '✅' },
    { path: '/teacher/notes', label: 'Notes & Materials', icon: '📝' },
    { path: '/teacher/analytics', label: 'Analytics', icon: '📈' },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="hidden lg:block lg:sticky lg:top-20 w-64">
      <Card className="p-4">
        <h3 className="font-bold text-primary mb-4 text-base uppercase tracking-wide">
          Teacher Menu
        </h3>
        <div className="space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-base transition-smooth ${
                isActive(item.path)
                  ? 'bg-secondary text-white font-medium'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Tips */}
        <div className="mt-6 p-3 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg border border-purple-200">
          <p className="text-sm text-gray-700">
            💡 <span className="font-medium">Tip:</span> Create classes first, then assign tests to them.
          </p>
        </div>
      </Card>
    </div>
  );
};
