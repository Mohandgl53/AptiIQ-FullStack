import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';

type ContentBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'unordered'; items: string[] }
  | { type: 'ordered'; items: string[] };

const renderInline = (text: string): ReactNode[] => {
  const pieces = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);

  return pieces.filter(Boolean).map((piece, index) => {
    const link = piece.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (link) {
      return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900">{link[1]}</a>;
    }
    if ((piece.startsWith('**') && piece.endsWith('**')) || (piece.startsWith('__') && piece.endsWith('__'))) {
      return <strong key={index}>{piece.slice(2, -2)}</strong>;
    }
    if (piece.startsWith('`') && piece.endsWith('`')) {
      return <code key={index} className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] text-violet-800">{piece.slice(1, -1)}</code>;
    }
    if ((piece.startsWith('*') && piece.endsWith('*')) || (piece.startsWith('_') && piece.endsWith('_'))) {
      return <em key={index}>{piece.slice(1, -1)}</em>;
    }
    return piece;
  });
};

function parseBlocks(content: string, title?: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let paragraph: string[] = [];
  let list: { type: 'unordered' | 'ordered'; items: string[] } | null = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const startsPage = heading[1].length <= 2 && !/^(study check|further reading)$/i.test(heading[2]);
      blocks.push({ type: 'heading', level: startsPage ? 2 : 3, text: heading[2] });
      continue;
    }

    const unordered = line.match(/^(?:[-*•])\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    const listItem = unordered?.[1] ?? ordered?.[1];
    if (listItem) {
      flushParagraph();
      const type = unordered ? 'unordered' : 'ordered';
      if (list?.type !== type) {
        flushList();
        list = { type, items: [] };
      }
      list.items.push(listItem);
      continue;
    }

    flushList();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();

  const firstContent = blocks.find((block) => block.type === 'paragraph' || block.type === 'heading');
  if (title && firstContent && firstContent.text.toLocaleLowerCase() === title.toLocaleLowerCase()) {
    blocks.splice(blocks.indexOf(firstContent), 1);
  }

  return blocks;
}

export const LessonContent = ({ content, title }: { content: string; title?: string }) => {
  const blocks = useMemo(() => parseBlocks(content, title), [content, title]);
  const pages = useMemo(() => {
    const result: { title: string; blocks: ContentBlock[] }[] = [];
    for (const block of blocks) {
      if (block.type === 'heading' && block.level === 2 && result.at(-1)?.blocks.length) {
        result.push({ title: block.text, blocks: [block] });
      } else if (!result.length) {
        result.push({ title: 'Lesson notes', blocks: [block] });
      } else {
        const current = result.at(-1)!;
        current.blocks.push(block);
        if (block.type === 'heading' && block.level === 2) current.title = block.text;
      }
    }
    return result.length ? result : [{ title: 'Lesson notes', blocks: [] }];
  }, [blocks]);
  const [pageIndex, setPageIndex] = useState(0);
  // Clamp to the current page count so switching lessons never leaves us past the end.
  const safePageIndex = Math.min(pageIndex, pages.length - 1);
  const currentPage = pages[safePageIndex] ?? pages[0];

  const renderBlock = (block: ContentBlock, index: number) => {
      if (block.type === 'heading') {
        const Heading = block.level === 2 ? 'h2' : 'h3';
        return <Heading key={index} className={block.level === 2 ? 'mb-4 mt-0 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl' : 'mb-2 mt-5 text-lg font-semibold text-slate-800'}>{renderInline(block.text)}</Heading>;
      }
      if (block.type === 'unordered' || block.type === 'ordered') {
        const List = block.type === 'unordered' ? 'ul' : 'ol';
        return (
          <List key={index} className={`my-3 space-y-2 pl-6 leading-7 ${block.type === 'unordered' ? 'list-disc' : 'list-decimal'}`}>
            {block.items.map((item, itemIndex) => <li key={itemIndex} className="pl-1">{renderInline(item)}</li>)}
          </List>
        );
      }
      return <p key={index} className="my-3 leading-7 text-slate-700 sm:leading-8">{renderInline(block.text)}</p>;
  };

  return (
    <div>
      <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 font-semibold text-slate-700"><BookOpen size={17} className="text-indigo-600" /> Study pages</span>
          <span className="tabular-nums text-slate-500">Page {safePageIndex + 1} of {pages.length}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-label="Lesson reading progress" aria-valuemin={1} aria-valuemax={pages.length} aria-valuenow={safePageIndex + 1}>
          <div className="h-full rounded-full bg-indigo-600 transition-[width] duration-300" style={{ width: `${((safePageIndex + 1) / pages.length) * 100}%` }} />
        </div>
        <p className="mt-2 truncate text-sm font-medium text-indigo-800" aria-live="polite">{currentPage.title}</p>
      </div>

      <article className="min-h-[18rem] space-y-4 text-[15px] leading-7 text-slate-700 sm:text-base" aria-live="polite" aria-label={`Study page ${safePageIndex + 1}: ${currentPage.title}`}>
        {currentPage.blocks.map(renderBlock)}
      </article>

      <nav className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5" aria-label="Lesson page navigation">
        <button type="button" onClick={() => setPageIndex((page) => Math.max(0, page - 1))} disabled={safePageIndex === 0} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45">
          <ArrowLeft size={17} /> Previous
        </button>
        <span className="hidden max-w-[40%] truncate text-center text-sm text-slate-500 sm:block">{currentPage.title}</span>
        <button type="button" onClick={() => setPageIndex((page) => Math.min(pages.length - 1, page + 1))} disabled={safePageIndex === pages.length - 1} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-45">
          Next <ArrowRight size={17} />
        </button>
      </nav>
    </div>
  );
};
