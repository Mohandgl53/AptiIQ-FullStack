import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  ClipboardPlus,
  FileText,
  GraduationCap,
} from 'lucide-react';

export const TeacherNav = () => {
  const location = useLocation();

  const navItems = [
    { path: '/teacher/create-test', label: 'Create Test', icon: ClipboardPlus },
    { path: '/teacher/test-results', label: 'Test Results', icon: BarChart3 },
    { path: '/teacher/grade', label: 'Grade Work', icon: CheckSquare },
    { path: '/teacher/notes', label: 'Notes & Files', icon: FileText },
  ];

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  return (
    <>
      {/* Mobile / Tablet compact pill bar */}
      <nav
        aria-label="Teacher tools"
        className="flex items-center gap-1.5 overflow-x-auto px-3 pb-1 sm:px-4 lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                  : 'border-[#E5DDD0] bg-[#FFFDF9] text-slate-700 hover:border-amber-300 hover:bg-amber-50/70 hover:text-slate-950'
              }`}
            >
              <Icon size={14} className={active ? 'text-amber-300' : 'text-amber-700'} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop compact workspace sidebar */}
      <aside className="hidden w-52 shrink-0 lg:block lg:sticky lg:top-20" aria-label="Teacher tools">
        <div className="overflow-hidden rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#EFE7DA] bg-gradient-to-r from-amber-50/90 via-[#FFFDF9] to-indigo-50/60 px-3.5 py-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800 ring-1 ring-amber-200/80">
              <GraduationCap size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-800">
                Workspace
              </p>
              <h3 className="truncate text-xs font-bold text-slate-900">Teaching Tools</h3>
            </div>
          </div>

          <nav className="space-y-1 p-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] transition-all ${
                    active
                      ? 'bg-slate-900 font-semibold text-white shadow-sm'
                      : 'font-medium text-slate-700 hover:bg-amber-50/80 hover:text-slate-950'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-amber-50 text-amber-700 group-hover:bg-amber-100'
                    }`}
                  >
                    <Icon size={14} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};
