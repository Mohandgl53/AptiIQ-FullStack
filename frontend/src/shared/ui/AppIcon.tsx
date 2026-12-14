import type { SVGProps } from 'react';
import {
  Activity, Award, Bell, BookOpenCheck, BookOpenText, Brain, BrainCircuit, Building2,
  Calculator, CalendarDays, ChartNoAxesColumnDecreasing, ChartNoAxesColumnIncreasing,
  ChartNoAxesCombined, ChartPie, ChartSpline, Check, CircleCheck, CircleHelp, CircleX,
  ClipboardList, Clock3, Coins, Copy, Crown, FileText, Flame, FolderOpen, Gift,
  Globe2, GraduationCap, Gauge, Image, LaptopMinimal, LayoutDashboard, Lightbulb, ListOrdered,
  Link, LockKeyhole, LogOut, Map, MapPin, Medal, Megaphone, NotebookPen, Paperclip,
  RefreshCw, Rocket, School, Search, ShieldAlert, Sparkles, Target, Trash2, Trophy,
  TrendingUp, UserRound, UsersRound, Video,
  type LucideIcon,
} from 'lucide-react';

type IconName =
  | 'activity' | 'award' | 'bell' | 'book-check' | 'book' | 'brain' | 'brain-circuit' | 'building'
  | 'calculator' | 'calendar' | 'chart-down' | 'chart-bars' | 'chart-combined' | 'chart-pie' | 'chart-spline'
  | 'check' | 'circle-check' | 'help' | 'circle-x' | 'clipboard' | 'clock' | 'coins' | 'copy' | 'crown'
  | 'file' | 'flame' | 'folder' | 'gift' | 'globe' | 'graduation' | 'gauge' | 'image' | 'laptop'
  | 'dashboard' | 'leaderboard' | 'lightbulb' | 'link' | 'lock' | 'logout' | 'map' | 'pin' | 'medal' | 'megaphone'
  | 'notes' | 'paperclip' | 'refresh' | 'rocket' | 'school' | 'search' | 'shield' | 'sparkles'
  | 'target' | 'trash' | 'trophy' | 'trending-up' | 'user' | 'users' | 'video';

const icons: Record<IconName, LucideIcon> = {
  activity: Activity, award: Award, bell: Bell, 'book-check': BookOpenCheck, book: BookOpenText,
  brain: Brain, 'brain-circuit': BrainCircuit, building: Building2, calculator: Calculator,
  calendar: CalendarDays, 'chart-down': ChartNoAxesColumnDecreasing, 'chart-bars': ChartNoAxesColumnIncreasing,
  'chart-combined': ChartNoAxesCombined, 'chart-pie': ChartPie, 'chart-spline': ChartSpline,
  check: Check, 'circle-check': CircleCheck, help: CircleHelp, 'circle-x': CircleX, clipboard: ClipboardList,
  clock: Clock3, coins: Coins, copy: Copy, crown: Crown, file: FileText, flame: Flame, folder: FolderOpen,
  gift: Gift, globe: Globe2, graduation: GraduationCap, gauge: Gauge, image: Image, laptop: LaptopMinimal,
  dashboard: LayoutDashboard, leaderboard: ListOrdered, lightbulb: Lightbulb, link: Link, lock: LockKeyhole, logout: LogOut,
  map: Map, pin: MapPin, medal: Medal, megaphone: Megaphone, notes: NotebookPen, paperclip: Paperclip,
  refresh: RefreshCw, rocket: Rocket, school: School, search: Search, shield: ShieldAlert, sparkles: Sparkles,
  target: Target, trash: Trash2, trophy: Trophy, 'trending-up': TrendingUp, user: UserRound, users: UsersRound, video: Video,
};

// Legacy API data and stored badges still contain emoji keys; render them as Lucide SVGs.
const legacyGlyphs: Record<string, IconName> = {
  '📝': 'file', '📚': 'book', '📖': 'book', '📃': 'file', '📄': 'file', '📑': 'file',
  '🏆': 'trophy', '🏅': 'medal', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal', '🎖': 'award',
  '🎓': 'graduation', '👥': 'users', '👤': 'user', '👨': 'graduation', '👩': 'graduation',
  '🏫': 'school', '🏢': 'building', '📊': 'chart-bars', '📈': 'chart-combined', '📉': 'chart-down',
  '🎯': 'target', '💡': 'lightbulb', '🔔': 'bell', '📅': 'calendar', '📋': 'clipboard',
  '📢': 'megaphone', '🔗': 'link', '🎥': 'video', '📺': 'video', '🎬': 'video',
  '📁': 'folder', '📂': 'folder', '📦': 'building', '📎': 'paperclip', '🗑': 'trash',
  '🔒': 'lock', '🔐': 'lock', '🔑': 'lock', '🛡': 'shield', '🚫': 'shield', '🛑': 'shield',
  '🔍': 'search', '🌍': 'globe', '🗺': 'map', '💻': 'laptop', '🖥': 'laptop', '🖱': 'laptop',
  '🔥': 'flame', '🌟': 'award', '⭐': 'award', '💪': 'award', '💯': 'target',
  '✅': 'circle-check', '✓': 'circle-check', '👍': 'circle-check', '❌': 'circle-x', '✕': 'circle-x',
  '🔴': 'circle-x', '🟢': 'circle-check', '📌': 'pin', '📍': 'pin', '🚀': 'rocket',
  '💰': 'coins', '🎁': 'gift', '🧮': 'calculator', '📐': 'calculator', '👑': 'crown', '🔄': 'refresh',
  '🚩': 'map', '📭': 'file', '📧': 'file', '📤': 'rocket', '🗜': 'file', '🪟': 'laptop',
  '🍎': 'award', '😕': 'help', '🎉': 'sparkles', '🎨': 'sparkles', '🧩': 'brain', '🧪': 'clipboard',
  '💼': 'building', '🏠': 'school', '⚡': 'sparkles', '✏': 'notes', '➕': 'calculator', '➖': 'calculator',
  '✖': 'calculator', '➗': 'calculator', '🇮': 'globe', '∑': 'calculator', '√': 'calculator', 'π': 'calculator',
  '🖼': 'image', '⚠': 'shield', '⛔': 'shield', '🚪': 'logout', '☁': 'globe', '🔷': 'sparkles',
  '✨': 'sparkles', '❓': 'help', '⏱': 'clock', '⏰': 'clock', '⏳': 'clock', '🕒': 'clock', '✍': 'notes', '⬇': 'file', '★': 'award',
  '↗': 'trending-up', '👨‍🏫': 'graduation', '👩‍🏫': 'graduation', '🧑‍🏫': 'graduation', '👨‍💻': 'laptop', '👩‍💻': 'laptop', '👋': 'sparkles',
};

const iconColors: Record<IconName, string> = {
  activity: 'text-teal-600', award: 'text-amber-600', bell: 'text-violet-600', 'book-check': 'text-sky-700',
  book: 'text-sky-700', brain: 'text-violet-700', 'brain-circuit': 'text-violet-700', building: 'text-indigo-600',
  calculator: 'text-sky-700', calendar: 'text-blue-600', 'chart-down': 'text-orange-600', 'chart-bars': 'text-teal-700',
  'chart-combined': 'text-teal-700', 'chart-pie': 'text-emerald-700', 'chart-spline': 'text-cyan-700',
  check: 'text-emerald-600', 'circle-check': 'text-emerald-600', help: 'text-slate-500', 'circle-x': 'text-rose-600',
  clipboard: 'text-blue-600', clock: 'text-slate-600', coins: 'text-emerald-700', copy: 'text-sky-700', crown: 'text-amber-600',
  file: 'text-blue-600', flame: 'text-orange-600', folder: 'text-amber-600', gift: 'text-fuchsia-600', globe: 'text-cyan-700',
  graduation: 'text-indigo-700', gauge: 'text-cyan-700', image: 'text-cyan-700', laptop: 'text-indigo-600',
  dashboard: 'text-indigo-700', leaderboard: 'text-violet-700', lightbulb: 'text-amber-500', link: 'text-cyan-700', lock: 'text-slate-600', logout: 'text-slate-600',
  map: 'text-cyan-700', pin: 'text-rose-600', medal: 'text-amber-600', megaphone: 'text-violet-600', notes: 'text-blue-600',
  paperclip: 'text-slate-500', refresh: 'text-cyan-700', rocket: 'text-violet-600', school: 'text-blue-700', search: 'text-slate-600',
  shield: 'text-orange-600', sparkles: 'text-violet-600', target: 'text-rose-600', trash: 'text-rose-600', trophy: 'text-amber-600',
  'trending-up': 'text-emerald-700', user: 'text-indigo-600', users: 'text-indigo-600', video: 'text-rose-600',
};

export function AppIcon({ glyph, size = '1em', className, style, ...props }: SVGProps<SVGSVGElement> & { glyph: string; size?: number | string }) {
  const normalized = glyph.replace(/\uFE0F/g, '');
  const name = (normalized in icons ? normalized : legacyGlyphs[normalized] ?? legacyGlyphs[glyph]) ?? 'help';
  const Icon = icons[name];
  return <Icon aria-hidden="true" focusable="false" size={size} strokeWidth={1.8} className={`aptiq-icon inline-block shrink-0 ${className ?? ''} ${iconColors[name]}`.trim()} style={{ ...style, verticalAlign: '-0.12em' }} {...props} />;
}
