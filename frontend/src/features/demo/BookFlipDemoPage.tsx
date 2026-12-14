import { forwardRef, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Hand,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Button } from '../../shared/ui/Button';
import { Modal } from '../../shared/ui/Modal';

interface SamplePageItem {
  id: string;
  chapter: string;
  title: string;
  description: string;
  highlights: string[];
  formula: string;
  actionLabel: string;
  details: string;
  accent: string;
  badgeBg: string;
  imageUrl: string;
}

const escapeXml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const makeArtworkDataUrl = (
  bg1: string,
  bg2: string,
  accent: string,
  label: string,
  formula: string,
) => {
  const safeLabel = escapeXml(label);
  const safeFormula = escapeXml(formula);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" rx="24" fill="url(#g)"/>
    <circle cx="540" cy="70" r="90" fill="${accent}" opacity="0.14"/>
    <circle cx="90" cy="290" r="110" fill="${accent}" opacity="0.1"/>
    <rect x="40" y="42" width="180" height="34" rx="17" fill="${accent}" opacity="0.18"/>
    <text x="58" y="64" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="${accent}">${safeLabel}</text>
    <rect x="40" y="108" width="560" height="170" rx="18" fill="#ffffff" fill-opacity="0.72" stroke="${accent}" stroke-opacity="0.25" stroke-width="2"/>
    <text x="320" y="205" text-anchor="middle" font-family="ui-monospace, monospace" font-size="30" font-weight="700" fill="#0f172a">${safeFormula}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const SAMPLE_PAGES: SamplePageItem[] = [
  {
    id: 'page-1',
    chapter: 'Lesson 01 · Foundations',
    title: 'Percentages & Base Values',
    description:
      'Understand how percentages compare a part to a 100-unit benchmark, and why values can exceed 100% when output surpasses capacity.',
    formula: 'Percentage = (Part ÷ Base) × 100',
    highlights: [
      'Always identify the exact base ("of what") before dividing.',
      'Values above 100% indicate output exceeding the benchmark.',
    ],
    actionLabel: 'Explore Worked Example',
    details:
      'An assembly line produces 54 units against a 45-unit benchmark. 54 ÷ 45 × 100 = 120% of benchmark.',
    accent: '#4338ca',
    badgeBg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    imageUrl: makeArtworkDataUrl('#eef2ff', '#fef3c7', '#4338ca', 'PERCENTAGES', '54 ÷ 45 × 100 = 120%'),
  },
  {
    id: 'page-2',
    chapter: 'Lesson 02 · Mental Math',
    title: 'Fraction-to-Percent Equivalents',
    description:
      'Convert recurring fractions like 1/8, 1/6, and 3/8 into instant percentages to solve multi-step aptitude problems without long division.',
    formula: '1/8 = 12.5%  ·  1/6 = 16.67%  ·  3/8 = 37.5%',
    highlights: [
      'Memorize 1/2 through 1/12 reciprocals for 10-second calculations.',
      'Scale base fractions: 5/8 = 5 × 12.5% = 62.5%.',
    ],
    actionLabel: 'View Cheat Sheet',
    details:
      'Core equivalents: 1/8 = 12.5%, 3/8 = 37.5%, 5/8 = 62.5%, 1/6 = 16.67%, 1/12 = 8.33%.',
    accent: '#b45309',
    badgeBg: 'bg-amber-50 text-amber-900 border-amber-200',
    imageUrl: makeArtworkDataUrl('#fffbeb', '#fde68a', '#b45309', 'SHORTCUTS', '1/8 = 12.5%  ·  3/8 = 37.5%'),
  },
  {
    id: 'page-3',
    chapter: 'Lesson 03 · Applications',
    title: 'Successive Percentage Change',
    description:
      'Chain two percentage increases or decreases cleanly using multiplying factors or the net-change formula instead of guessing.',
    formula: 'Net Change = a + b + (a × b) / 100',
    highlights: [
      'Use + for increases and − for decreases consistently.',
      'Equal +x% and −x% always result in a net −(x²/100)% loss.',
    ],
    actionLabel: 'Try Formula Demo',
    details:
      'Successive changes of +a% and +b% yield a net change of (a + b + ab/100)%.',
    accent: '#047857',
    badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    imageUrl: makeArtworkDataUrl('#ecfdf5', '#d1fae5', '#047857', 'NET CHANGE', 'a + b + (ab / 100)%'),
  },
  {
    id: 'page-4',
    chapter: 'Lesson 04 · Commerce',
    title: 'Markup, Discount & Profit',
    description:
      'Connect Cost Price, Marked Price, and Selling Price on a single number line so discount traps never catch you off guard.',
    formula: 'SP = CP × (1 + m/100) × (1 − d/100)',
    highlights: [
      'Markup is always calculated on Cost Price (CP).',
      'Discount is always applied on Marked Price (MP).',
    ],
    actionLabel: 'Inspect Pricing Flow',
    details:
      'A 40% markup followed by a 20% discount gives 1.40 × 0.80 = 1.12, or a net 12% profit.',
    accent: '#be123c',
    badgeBg: 'bg-rose-50 text-rose-800 border-rose-200',
    imageUrl: makeArtworkDataUrl('#fff1f2', '#ffe4e6', '#be123c', 'PROFIT & LOSS', '1.40 × 0.80 = 1.12 (+12%)'),
  },
  {
    id: 'page-5',
    chapter: 'Lesson 05 · Speed Drills',
    title: 'Ratio & Weighted Averages',
    description:
      'Balance mixtures and weighted scores visually using the allegation cross-method for 20-second competitive exam solutions.',
    formula: 'Qty₁ : Qty₂ = (High − Mean) : (Mean − Low)',
    highlights: [
      'Works for prices, concentrations, speeds, and test averages.',
      'Always keep all three values in the same unit.',
    ],
    actionLabel: 'Open Alligation Guide',
    details:
      'Compare distance from the mean to find exact mixing ratios in a single step.',
    accent: '#0369a1',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200',
    imageUrl: makeArtworkDataUrl('#f0f9ff', '#e0f2fe', '#0369a1', 'ALLIGATION', 'Ratio = (High − Mean) : (Mean − Low)'),
  },
  {
    id: 'page-6',
    chapter: 'Lesson 06 · Mastery',
    title: 'Topic Test Readiness',
    description:
      'Bridge from reading worked examples into timed topic-level practice with strict question filtering and accuracy breakdowns.',
    formula: '20 Lessons · 66 Examples · 109 Topic Questions',
    highlights: [
      'Complete every lesson page before starting timed drills.',
      'Review missed questions using step-by-step explanations.',
    ],
    actionLabel: 'Preview Practice Flow',
    details:
      'After completing the book pages, launch a focused topic quiz to test retention.',
    accent: '#6d28d9',
    badgeBg: 'bg-violet-50 text-violet-800 border-violet-200',
    imageUrl: makeArtworkDataUrl('#f5f3ff', '#ede9fe', '#6d28d9', 'MASTERY CHECK', '20 Lessons · 109 Questions'),
  },
];

interface FlipBookHandle {
  pageFlip: () => {
    flipNext: (corner?: 'top' | 'bottom') => void;
    flipPrev: (corner?: 'top' | 'bottom') => void;
    flip: (page: number, corner?: 'top' | 'bottom') => void;
    getCurrentPageIndex: () => number;
    getPageCount: () => number;
  };
}

const HardCover = forwardRef<
  HTMLDivElement,
  { variant: 'front' | 'back'; onAction: () => void }
>(({ variant, onAction }, ref) => {
  const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();

  if (variant === 'front') {
    return (
      <div
        ref={ref}
        data-density="hard"
        className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-r-xl border border-amber-500/30 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 p-6 text-white shadow-2xl sm:p-8"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/50 to-transparent" />
        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
            <Sparkles size={12} />
            3D Book Carousel Demo
          </span>
          <h2 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            AptiIQ Interactive Study Book
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Drag any corner or click Next to experience realistic physical page bending, shadows, and depth.
          </p>
        </div>

        <div className="relative z-10 space-y-4">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-300">
            <p className="font-semibold text-amber-300">Edition 2026 · Sample Preview</p>
            <p className="mt-1">6 interactive sample pages · Responsive spread &amp; mobile portrait</p>
          </div>
          <button
            type="button"
            onMouseDown={stopFlip}
            onTouchStart={stopFlip}
            onClick={(e) => {
              e.stopPropagation();
              onAction();
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-md transition-colors hover:bg-amber-300"
          >
            <span>Open Book</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-density="hard"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-l-xl border border-amber-500/30 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-800 p-8 text-center text-white shadow-2xl"
    >
      <div className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/50 to-transparent" />
      <BookOpen size={36} className="mb-4 text-amber-300" />
      <h3 className="text-xl font-bold">End of Study Book</h3>
      <p className="mt-2 max-w-xs text-sm text-slate-300">
        You have reached the final page of this interactive study guide. Return to the cover or jump to any lesson sheet below.
      </p>
      <button
        type="button"
        onMouseDown={stopFlip}
        onTouchStart={stopFlip}
        onClick={(e) => {
          e.stopPropagation();
          onAction();
        }}
        className="mt-6 inline-flex items-center gap-2 rounded-xl border border-amber-300/40 bg-amber-400/15 px-4 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-400/25"
      >
        <RotateCcw size={15} />
        <span>Return to Cover</span>
      </button>
    </div>
  );
});
HardCover.displayName = 'HardCover';

const BookPage = forwardRef<
  HTMLDivElement,
  {
    item: SamplePageItem;
    pageNumber: number;
    totalPages: number;
    onSelect: (item: SamplePageItem) => void;
  }
>(({ item, pageNumber, totalPages, onSelect }, ref) => {
  const stopFlip = (e: React.SyntheticEvent) => e.stopPropagation();
  const isEven = pageNumber % 2 === 0;

  return (
    <div
      ref={ref}
      className="relative flex h-full w-full flex-col justify-between overflow-hidden border border-[#DFD5C5] bg-[#FFFDF8] p-5 text-slate-900 sm:p-6"
      style={{
        backgroundImage:
          'repeating-linear-gradient(transparent, transparent 27px, #F3ECE0 27px, #F3ECE0 28px)',
      }}
    >
      {/* Realistic spine gutter shadow */}
      <div
        className={`pointer-events-none absolute inset-y-0 w-6 ${
          isEven
            ? 'right-0 bg-gradient-to-l from-black/[0.08] to-transparent'
            : 'left-0 bg-gradient-to-r from-black/[0.08] to-transparent'
        }`}
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${item.badgeBg}`}
          >
            {item.chapter}
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-400">
            {pageNumber} / {totalPages}
          </span>
        </div>

        <div
          className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1"
          onMouseDown={stopFlip}
          onTouchStart={stopFlip}
        >
          <div className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-white shadow-xs">
            <img
              src={item.imageUrl}
              alt={item.title}
              className="h-28 w-full object-cover sm:h-40"
              draggable={false}
            />
          </div>

          <h3 className="mt-3 text-base font-extrabold tracking-tight text-slate-900 sm:mt-4 sm:text-xl">
            {item.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:mt-2 sm:text-sm">
            {item.description}
          </p>

          <div className="mt-2.5 rounded-xl border border-indigo-200/70 bg-indigo-50/70 px-3 py-2 font-mono text-[11px] font-semibold text-indigo-950 sm:mt-3 sm:text-xs">
            {item.formula}
          </div>

          <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-slate-700 sm:mt-3">
            {item.highlights.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="relative z-10 mt-3 flex shrink-0 items-center justify-between gap-3 border-t border-[#EAE0D0] pt-3">
        <button
          type="button"
          onMouseDown={stopFlip}
          onTouchStart={stopFlip}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <span>{item.actionLabel}</span>
          <ArrowRight size={13} />
        </button>
        <span className="text-[11px] font-medium text-slate-400">Drag corner</span>
      </div>
    </div>
  );
});
BookPage.displayName = 'BookPage';

export const BookFlipDemoPage = () => {
  const bookRef = useRef<FlipBookHandle | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [selectedItem, setSelectedItem] = useState<SamplePageItem | null>(null);

  // Total pages = front cover (1) + 6 sample pages + back cover (1) = 8
  const totalBookPages = SAMPLE_PAGES.length + 2;

  const handleFlipPrev = () => {
    bookRef.current?.pageFlip()?.flipPrev('bottom');
  };

  const handleFlipNext = () => {
    bookRef.current?.pageFlip()?.flipNext('bottom');
  };

  const handleJumpTo = (index: number) => {
    bookRef.current?.pageFlip()?.flip(index, 'top');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#F5EFE6] via-[#FAF8F4] to-[#EFE6D8] text-slate-900">
      {/* Top Header */}
      <header className="shrink-0 border-b border-[#E5DDD0] bg-[#FFFDF9]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DDD0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50"
            >
              <ArrowLeft size={14} />
              <span>Home</span>
            </Link>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-800">
                Interactive Reader
              </p>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                AptiIQ 3D Study Book
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
              {orientation === 'portrait' ? 'Mobile · Single Page' : 'Desktop · 2-Page Spread'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Book Stage */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-3 py-4 sm:px-6">
        <div className="mb-3 flex shrink-0 flex-wrap items-center justify-center gap-2 text-xs text-slate-600">
          <Hand size={14} className="text-amber-700" />
          <span>
            Drag any page, hover or click a corner to curl, or swipe on touchscreens.
          </span>
        </div>

        {/* Realistic Book Depth Wrapper */}
        <div className="relative mx-auto flex w-full max-w-[1040px] items-center justify-center rounded-3xl border border-[#DFD5C5] bg-gradient-to-b from-[#EDE4D5] to-[#E2D6C3] p-4 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.28)] sm:p-6">
          <div className="flex w-full items-center justify-center">
            <HTMLFlipBook
              ref={bookRef}
              width={480}
              height={660}
              size="stretch"
              minWidth={280}
              maxWidth={540}
              minHeight={560}
              maxHeight={760}
              startPage={0}
              drawShadow={true}
              flippingTime={750}
              usePortrait={true}
              startZIndex={0}
              autoSize={true}
              maxShadowOpacity={0.55}
              showCover={true}
              mobileScrollSupport={false}
              clickEventForward={true}
              useMouseEvents={true}
              swipeDistance={30}
              showPageCorners={true}
              disableFlipByClick={true}
              className="mx-auto drop-shadow-2xl"
              style={{}}
              onFlip={(e: { data: number }) => setCurrentPage(e.data)}
              onChangeOrientation={(e: { data: 'portrait' | 'landscape' }) =>
                setOrientation(e.data)
              }
            >
              <HardCover variant="front" onAction={handleFlipNext} />

              {SAMPLE_PAGES.map((item, idx) => (
                <BookPage
                  key={item.id}
                  item={item}
                  pageNumber={idx + 1}
                  totalPages={SAMPLE_PAGES.length}
                  onSelect={setSelectedItem}
                />
              ))}

              <HardCover variant="back" onAction={() => handleJumpTo(0)} />
            </HTMLFlipBook>
          </div>
        </div>

        {/* Navigation Controls */}
        <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-2 sm:gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleFlipPrev}
            disabled={currentPage === 0}
          >
            <ChevronLeft size={16} className="mr-1" />
            Previous Page
          </Button>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#E5DDD0] bg-[#FFFDF9] px-2.5 py-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => handleJumpTo(0)}
              className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                currentPage === 0
                  ? 'bg-slate-900 text-amber-300'
                  : 'text-slate-600 hover:bg-amber-50'
              }`}
            >
              Cover
            </button>
            {SAMPLE_PAGES.map((p, idx) => {
              const targetIdx = idx + 1;
              const active = currentPage === targetIdx;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleJumpTo(targetIdx)}
                  className={`h-7 w-7 rounded-lg text-xs font-bold transition-colors ${
                    active
                      ? 'bg-indigo-700 text-white'
                      : 'text-slate-600 hover:bg-amber-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleJumpTo(totalBookPages - 1)}
              className={`rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
                currentPage >= totalBookPages - 1
                  ? 'bg-slate-900 text-amber-300'
                  : 'text-slate-600 hover:bg-amber-50'
              }`}
            >
              End
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleFlipNext}
            disabled={currentPage >= totalBookPages - 1}
          >
            Next Page
            <ChevronRight size={16} className="ml-1" />
          </Button>
        </div>

        <p className="mt-1.5 shrink-0 font-mono text-[11px] text-slate-500">
          Viewing sheet {currentPage + 1} of {totalBookPages}
        </p>
      </main>

      {/* Action Button Preview Modal */}
      <Modal
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        title={selectedItem?.title || 'Page Details'}
      >
        {selectedItem && (
          <div className="space-y-4">
            <img
              src={selectedItem.imageUrl}
              alt={selectedItem.title}
              className="h-44 w-full rounded-xl border border-[#E5DDD0] object-cover"
            />
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              {selectedItem.chapter}
            </p>
            <p className="text-sm leading-relaxed text-slate-700">
              {selectedItem.details}
            </p>
            <div className="flex justify-end pt-2">
              <Button variant="primary" size="sm" onClick={() => setSelectedItem(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default BookFlipDemoPage;
