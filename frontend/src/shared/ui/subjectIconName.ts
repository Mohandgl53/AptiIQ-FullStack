export function subjectIconName(subjectName: string): string {
  const name = subjectName.toLowerCase();
  if (name.includes('math') || name.includes('quantitative')) return 'calculator';
  if (name.includes('logic') || name.includes('reasoning')) return 'brain';
  if (name.includes('verbal') || name.includes('language')) return 'book-check';
  if (name.includes('data') || name.includes('interpretation')) return 'chart-bars';
  return 'book';
}
