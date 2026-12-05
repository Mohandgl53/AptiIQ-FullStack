import type { ReactNode } from 'react';

type ContentBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'unordered'; items: string[] }
  | { type: 'ordered'; items: string[] };

const renderInline = (text: string): ReactNode[] => {
  const pieces = text.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);

  return pieces.filter(Boolean).map((piece, index) => {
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
      blocks.push({ type: 'heading', level: heading[1].length === 1 ? 2 : 3, text: heading[2] });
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

export const LessonContent = ({ content, title }: { content: string; title?: string }) => (
  <div className="space-y-4 text-[15px] leading-7 text-slate-700 sm:text-base">
    {parseBlocks(content, title).map((block, index) => {
      if (block.type === 'heading') {
        const Heading = block.level === 2 ? 'h2' : 'h3';
        return <Heading key={index} className="!mb-0 !mt-5 !h-auto !border-0 !p-0 font-semibold text-slate-900">{renderInline(block.text)}</Heading>;
      }
      if (block.type === 'unordered' || block.type === 'ordered') {
        const List = block.type === 'unordered' ? 'ul' : 'ol';
        return (
          <List key={index} className={`!my-0 space-y-2 pl-6 ${block.type === 'unordered' ? 'list-disc' : 'list-decimal'}`}>
            {block.items.map((item, itemIndex) => <li key={itemIndex} className="!pl-1">{renderInline(item)}</li>)}
          </List>
        );
      }
      return <p key={index} className="!my-0">{renderInline(block.text)}</p>;
    })}
  </div>
);
