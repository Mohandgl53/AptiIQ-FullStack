import type { ReactNode } from 'react';

const MATH_VARS = new Set([
  'CP', 'SP', 'MP', 'SI', 'CI', 'PV', 'FV', 'PRT',
  'P', 'R', 'T', 'A', 'I', 'N', 'W', 'w', 'x', 'y',
  'l', 'p', 'm', 'r', 'd', 'd1', 'd2', 'S', 'C',
]);

function isMathSide(side: string): boolean {
  const s = side.trim();
  if (!s) return false;
  if (/\d/.test(s)) return true;
  if (/[+\-×*/^%()=]/.test(s)) return true;
  if (MATH_VARS.has(s)) return true;
  return /^(?:Part|Base|Original|New|Profit|Loss|Discount|Total|Gain|Amount|Principal|Interest)$/i.test(s);
}

function normalizeMathOperators(text: string): string {
  return text
    // Replace * used for multiplication with ×
    .replace(/\s*\*\s*/g, ' × ')
    // Replace standalone lowercase 'x' between numbers/closing-paren and numbers/opening-paren with ×
    .replace(/([\d)%])\s+x\s+(?=[\d(A-Za-z])/g, '$1 × ')
    .replace(/([A-Za-z])\s+x\s+(?=[\d(])/g, '$1 × ')
    .replace(/\s*<=\s*/g, ' ≤ ')
    .replace(/\s*>=\s*/g, ' ≥ ');
}

function renderStackedFraction(num: string, den: string, key: string | number): ReactNode {
  const cleanNum = num.startsWith('(') && num.endsWith(')') ? num.slice(1, -1).trim() : num.trim();
  const cleanDen = den.startsWith('(') && den.endsWith(')') ? den.slice(1, -1).trim() : den.trim();
  return (
    <span
      key={key}
      className="mx-1 inline-flex flex-col items-center align-middle leading-[1.05] text-[0.9em]"
    >
      <span className="border-b border-current px-1 pb-0.5 font-semibold">{cleanNum}</span>
      <span className="px-1 pt-0.5 font-semibold">{cleanDen}</span>
    </span>
  );
}

/**
 * Renders inline math expressions visually:
 * - Converts `a/b` and `(expr1)/(expr2)` fractions into stacked vertical fractions with a horizontal bar
 * - Replaces `*` (and multiplication `x`) with `×`
 */
function renderMathText(text: string, keyPrefix = 'm'): ReactNode[] {
  const normalized = normalizeMathOperators(text);
  // Match parenthesized or token fractions: (A)/(B), 7/16, SP/CP, PRT/100, etc.
  const fracRegex = /(\([^()]+\)|[A-Za-z0-9.,²³]+)\s*\/\s*(\([^()]+\)|[A-Za-z0-9.,²³]+)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fracRegex.exec(normalized)) !== null) {
    const [full, num, den] = match;
    if (!isMathSide(num) && !isMathSide(den)) {
      continue;
    }
    if (match.index > lastIndex) {
      nodes.push(normalized.slice(lastIndex, match.index));
    }
    nodes.push(renderStackedFraction(num, den, `${keyPrefix}-${match.index}`));
    lastIndex = match.index + full.length;
  }

  if (lastIndex < normalized.length) {
    nodes.push(normalized.slice(lastIndex));
  }

  return nodes.length ? nodes : [normalized];
}

export const MathText = ({ text }: { text: string }) => <>{renderMathText(text)}</>;
