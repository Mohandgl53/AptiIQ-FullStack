import type { ReactNode } from 'react';
import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Lightbulb,
  ListChecks,
  Search,
  Sparkles,
  Table2,
  Target,
  Zap,
} from 'lucide-react';
import { MathText } from '../../../shared/ui/MathText';

type ListItem = { text: string; children: ListBlock[] };
type ListBlock = { ordered: boolean; items: ListItem[] };

type ContentBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | ({ type: 'list' } & ListBlock)
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'formula'; title: string; rows: { label: string; value: string }[] };

interface FlipBookHandle {
  pageFlip: () => {
    flipNext: (corner?: 'top' | 'bottom') => void;
    flipPrev: (corner?: 'top' | 'bottom') => void;
    flip: (page: number, corner?: 'top' | 'bottom') => void;
    turnToPage: (page: number) => void;
  };
}

const renderInline = (text: string): ReactNode[] => {
  const pieces = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);

  return pieces.filter(Boolean).map((piece, index) => {
    const link = piece.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (link) {
      return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="font-medium text-indigo-700 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-900">{link[1]}</a>;
    }
    if ((piece.startsWith('**') && piece.endsWith('**')) || (piece.startsWith('__') && piece.endsWith('__'))) {
      return <strong key={index} className="font-semibold text-indigo-900">{piece.slice(2, -2)}</strong>;
    }
    if (piece.startsWith('`') && piece.endsWith('`')) {
      return (
        <span key={index} className="inline-flex flex-wrap items-center rounded-md border border-indigo-200/80 bg-indigo-50/70 px-1.5 py-0.5 text-[0.95em] font-medium text-indigo-950">
          <MathText text={piece.slice(1, -1)} />
        </span>
      );
    }
    if ((piece.startsWith('*') && piece.endsWith('*')) || (piece.startsWith('_') && piece.endsWith('_'))) {
      return <em key={index}><MathText text={piece.slice(1, -1)} /></em>;
    }
    return <span key={index}><MathText text={piece} /></span>;
  });
};

const parseTableRow = (line: string): string[] =>
  line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

const isTableSeparator = (line: string): boolean =>
  /^\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());

function parseBlocks(content: string, title?: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  let paragraph: string[] = [];
  // Lists are nested by indentation: each entry is one open list level.
  let listStack: { indent: number; ordered: boolean; items: ListItem[] }[] = [];
  const lines = content.split(/\r?\n/);

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };
  const flushList = () => {
    if (listStack.length) {
      const root = listStack[0];
      blocks.push({ type: 'list', ordered: root.ordered, items: root.items });
    }
    listStack = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      // Keep a list open across blank lines when the next content is still a list
      // item; authored lessons often put one blank line between bullets.
      const next = lines.slice(i + 1).find((candidate) => candidate.trim());
      const nextIsListItem = next ? /^(?:[-*•]|\d+[.)])\s+/.test(next.trim()) : false;
      if (!nextIsListItem) flushList();
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const startsPage = heading[1].length <= 2 && !/^(study check|further reading)$/i.test(heading[2]);
      blocks.push({ type: 'heading', level: startsPage ? 2 : 3, text: heading[2] });
      continue;
    }

    if (line.startsWith(':::formula')) {
      flushParagraph();
      flushList();
      const title = line.replace(/^:::formula\s*/, '').trim();
      const rows: { label: string; value: string }[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== ':::') {
        const row = lines[i].trim();
        const divider = row.indexOf(':');
        if (divider > 0) {
          rows.push({ label: row.slice(0, divider).trim(), value: row.slice(divider + 1).trim() });
        }
        i++;
      }
      blocks.push({ type: 'formula', title, rows });
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      flushParagraph();
      flushList();
      const headers = parseTableRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseTableRow(lines[i].trim()));
        i++;
      }
      i--;
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const quote = line.match(/^>\s*(.+)$/);
    if (quote) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'blockquote', text: quote[1] });
      continue;
    }

    // Numbered subsections from the source documents ("2.1 Factors",
    // "2. Foundation concepts", "3.2 Prime factorisation") are real headings,
    // not list items, so give them heading treatment.
    const subHeading =
      line.match(/^(\d+\.\d+)\s+([A-Z][^.!?:]{1,88})$/) ||
      line.match(
        /^(\d+)\.\s+(Foundation|Core concepts?|Concept|Vocabulary|Introduction|Overview|Summary|Revision|Basic|Types|Properties|Rules|Methods|Key)\b[^.!?:]{0,60}$/i
      );
    if (subHeading && !/^Step\b/i.test(line)) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'heading', level: 3, text: line });
      continue;
    }

    const unordered = line.match(/^(?:[-*•])\s+(.+)$/);
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const indent = raw.length - raw.trimStart().length;
      const orderedFlag = Boolean(ordered);
      const text = (unordered?.[1] ?? ordered?.[1] ?? '').trim();

      while (listStack.length && listStack[listStack.length - 1].indent > indent) listStack.pop();
      const top = listStack[listStack.length - 1];

      if (!top) {
        listStack.push({ indent, ordered: orderedFlag, items: [{ text, children: [] }] });
      } else if (top.indent === indent && top.ordered === orderedFlag) {
        top.items.push({ text, children: [] });
      } else if (top.indent === indent) {
        // Same level but the marker type changed: finish this list and start another.
        flushList();
        listStack.push({ indent, ordered: orderedFlag, items: [{ text, children: [] }] });
      } else {
        const parent = top.items[top.items.length - 1];
        const child: ListBlock = { ordered: orderedFlag, items: [{ text, children: [] }] };
        parent.children.push(child);
        listStack.push({ indent, ordered: orderedFlag, items: child.items });
      }
      continue;
    }

    flushList();
    if (/^\*\*(?:Pattern\s+\d+|Recognition cue|Method|Core model|Question|Solution and reasoning|Self-check routine):/.test(line)) {
      flushParagraph();
    }
    // Imported lessons put each labelled line (Given / Why / Step / Answer / Check /
    // Exam takeaway) on its own line. Keep them as separate blocks so the reader can
    // give each one a distinct, readable treatment instead of a wall of text.
    if (/^\*\*[^*]+(?::|\.)\*\*/.test(line)) {
      flushParagraph();
      blocks.push({ type: 'paragraph', text: line });
      continue;
    }
    paragraph.push(line);
  }

  flushParagraph();
  flushList();

  const firstContent = blocks.find((block) => block.type === 'paragraph' || block.type === 'heading');
  if (title && firstContent && 'text' in firstContent && firstContent.text.toLocaleLowerCase() === title.toLocaleLowerCase()) {
    blocks.splice(blocks.indexOf(firstContent), 1);
  }

  return blocks;
}

type PageTheme = {
  badge: string;
  surface: string;
  badgeStyle: string;
  Icon: typeof BookOpen;
};

function getPageTheme(pageTitle: string): PageTheme {
  const lower = pageTitle.toLowerCase();
  if (lower.includes('worked') && lower.includes('example')) {
    return {
      badge: 'Worked Example',
      surface: 'border-sky-200/80 bg-gradient-to-br from-sky-50/60 via-[#FFFDF9] to-indigo-50/40',
      badgeStyle: 'bg-sky-100 text-sky-900 border-sky-200',
      Icon: Target,
    };
  }
  if (lower.startsWith('pattern') || lower.includes('pattern ')) {
    return {
      badge: 'Pattern',
      surface: 'border-violet-200/80 bg-gradient-to-br from-violet-50/50 via-[#FFFDF9] to-sky-50/30',
      badgeStyle: 'bg-violet-100 text-violet-900 border-violet-200',
      Icon: Layers,
    };
  }
  if (lower.includes('reference')) {
    return {
      badge: 'Reference',
      surface: 'border-slate-200/90 bg-gradient-to-br from-slate-50/70 via-[#FFFDF9] to-slate-50/40',
      badgeStyle: 'bg-slate-100 text-slate-800 border-slate-200',
      Icon: Table2,
    };
  }
  if (lower.includes('revision') || lower.includes('checklist')) {
    return {
      badge: 'Revision',
      surface: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/55 via-[#FFFDF9] to-teal-50/35',
      badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      Icon: ListChecks,
    };
  }
  if (lower.includes('method') || lower.includes('shortcut') || lower.includes('mistake')) {
    return {
      badge: 'Methods & Traps',
      surface: 'border-amber-200/80 bg-gradient-to-br from-amber-50/65 via-[#FFFDF9] to-orange-50/35',
      badgeStyle: 'bg-amber-100 text-amber-900 border-amber-200',
      Icon: Lightbulb,
    };
  }
  if (lower.includes('knowledge check') || lower.includes('drill') || lower.includes('practice')) {
    return {
      badge: 'Self-Check',
      surface: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-[#FFFDF9] to-teal-50/35',
      badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-200',
      Icon: CheckCircle2,
    };
  }
  return {
    badge: 'Concept',
    surface: 'border-indigo-200/70 bg-gradient-to-br from-indigo-50/45 via-[#FFFDF9] to-amber-50/35',
    badgeStyle: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    Icon: Sparkles,
  };
}

const splitSentences = (text: string): string[] =>
  text
    .split(/(?<=[.!?])\s+(?=[A-Z₹(“"'])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

const renderBlock = (block: ContentBlock, index: number) => {
  if (block.type === 'heading') {
    const Heading = block.level === 2 ? 'h2' : 'h3';
    const numbered = block.level === 3 ? block.text.match(/^(\d+(?:\.\d+)?)\.?\s+(.+)$/) : null;
    if (numbered) {
      return (
        <Heading key={index} className="mb-2 mt-5 flex items-baseline gap-2 break-words text-[15px] font-bold text-indigo-950">
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-indigo-100 px-1.5 text-[11px] font-extrabold tabular-nums text-indigo-800">
            {numbered[1]}
          </span>
          <span>{renderInline(numbered[2])}</span>
        </Heading>
      );
    }
    return (
      <Heading
        key={index}
        className={
          block.level === 2
            ? 'mb-3.5 mt-0 break-words border-b border-indigo-100 pb-2 text-xl font-bold tracking-tight text-indigo-950 sm:text-2xl'
            : 'mb-2 mt-5 break-words border-t border-slate-100 pt-3 text-[12.5px] font-bold uppercase tracking-[0.08em] text-indigo-800'
        }
      >
        {block.level === 3 && (
          <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-indigo-500 align-middle" />
        )}
        {renderInline(block.text)}
      </Heading>
    );
  }
  if (block.type === 'blockquote') {
    return (
      <blockquote key={index} className="my-3.5 break-words rounded-xl border-l-4 border-amber-500 bg-amber-50/85 px-4 py-3 text-[14.5px] leading-[1.65] text-slate-800">
        {renderInline(block.text)}
      </blockquote>
    );
  }
  if (block.type === 'formula') {
    return (
      <div key={index} className="my-3 overflow-hidden rounded-xl border border-amber-300/90 bg-gradient-to-br from-amber-50 to-[#FFFDF9] shadow-2xs">
        <div className="flex items-center gap-2 border-b border-amber-200/80 bg-amber-100/75 px-3.5 py-2">
          <Lightbulb size={14} className="text-amber-700" />
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-900">Formula card</span>
        </div>
        <div className="px-3.5 py-3">
          <p className="mb-2 text-[13px] font-bold uppercase tracking-wide text-indigo-950">{block.title}</p>
          <dl className="space-y-2">
            {block.rows.map((row) => {
              const isCore = row.label.toLowerCase().startsWith('core formula');
              return (
                <div key={row.label} className="grid gap-0.5 sm:grid-cols-[116px_1fr] sm:gap-3">
                  <dt className="text-[11px] font-bold uppercase tracking-wide text-amber-800">{row.label}</dt>
                  <dd
                    className={
                      isCore
                        ? 'break-words rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1.5 text-[14.5px] font-medium leading-[1.6] text-indigo-950'
                        : 'break-words text-[14px] leading-[1.65] text-slate-800'
                    }
                  >
                    {renderInline(row.value)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    );
  }
  if (block.type === 'table') {
    return (
      <div key={index} className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-[#FFFDF9]">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs sm:text-sm">
          <thead className="bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <tr>
              {block.headers.map((h, hIdx) => (
                <th key={hIdx} className="px-3 py-2">{renderInline(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {block.rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-amber-50/30' : ''}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2">{renderInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (block.type === 'list') {
    const renderList = (listBlock: ListBlock, depth: number): ReactNode => {
      const List = listBlock.ordered ? 'ol' : 'ul';
      return (
        <List
          className={
            depth === 0
              ? `my-3 space-y-2 break-words rounded-xl border border-slate-200/80 bg-white/95 py-3 pr-4 pl-8 text-[15px] leading-[1.75] text-slate-800 ${listBlock.ordered ? 'list-decimal' : 'list-disc'}`
              : `mt-1.5 ml-1 space-y-1 border-l-2 border-slate-200/90 pl-3.5 text-[14px] leading-[1.7] text-slate-700 ${listBlock.ordered ? 'list-decimal' : 'list-disc'}`
          }
        >
          {listBlock.items.map((item, itemIndex) => (
            <li key={itemIndex} className={depth === 0 ? 'pl-1' : ''}>
              {renderInline(item.text)}
              {item.children.map((child, childIndex) => (
                <div key={childIndex}>{renderList(child, depth + 1)}</div>
              ))}
            </li>
          ))}
        </List>
      );
    };
    return <div key={index}>{renderList({ ordered: block.ordered, items: block.items }, 0)}</div>;
  }
  const trimmed = block.text.trim();
  // Steps are shown as a short working line followed by the explanation on its
  // own line(s), so a solution reads as a sequence of readable steps rather
  // than one dense sentence. Supports "Step 3.", "Step 1 - ...", "Step I to II".
  const stepMatch = trimmed.match(/^\*\*Step\s+(\d+|[IVX]+(?:\s*(?:to|\u2192)\s*[IVX]+)?)\s*(?:[.:\u2014\u2013-]\s*)?([^*]*?)\*\*\s*(.*)$/);
  if (stepMatch) {
    const stepNo = stepMatch[1].replace(/\s*to\s*/i, '\u2192');
    const working = stepMatch[2].trim();
    const explanation = stepMatch[3].trim();
    const explanationLines = explanation ? splitSentences(explanation) : [];
    return (
      <div key={index} className="my-2.5 flex gap-2.5">
        <span className="mt-0.5 flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-indigo-100 px-1 text-[10px] font-bold text-indigo-800">
          {stepNo}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          {working && (
            <p className="break-words text-[14.5px] font-semibold leading-[1.65] text-slate-900">{renderInline(working)}</p>
          )}
          {explanationLines.map((sentence, sentenceIndex) => (
            <p key={sentenceIndex} className="flex gap-1.5 break-words text-[13.5px] leading-[1.6] text-slate-600">
              {explanationLines.length > 1 && (
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-slate-300" />
              )}
              <span>{renderInline(sentence)}</span>
            </p>
          ))}
        </div>
      </div>
    );
  }

  // Old content sometimes writes field labels without bold ("Answer: East."),
  // so recognise a short whitelisted label followed by a colon as well.
  const BARE_LABELS: Record<string, string> = {
    recognise: 'Recognition clues',
    recognize: 'Recognition clues',
    'core rule': 'Core rule',
    'core formula': 'Core rule',
    rule: 'Core rule',
    'key relationship': 'Key relationship',
    'common trap': 'Common trap',
    'common traps': 'Common trap',
    'use when': 'When to use',
    'when to apply': 'When to use',
    'when it applies': 'When to use',
    symbols: 'Symbols',
    shortcut: 'Shortcut',
    answer: 'Answer',
    'final answer': 'Answer',
    verification: 'Check',
    check: 'Check',
    'exam takeaway': 'Exam takeaway',
    given: 'Given',
    'why this method': 'Why this method',
    important: 'Important',
  };
  const boldLabelled = trimmed.match(/^\*\*([^*]+?):\*\*\s*(.*)$/);
  const bareLabelled = boldLabelled ? null : trimmed.match(/^([A-Za-z][A-Za-z /&()-]{2,28}?)\s*:\s+(\S.*)$/);
  const bareLabel = bareLabelled ? BARE_LABELS[bareLabelled[1].trim().toLowerCase()] : undefined;
  const label = boldLabelled ? boldLabelled[1].trim() : bareLabel;
  const body = boldLabelled ? boldLabelled[2] : bareLabel ? bareLabelled![2] : '';
  if (label) {
    const lower = label.toLowerCase();

    if (lower.startsWith('learning objective')) {
      return (
        <div key={index} className="my-2 flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5">
          <Target size={15} className="mt-0.5 shrink-0 text-indigo-700" />
          <div className="text-[14px] leading-[1.65] text-slate-800">
            <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-indigo-800">Learning objective</span>
            {renderInline(body)}
          </div>
        </div>
      );
    }
    if (lower === 'given') {
      return (
        <div key={index} className="my-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[14.5px] leading-[1.65] text-slate-800">
          <span className="font-semibold text-sky-900">Given: </span>
          {renderInline(body)}
        </div>
      );
    }
    if (lower.startsWith('why this method')) {
      return (
        <div key={index} className="my-2 rounded-lg border-l-2 border-amber-400 bg-amber-50/45 px-3 py-2 text-[14px] leading-[1.65] text-slate-700">
          <span className="font-semibold text-amber-900">Why this method: </span>
          {renderInline(body)}
        </div>
      );
    }
    if (lower === 'answer') {
      return (
        <div key={index} className="my-2.5 flex items-start gap-2 rounded-lg border border-emerald-300/80 bg-emerald-50/80 px-3 py-2 text-[14.5px] leading-[1.65] text-slate-800">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-700" />
          <p><span className="font-bold text-emerald-900">Answer: </span>{renderInline(body)}</p>
        </div>
      );
    }
    if (lower === 'check') {
      return (
        <p key={index} className="my-1.5 pl-6 text-[13.5px] leading-[1.6] text-slate-600">
          <span className="font-semibold text-slate-700">Check: </span>
          {renderInline(body)}
        </p>
      );
    }
    if (lower.startsWith('exam takeaway')) {
      return (
        <div key={index} className="my-3 flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[14px] leading-[1.65] text-slate-800">
          <Sparkles size={14} className="mt-0.5 shrink-0 text-indigo-700" />
          <p><span className="font-bold text-indigo-900">Exam takeaway: </span>{renderInline(body)}</p>
        </div>
      );
    }
    if (lower.startsWith('prerequisite')) {
      return (
        <p key={index} className="my-1.5 flex flex-wrap items-baseline gap-1.5 text-[13px] leading-[1.6] text-slate-600">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
            Prerequisites
          </span>
          <span>{renderInline(body)}</span>
        </p>
      );
    }
    if (/^(core rule|key relationship|core formula|formula|property)$/.test(lower)) {
      return (
        <div key={index} className="my-3 overflow-hidden rounded-xl border border-indigo-300/80 bg-white/90 shadow-2xs">
          <div className="flex items-center gap-1.5 border-b border-indigo-200/70 bg-indigo-100/70 px-3 py-1.5">
            <BookOpen size={12} className="text-indigo-800" />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-indigo-900">Core rule</span>
          </div>
          <p className="px-3.5 py-2.5 text-[15px] font-medium leading-[1.7] text-indigo-950">{renderInline(body)}</p>
        </div>
      );
    }
    if (lower.startsWith('recognition')) {
      return (
        <div key={index} className="my-2.5 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/65 px-3 py-2">
          <Search size={14} className="mt-0.5 shrink-0 text-sky-700" />
          <div className="min-w-0">
            <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-sky-800">Recognition clues</span>
            <p className="text-[14px] leading-[1.6] text-slate-800">{renderInline(body)}</p>
          </div>
        </div>
      );
    }
    if (lower === 'concept') {
      return (
        <div key={index} className="my-2 flex items-start gap-2 rounded-lg bg-slate-50/85 px-3 py-2 text-[14px] leading-[1.65] text-slate-800">
          <Lightbulb size={14} className="mt-0.5 shrink-0 text-amber-600" />
          <p><span className="font-semibold text-slate-700">Concept: </span>{renderInline(body)}</p>
        </div>
      );
    }
    if (lower === 'symbols') {
      return (
        <p key={index} className="my-1.5 flex flex-wrap items-baseline gap-1.5 text-[13px] leading-[1.6] text-slate-600">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">Symbols</span>
          <span>{renderInline(body)}</span>
        </p>
      );
    }
    if (lower.startsWith('when to use')) {
      return (
        <p key={index} className="my-1.5 flex flex-wrap items-baseline gap-1.5 text-[13.5px] leading-[1.6] text-slate-700">
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
            When to use
          </span>
          <span>{renderInline(body)}</span>
        </p>
      );
    }
    if (lower.startsWith('shortcut')) {
      return (
        <div key={index} className="my-2.5 flex items-start gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 px-3 py-2">
          <Zap size={14} className="mt-0.5 shrink-0 text-amber-700" />
          <p className="text-[14px] leading-[1.6] text-slate-800"><span className="font-bold text-amber-900">Shortcut: </span>{renderInline(body)}</p>
        </div>
      );
    }
    if (/^common (trap|mistake)/.test(lower) || lower === 'trap') {
      return (
        <div key={index} className="my-2.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-700" />
          <p className="text-[14px] leading-[1.6] text-slate-800"><span className="font-bold text-rose-900">Common trap: </span>{renderInline(body)}</p>
        </div>
      );
    }
    if (lower === 'important' || lower === 'key point') {
      return (
        <div key={index} className="my-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-700" />
          <p className="text-[14px] leading-[1.6] text-slate-800"><span className="font-bold text-amber-900">{label}: </span>{renderInline(body)}</p>
        </div>
      );
    }
  }

  if (/^\*\*Pattern\s+\d+:/.test(trimmed)) {
    return (
      <div key={index} className="mt-4 mb-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2 text-[14.5px] font-semibold text-indigo-950">
        {renderInline(trimmed)}
      </div>
    );
  }
  if (trimmed.startsWith('**Core model:**') || trimmed.startsWith('**Formula:**')) {
    const formulaBody = trimmed.replace(/^\*\*(?:Core model|Formula):\*\*\s*/, '');
    const sentences = splitSentences(formulaBody);
    const formulaLead = [];
    let sentenceIndex = 0;
    while (
      sentenceIndex < sentences.length &&
      sentences[sentenceIndex].includes('=') &&
      sentences[sentenceIndex].length <= 110
    ) {
      formulaLead.push(sentences[sentenceIndex]);
      sentenceIndex++;
    }
    const explanation = sentences.slice(sentenceIndex).join(' ');
    if (!formulaLead.length) {
      return (
        <div key={index} className="my-2 rounded-lg border border-amber-200 bg-amber-50/45 px-3 py-2 text-[14px] leading-[1.65] text-slate-700">
          {renderInline(formulaBody)}
        </div>
      );
    }
    return (
      <div key={index} className="my-3 rounded-xl border border-amber-300/90 bg-gradient-to-br from-amber-50 to-orange-50/50 p-3 shadow-2xs">
        <span className="mb-1.5 inline-flex items-center gap-1 rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-950">
          Key Formula
        </span>
        <div className="rounded-lg border border-amber-200/80 bg-white px-3.5 py-2.5 text-[15px] font-medium leading-loose text-indigo-950">
          {renderInline(formulaLead.join(' '))}
        </div>
        {explanation && (
          <p className="mt-1.5 px-0.5 text-[13px] leading-[1.6] text-slate-600">{renderInline(explanation)}</p>
        )}
      </div>
    );
  }
  if (trimmed.startsWith('**Question:**')) {
    const questionBody = trimmed.replace(/^\*\*Question:\*\*\s*/, '');
    const sentences = splitSentences(questionBody);
    let splitAt = sentences.length;
    for (let i = 1; i < sentences.length; i++) {
      if (sentences[i].includes('=') && /\d/.test(sentences[i])) {
        splitAt = i;
        break;
      }
    }
    const questionText = sentences.slice(0, splitAt).join(' ');
    const working = sentences.slice(splitAt);
    return (
      <div key={index} className="my-2.5 space-y-1.5">
        <div className="rounded-xl border border-sky-200/80 bg-sky-50/75 px-3.5 py-2.5 text-[14.5px] font-medium leading-[1.65] text-slate-900">
          <span className="mb-0.5 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-sky-800">Question</span>
          {renderInline(questionText)}
        </div>
        {working.map((sentence, workingIndex) => (
          <div key={workingIndex} className="flex gap-2.5 pl-1">
            <span className="mt-0.5 flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-indigo-100 px-1 text-[10px] font-bold text-indigo-800">
              {workingIndex + 1}
            </span>
            <p className="min-w-0 flex-1 break-words text-[14px] leading-[1.65] text-slate-800">{renderInline(sentence)}</p>
          </div>
        ))}
      </div>
    );
  }
  if (trimmed.startsWith('**Solution and reasoning:**')) {
    const solutionBody = trimmed.replace(/^\*\*Solution and reasoning:\*\*\s*/, '');
    const sentences = splitSentences(solutionBody);
    return (
      <div key={index} className="my-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/65 px-3.5 py-2.5">
        <span className="mb-1 block text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-800">Solution and reasoning</span>
        <div className="space-y-1.5">
          {sentences.map((sentence, sentenceIndex) => (
            <p key={sentenceIndex} className="flex gap-2 break-words text-[14px] leading-[1.65] text-slate-800">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span>{renderInline(sentence)}</span>
            </p>
          ))}
        </div>
      </div>
    );
  }
  // Vocabulary and reference rows ("Prime number — An integer greater than 1…")
  // read as term/definition pairs instead of loose sentences.
  const definition = trimmed.match(/^([A-Z][^—–:|]{1,48}?)\s*[—–]\s+(.{8,})$/);
  if (definition && definition[1].split(/\s+/).length <= 5 && !/[.!?]$/.test(definition[1])) {
    return (
      <div key={index} className="my-1.5 grid gap-0.5 rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2 sm:grid-cols-[minmax(110px,210px)_1fr] sm:gap-3">
        <span className="text-[13px] font-bold text-indigo-900">{renderInline(definition[1])}</span>
        <span className="break-words text-[14px] leading-[1.6] text-slate-700">{renderInline(definition[2])}</span>
      </div>
    );
  }
  return <p key={index} className="my-2.5 break-words text-[15.5px] leading-[1.8] text-slate-800">{renderInline(block.text)}</p>;
};

const StudyBookPage = forwardRef<
  HTMLDivElement,
  {
    page: { title: string; blocks: ContentBlock[] };
    index: number;
    total: number;
    pageHeight: number;
    scrollable?: boolean;
  }
>(({ page, index, total, pageHeight, scrollable = true }, ref) => {
  const theme = getPageTheme(page.title);
  const ThemeIcon = theme.Icon;
  const isLeftPage = index % 2 === 0;

  return (
    <div ref={ref} className="h-full w-full">
      <div
        style={{ height: pageHeight, maxHeight: pageHeight }}
        className={`relative flex w-full flex-col overflow-hidden border bg-[#FFFDF9] p-5 sm:p-6 ${scrollable ? '' : 'rounded-2xl shadow-sm'} ${theme.surface}`}
      >
        {/* Inner spine shadow */}
        {scrollable && (
          <div
            className={`pointer-events-none absolute inset-y-0 w-5 ${
              isLeftPage
                ? 'right-0 bg-gradient-to-l from-black/[0.06] to-transparent'
                : 'left-0 bg-gradient-to-r from-black/[0.06] to-transparent'
            }`}
          />
        )}

        <div className="relative z-10 mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-[#E5DDD0] pb-2.5">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${theme.badgeStyle}`}>
            <ThemeIcon size={12} /> {theme.badge}
          </span>
          <span className="font-mono text-[11px] font-semibold text-slate-600">
            Page {index + 1} / {total}
          </span>
        </div>

        <div
          style={{ touchAction: 'pan-y' }}
          className={`relative z-20 min-h-0 flex-1 ${scrollable ? 'aqbook-scroll overscroll-contain overflow-y-auto pr-2.5' : ''}`}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
        >
          {page.blocks.map(renderBlock)}
        </div>

        <div className="relative z-10 mt-3 flex shrink-0 items-center justify-between border-t border-[#E5DDD0] pt-2 text-[11px] text-slate-500">
          <span className="truncate font-medium">{page.title}</span>
          <span className="shrink-0">{scrollable ? 'Scroll inside page · Drag corner to flip' : 'Single-page reading view'}</span>
        </div>
      </div>
    </div>
  );
});
StudyBookPage.displayName = 'StudyBookPage';

type LessonPage = { title: string; blocks: ContentBlock[]; sections?: string[] };

const MIN_PAGE_WEIGHT = 1100;

function estimateBlockWeight(block: ContentBlock): number {
  if (block.type === 'heading') return (block.level === 2 ? 75 : 55) + block.text.length;
  if (block.type === 'paragraph') return 35 + block.text.length;
  if (block.type === 'blockquote') return 65 + block.text.length;
  if (block.type === 'table') return 80 + (block.rows.length + 1) * 55;
  if (block.type === 'formula') {
    return 120 + block.rows.reduce((sum, row) => sum + 40 + row.value.length, 0);
  }
  const weighItems = (items: ListItem[]): number =>
    items.reduce(
      (sum, item) =>
        sum + 35 + item.text.length + item.children.reduce((childSum, child) => childSum + weighItems(child.items), 0),
      45
    );
  return weighItems(block.items);
}

function estimatePageWeight(blocks: ContentBlock[]): number {
  return blocks.reduce((sum, block) => sum + estimateBlockWeight(block), 0);
}

function demoteLeadingHeading(blocks: ContentBlock[]): ContentBlock[] {
  return blocks.map((block, idx) =>
    idx === 0 && block.type === 'heading' && block.level === 2
      ? { ...block, level: 3 }
      : block
  );
}

const pageSections = (page: LessonPage): string[] => page.sections ?? [page.title];

function mergePages(first: LessonPage, second: LessonPage): LessonPage {
  return {
    title: first.title,
    blocks: [...first.blocks, ...demoteLeadingHeading(second.blocks)],
    // Keep every merged section in the navigator even though the page shows
    // only the first title.
    sections: [...pageSections(first), ...pageSections(second)],
  };
}

function deriveSplitTitle(blocks: ContentBlock[], fallbackTitle: string): string {
  const first = blocks[0];
  if (first?.type === 'heading') return first.text;
  if (first?.type === 'paragraph') {
    const match = first.text.match(/^\*\*([^*]+)\*\*/);
    if (match) return match[1].replace(/:$/, '');
  }
  return `${fallbackTitle} (cont.)`;
}

function splitPageBalanced(page: LessonPage): [LessonPage, LessonPage] | null {
  if (page.blocks.length < 2) return null;
  let bestIdx = -1;
  let bestDiff = Infinity;
  const total = estimatePageWeight(page.blocks);
  let leftWeight = 0;

  for (let i = 1; i < page.blocks.length; i++) {
    leftWeight += estimateBlockWeight(page.blocks[i - 1]);
    const rightWeight = total - leftWeight;
    if (leftWeight < MIN_PAGE_WEIGHT || rightWeight < MIN_PAGE_WEIGHT) continue;

    const block = page.blocks[i];
    const isNaturalBoundary =
      block.type === 'heading' ||
      (block.type === 'paragraph' && /^\*\*(?:Pattern\s+\d+|Worked example\s+\d+|Core model|Method|Question):?/i.test(block.text.trim()));
    const diff = Math.abs(leftWeight - rightWeight) - (isNaturalBoundary ? 120 : 0);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return null;
  const leftBlocks = page.blocks.slice(0, bestIdx);
  const rightBlocks = page.blocks.slice(bestIdx);
  return [
    { title: page.title, blocks: leftBlocks, sections: page.sections },
    { title: deriveSplitTitle(rightBlocks, page.title), blocks: rightBlocks },
  ];
}

function paginateLessonBlocks(blocks: ContentBlock[], isTwoPage: boolean): LessonPage[] {
  const grouped: LessonPage[] = [];
  for (const block of blocks) {
    if (block.type === 'heading' && block.level === 2 && grouped.at(-1)?.blocks.length) {
      grouped.push({ title: block.text, blocks: [block] });
    } else if (!grouped.length) {
      grouped.push({ title: block.type === 'heading' ? block.text : 'Lesson notes', blocks: [block] });
    } else {
      const current = grouped.at(-1)!;
      current.blocks.push(block);
      if (block.type === 'heading' && block.level === 2) current.title = block.text;
    }
  }

  const pages = grouped.filter((p) => p.blocks.length > 0);
  if (!pages.length) return [{ title: 'Lesson notes', blocks: [] }];

  // Merge sparse pages into a neighbour so no page is left half-empty. Every
  // merged section is kept in `sections`, so the "Jump to section" navigator
  // still lists each pattern and worked example individually.
  while (pages.length > 1) {
    let lightestIdx = -1;
    let lightestWeight = MIN_PAGE_WEIGHT;
    for (let i = 0; i < pages.length; i++) {
      const w = estimatePageWeight(pages[i].blocks);
      if (w < lightestWeight) {
        lightestWeight = w;
        lightestIdx = i;
      }
    }
    if (lightestIdx === -1) break;

    if (lightestIdx === 0) {
      pages.splice(0, 2, mergePages(pages[0], pages[1]));
    } else if (lightestIdx === pages.length - 1) {
      pages.splice(lightestIdx - 1, 2, mergePages(pages[lightestIdx - 1], pages[lightestIdx]));
    } else {
      const prevWeight = estimatePageWeight(pages[lightestIdx - 1].blocks);
      const nextWeight = estimatePageWeight(pages[lightestIdx + 1].blocks);
      // Prefer attaching a short page to a Pattern above it, so the merged page
      // keeps the Pattern as its title.
      const prevIsPattern = /^pattern\s+\d+/i.test(pages[lightestIdx - 1].title.trim());
      const nextIsPattern = /^pattern\s+\d+/i.test(pages[lightestIdx + 1].title.trim());
      const mergePrev = prevIsPattern !== nextIsPattern ? prevIsPattern : prevWeight <= nextWeight;
      if (mergePrev) {
        pages.splice(lightestIdx - 1, 2, mergePages(pages[lightestIdx - 1], pages[lightestIdx]));
      } else {
        pages.splice(lightestIdx, 2, mergePages(pages[lightestIdx], pages[lightestIdx + 1]));
      }
    }
  }

  // In 2-page spread mode, keep page count even when >= 2 without adding empty/filler pages.
  if (isTwoPage && pages.length > 1 && pages.length % 2 === 1) {
    let splitTargetIdx = -1;
    let maxWeight = 0;
    let splitResult: [LessonPage, LessonPage] | null = null;

    for (let i = 0; i < pages.length; i++) {
      const w = estimatePageWeight(pages[i].blocks);
      if (w > maxWeight) {
        const candidate = splitPageBalanced(pages[i]);
        if (candidate) {
          maxWeight = w;
          splitTargetIdx = i;
          splitResult = candidate;
        }
      }
    }

    if (splitTargetIdx !== -1 && splitResult) {
      pages.splice(splitTargetIdx, 1, splitResult[0], splitResult[1]);
    } else {
      let bestPairIdx = 0;
      let bestPairWeight = Infinity;
      for (let i = 0; i < pages.length - 1; i++) {
        const combined = estimatePageWeight(pages[i].blocks) + estimatePageWeight(pages[i + 1].blocks);
        if (combined < bestPairWeight) {
          bestPairWeight = combined;
          bestPairIdx = i;
        }
      }
      pages.splice(bestPairIdx, 2, mergePages(pages[bestPairIdx], pages[bestPairIdx + 1]));
    }
  }

  return pages;
}

export const LessonContent = ({ content, title }: { content: string; title?: string }) => {
  const bookRef = useRef<FlipBookHandle | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [stageSize, setStageSize] = useState({ width: 1000, height: 0 });

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    // Debounce: the flip book remounts when its size changes, so reacting to
    // every pixel while a window is being dragged would make it flicker.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const update = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0) return;
        const width = Math.floor(rect.width);
        const height = Math.floor(rect.height);
        setStageSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      }, 150);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, []);

  const isTwoPage = viewport.width >= 1024;
  const stageWidth = stageSize.width;
  // Size the book to the space that is actually left on screen. On phones the
  // header and toolbar wrap to extra rows, so a viewport-based guess pushed the
  // Prev/Next controls below the fold; measuring the stage keeps them visible.
  const fallbackHeight = Math.max(400, viewport.height - 224);
  const bookHeight = stageSize.height > 0 ? Math.max(280, stageSize.height - 16) : fallbackHeight;
  // One-page reading uses the whole stage width (capped for readability); the
  // two-page spread splits the stage in half.
  const singlePageWidth = Math.min(Math.max(320, stageWidth - 16), 768);
  const bookPageWidth = isTwoPage ? Math.max(340, Math.floor((stageWidth - 16) / 2)) : singlePageWidth;

  const blocks = useMemo(() => {
    const parsed = parseBlocks(content, title);
    // The lesson name is the document's H1: keep it at the top of the first
    // page so the opening page never starts mid-thought.
    const first = parsed[0];
    if (title && !(first?.type === 'heading' && first.text.trim().toLowerCase() === title.trim().toLowerCase())) {
      parsed.unshift({ type: 'heading', level: 2, text: title });
    }
    return parsed;
  }, [content, title]);
  const pages = useMemo(() => paginateLessonBlocks(blocks, isTwoPage), [blocks, isTwoPage]);

  const [pageIndex, setPageIndex] = useState(0);
  const safePageIndex = Math.min(pageIndex, pages.length - 1);
  const progress = pages.length > 1 ? Math.round(((safePageIndex + 1) / pages.length) * 100) : 100;

  // Every merged section stays individually selectable, so the navigator lists
  // each pattern and worked example even when several share one book page.
  const sectionOptions = useMemo(
    () => pages.flatMap((page, idx) => pageSections(page).map((sectionTitle) => ({ title: sectionTitle, page: idx }))),
    [pages]
  );
  // A section picked by hand stays selected while its page is showing; after a
  // page flip the navigator falls back to the first section of that page.
  const [pendingSection, setPendingSection] = useState<number | null>(null);
  const firstSectionOfPage = sectionOptions.findIndex((option) => option.page === safePageIndex);
  const activeSection = Math.max(
    0,
    pendingSection !== null && sectionOptions[pendingSection]?.page === safePageIndex
      ? pendingSection
      : firstSectionOfPage
  );
  const handleSectionChange = (idx: number) => {
    setPendingSection(idx);
    handleJump(sectionOptions[idx]?.page ?? 0);
  };

  const handlePrev = () => {
    if (pages.length <= 1) return;
    if (!isTwoPage) {
      // flipPrev targets the left edge of the spread, which is off-screen in
      // portrait mode, so turn the page directly there instead.
      bookRef.current?.pageFlip()?.turnToPage(Math.max(0, safePageIndex - 1));
      return;
    }
    bookRef.current?.pageFlip()?.flipPrev('bottom');
  };

  const handleNext = () => {
    if (pages.length <= 1) return;
    if (!isTwoPage) {
      bookRef.current?.pageFlip()?.turnToPage(Math.min(pages.length - 1, safePageIndex + 1));
      return;
    }
    bookRef.current?.pageFlip()?.flipNext('bottom');
  };

  const handleJump = (target: number) => {
    const idx = Math.min(Math.max(0, target), pages.length - 1);
    setPageIndex(idx);
    if (pages.length > 1) {
      // The flip animation is reliable only for adjacent spreads, so a jump to an
      // arbitrary section turns the pages directly instead of animating through them.
      bookRef.current?.pageFlip()?.turnToPage(idx);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName))) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      {pages.length > 1 && (
        <div className="mb-2 shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen size={15} className="hidden shrink-0 text-indigo-800 sm:block" />
            <label htmlFor="lesson-section" className="sr-only">Jump to section</label>
            <select
              id="lesson-section"
              value={activeSection}
              onChange={(event) => handleSectionChange(Number(event.target.value))}
              className="h-9 min-w-0 flex-1 truncate rounded-lg border border-[#DFD5C5] bg-[#FFFDF9] px-2.5 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 sm:text-[13px]"
            >
              {sectionOptions.map((option, idx) => (
                <option key={idx} value={idx}>{`${idx + 1}. ${option.title}`}</option>
              ))}
            </select>
            <span className="shrink-0 rounded-full border border-[#E5DDD0] bg-[#FFFDF9] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-slate-600">
              {progress}%
            </span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#E5DDD0]">
            <div className="h-full rounded-full bg-indigo-600 transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      <div
        ref={stageRef}
        className="flex flex-1 min-h-0 items-center justify-center rounded-2xl border border-[#DFD5C5] bg-gradient-to-b from-[#EDE4D5] to-[#E2D6C3] p-1.5 sm:p-2 shadow-inner"
      >
        <div className="flex h-full w-full items-center justify-center">
          {pages.length === 1 ? (
            <div style={{ height: bookHeight }} className="w-full max-w-3xl overflow-hidden rounded-2xl shadow-lg">
              <StudyBookPage page={pages[0]} index={0} total={1} pageHeight={bookHeight} scrollable={true} />
            </div>
          ) : (
            <HTMLFlipBook
              key={`book-${isTwoPage ? 'two' : 'one'}-${bookPageWidth}-${bookHeight}-${pages.length}`}
              ref={bookRef}
              width={bookPageWidth}
              height={bookHeight}
              size="fixed"
              minWidth={bookPageWidth}
              maxWidth={bookPageWidth}
              minHeight={bookHeight}
              maxHeight={bookHeight}
              startPage={safePageIndex}
              drawShadow={true}
              flippingTime={650}
              usePortrait={!isTwoPage}
              startZIndex={0}
              autoSize={false}
              maxShadowOpacity={0.45}
              showCover={false}
              mobileScrollSupport={false}
              clickEventForward={true}
              useMouseEvents={true}
              swipeDistance={30}
              showPageCorners={true}
              disableFlipByClick={true}
              className="mx-auto drop-shadow-xl"
              style={{}}
              onFlip={(e: { data: number }) => setPageIndex(e.data)}
            >
              {pages.map((p, idx) => (
                <StudyBookPage key={idx} page={p} index={idx} total={pages.length} pageHeight={bookHeight} />
              ))}
            </HTMLFlipBook>
          )}
        </div>
      </div>

      {/* Compact Bottom Page Controls */}
      {pages.length > 1 && (
        <nav className="mt-2 flex shrink-0 items-center justify-center gap-3 pb-1" aria-label="Lesson page navigation">
          <button
            type="button"
            onClick={handlePrev}
            disabled={safePageIndex === 0}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-[#FFFDF9] px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:h-8 sm:px-3"
          >
            <ArrowLeft size={14} /> Prev
          </button>
          <span className="rounded-full border border-[#E5DDD0] bg-[#FFFDF9] px-3 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700">
            Page {safePageIndex + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={handleNext}
            disabled={safePageIndex >= pages.length - 1}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-indigo-700 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-45 sm:h-8 sm:px-3"
          >
            Next <ArrowRight size={14} />
          </button>
        </nav>
      )}
    </div>
  );
};
