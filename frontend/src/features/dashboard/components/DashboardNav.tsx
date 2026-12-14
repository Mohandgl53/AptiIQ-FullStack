import { Link, useLocation } from 'react-router-dom';
import { Award, LayoutDashboard, PieChart, Sparkles, TrendingUp } from 'lucide-react';

export const DashboardNav = () => {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/progress', label: 'Progress', icon: TrendingUp },
    { path: '/analytics', label: 'Analytics', icon: PieChart },
    { path: '/badges', label: 'Badges & Streaks', icon: Award },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="hidden lg:block lg:sticky lg:top-20 w-64 shrink-0" aria-label="Dashboard navigation">
      <div className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 via-[#FFFDF9] to-indigo-50/50 p-4 shadow-sm space-y-4">
        <div className="px-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">Workspace</p>
          <h3 className="mt-0.5 text-sm font-bold text-slate-900">Student Hub</h3>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-all ${
                  active
                    ? 'bg-slate-900 font-semibold text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white/90 hover:text-slate-900'
                }`}
              >
                <Icon size={16} className={active ? 'text-amber-300' : 'text-slate-500'} />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/70 p-3">
          <p className="flex items-start gap-2 text-xs leading-5 text-slate-700">
            <Sparkles size={15} className="mt-0.5 shrink-0 text-indigo-700" />
            <span>Keep your daily streak alive by completing one lesson or topic quiz each day.</span>
          </p>
        </div>
      </div>
    </aside>
  );
};
