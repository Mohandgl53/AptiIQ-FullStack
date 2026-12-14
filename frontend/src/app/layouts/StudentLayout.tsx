import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../../shared/ui/Navbar';
import { useSocket } from '../../shared/hooks/useSocket';

export const StudentLayout = () => {
  const location = useLocation();
  const isTestActive = location.pathname === '/test/active';
  const isProfile = location.pathname === '/profile' || location.pathname === '/teacher/profile';
  const isSettings = location.pathname === '/settings';
  const isLearnHome = location.pathname === '/subjects';
  const isTestSelection = location.pathname === '/test';
  const isLessonDetail = location.pathname.startsWith('/lessons/');

  // Connect socket for real-time leaderboard + notification updates
  useSocket();

  return (
    <div className="notebook-paper min-h-screen">
      {!isTestActive && <Navbar />}
      <main className={isTestActive || isProfile || isSettings || isLearnHome || isTestSelection || isLessonDetail ? '' : 'container mx-auto px-4 py-8'}>
        <Outlet />
      </main>
    </div>
  );
};
