import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  /** 1-based current page. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  className?: string;
  label?: string;
}

// Page numbers with ellipses when there are many pages.
const pageWindow = (page: number, count: number): (number | 'ellipsis')[] => {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const wanted = [...new Set([1, count, page - 1, page, page + 1])]
    .filter((p) => p >= 1 && p <= count)
    .sort((a, b) => a - b);
  const out: (number | 'ellipsis')[] = [];
  let previous = 0;
  for (const p of wanted) {
    if (previous && p - previous > 1) out.push('ellipsis');
    out.push(p);
    previous = p;
  }
  return out;
};

export const Pagination = ({ page, pageCount, onChange, className = '', label = 'Pagination' }: PaginationProps) => {
  if (pageCount <= 1) return null;

  const safePage = Math.min(Math.max(1, page), pageCount);
  const baseButton =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:cursor-not-allowed disabled:opacity-40';
  const idle = 'border-[#E5DDD0] bg-[#FFFDF9] text-slate-700 hover:border-amber-300 hover:bg-amber-50';
  const active = 'border-slate-900 bg-slate-900 text-[#FFFDF9]';

  return (
    <nav aria-label={label} className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`.trim()}>
      <button
        type="button"
        className={`${baseButton} ${idle} gap-1 pr-3`}
        onClick={() => onChange(safePage - 1)}
        disabled={safePage === 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={15} /> Prev
      </button>

      {pageWindow(safePage, pageCount).map((entry, index) =>
        entry === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-sm font-bold text-slate-400">
            …
          </span>
        ) : (
          <button
            key={entry}
            type="button"
            onClick={() => onChange(entry)}
            aria-current={entry === safePage ? 'page' : undefined}
            aria-label={`Page ${entry}`}
            className={`${baseButton} ${entry === safePage ? active : idle} tabular-nums`}
          >
            {entry}
          </button>
        )
      )}

      <button
        type="button"
        className={`${baseButton} ${idle} gap-1 pl-3`}
        onClick={() => onChange(safePage + 1)}
        disabled={safePage === pageCount}
        aria-label="Next page"
      >
        Next <ChevronRight size={15} />
      </button>
    </nav>
  );
};
