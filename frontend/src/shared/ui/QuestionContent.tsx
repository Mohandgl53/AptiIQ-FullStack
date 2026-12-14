import { MathText } from './MathText';

// Options and question stems are plain text in the database. Figure-based
// questions store their visual as an image URL (regular link or data URI) in
// the same field, so render those as images instead of raw URLs.
const IMAGE_PATTERN = /^(https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg)(?:\?\S*)?|data:image\/[a-z0-9.+-]+;base64,\S+)$/i;

const isImageContent = (text: string): boolean => IMAGE_PATTERN.test(text.trim());

export function QuestionContent({ text, className = '' }: { text: string; className?: string }) {
  if (isImageContent(text)) {
    return (
      <img
        src={text.trim()}
        alt="Question figure"
        loading="lazy"
        className={`max-h-56 w-auto rounded-lg border border-slate-200 bg-white object-contain ${className}`.trim()}
      />
    );
  }
  if (!text.trim()) {
    return <span className="text-xs italic text-slate-400">Figure not available</span>;
  }
  return <MathText text={text} />;
}
