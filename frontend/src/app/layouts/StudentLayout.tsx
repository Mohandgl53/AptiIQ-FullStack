import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../../shared/ui/Navbar';
import { useSocket } from '../../shared/hooks/useSocket';

export const StudentLayout = () => {
  const location = useLocation();
  const isTestActive = location.pathname === '/test/active';
  const isProfile = location.pathname === '/profile';

  // Connect socket for real-time leaderboard + notification updates
  useSocket();

  return (
    <div className="min-h-screen">
      {!isTestActive && <Navbar />}
      <main className={isTestActive || isProfile ? '' : 'container mx-auto px-4 py-8'}>
        <Outlet />
      </main>
    </div>
  );
};
