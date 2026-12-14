// Shared class strings for the admin panel so every section looks the same.
export const cardCls = 'rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9] shadow-sm';
export const inputCls =
  'w-full rounded-xl border border-[#E5DDD0] bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200';
export const btnPrimary =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-indigo-700 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
export const btnSoft =
  'inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#E5DDD0] bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-50';
export const btnDanger =
  'inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50';
export const eyebrow = 'text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-800';
export const h2Cls = 'mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl';
export const sectionLead = 'mt-1 text-sm text-slate-600';
export const fieldLabel = 'mb-1 block text-xs font-semibold text-slate-600';
export const chipBase = 'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold';

export const difficultyChip = (difficulty: string) =>
  `${chipBase} ${
    difficulty === 'EASY'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : difficulty === 'HARD'
        ? 'border-rose-200 bg-rose-50 text-rose-800'
        : 'border-amber-200 bg-amber-50 text-amber-900'
  }`;

export const roleChip = (role: string) =>
  `${chipBase} ${
    role === 'ADMIN'
      ? 'border-violet-200 bg-violet-50 text-violet-800'
      : role === 'TEACHER'
        ? 'border-sky-200 bg-sky-50 text-sky-800'
        : 'border-slate-200 bg-slate-50 text-slate-700'
  }`;
