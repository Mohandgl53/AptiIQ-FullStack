import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, HelpCircle, LayoutDashboard, Library, LogOut, ShieldCheck, Users } from 'lucide-react';
import { useAuthStore } from '../../auth/store/authStore';
import { AdminOverview } from '../components/AdminOverview';
import { AdminUsers } from '../components/AdminUsers';
import { AdminQuestions } from '../components/AdminQuestions';
import { AdminAssessments } from '../components/AdminAssessments';
import { AdminCurriculum } from '../components/AdminCurriculum';
import { btnSoft } from '../components/adminStyles';
import type { AdminSection } from '../types';

const NAV: { id: AdminSection; label: string; short: string; Icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', short: 'Overview', Icon: LayoutDashboard },
  { id: 'users', label: 'Users', short: 'Users', Icon: Users },
  { id: 'questions', label: 'Question bank', short: 'Questions', Icon: HelpCircle },
  { id: 'assessments', label: 'Assessments', short: 'Tests', Icon: ClipboardList },
  { id: 'curriculum', label: 'Curriculum & lessons', short: 'Curriculum', Icon: Library },
];

export const AdminPage = () => {
  const [section, setSection] = useState<AdminSection>('overview');
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FEFDFB]/90 backdrop-blur-md">
        <div className="flex min-h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/logo.svg" alt="AptiIQ" className="h-8 w-auto" />
            <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-violet-800">
              <ShieldCheck size={11} /> Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-48 truncate text-xs font-medium text-slate-500 sm:block">{user?.name || user?.email}</span>
            <button type="button" onClick={handleLogout} className={btnSoft}>
              <LogOut size={13} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="lg:flex">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-60 shrink-0 flex-col border-r border-[#E5DDD0] bg-[#FFFDF9] p-3 lg:flex">
          <nav aria-label="Admin sections" className="space-y-1">
            {NAV.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-700 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
                  }`}
                >
                  <item.Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </nav>
          <div className="mt-auto rounded-xl border border-[#E5DDD0] bg-[#FAF8F4] p-3 text-[11px] leading-relaxed text-slate-500">
            <p className="font-bold text-slate-700">AptiIQ admin</p>
            <p className="mt-0.5">Content, people and curriculum for the whole platform.</p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          <div key={section} className="animate-[fade-up_0.25s_ease]">
            {section === 'overview' && <AdminOverview onNavigate={setSection} />}
            {section === 'users' && <AdminUsers />}
            {section === 'questions' && <AdminQuestions />}
            {section === 'assessments' && <AdminAssessments />}
            {section === 'curriculum' && <AdminCurriculum />}
          </div>
        </main>
      </div>

      <nav aria-label="Admin sections" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-[#E5DDD0] bg-[#FFFDF9] lg:hidden">
        {NAV.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${
                active ? 'text-indigo-700' : 'text-slate-500'
              }`}
            >
              <item.Icon size={18} />
              {item.short}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default AdminPage;
