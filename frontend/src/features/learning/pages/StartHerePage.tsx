import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Brain, Calculator, CheckCircle2, ClipboardList, Compass, Layers3 } from 'lucide-react';
import { Button } from '../../../shared/ui/Button';
import { Card } from '../../../shared/ui/Card';

const links = [
  { name: 'Quantitative Aptitude', to: '/learn/quantitative-aptitude', icon: Calculator, detail: 'Numbers, arithmetic and data interpretation' },
  { name: 'Logical Reasoning', to: '/learn/logical-reasoning', icon: Brain, detail: 'Patterns, deductions and problem solving' },
  { name: 'Verbal Ability', to: '/learn/verbal-ability', icon: BookOpen, detail: 'Grammar, vocabulary and comprehension' },
];

const StartHerePage = () => <div className="mx-auto max-w-6xl space-y-8 px-4 py-5 sm:px-6 lg:py-8">
  <Link to="/subjects" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"><ArrowLeft size={17} /> Back to Learn</Link>
  <section className="rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-6 sm:p-10">
    <p className="text-sm font-bold uppercase tracking-[.16em] text-amber-800">Your learning guide</p>
    <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight text-slate-900 sm:text-5xl">A clear path to stronger aptitude skills.</h1>
    <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">Aptitude combines numerical problem-solving, logical thinking and language skills. Learn one concept at a time, practise it, then use your progress to decide what to revisit.</p>
    <Link className="mt-6 inline-flex" to="/learn/quantitative-aptitude"><Button variant="primary" size="lg">Start with number fundamentals <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
  </section>
  <section>
    <div className="mb-4"><h2 className="text-2xl font-bold text-slate-900">Three connected skills</h2><p className="mt-1 text-slate-600">Most placement aptitude rounds draw on a combination of these areas.</p></div>
    <div className="grid gap-4 md:grid-cols-3">{links.map(({ name, to, icon: Icon, detail }) => <Link key={name} to={to}><Card hover className="h-full border border-slate-100"><span className="inline-flex rounded-xl bg-amber-50 p-3 text-amber-700"><Icon size={23} /></span><h3 className="mt-4 text-lg font-bold text-slate-900">{name}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p></Card></Link>)}</div>
  </section>
  <section className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
    <Card className="border border-slate-100"><h2 className="text-xl font-bold text-slate-900">How the learning library works</h2><div className="mt-5 grid gap-4 sm:grid-cols-3">{[{ label: 'Units', text: 'Broad areas that organise a subject.' }, { label: 'Topics', text: 'One aptitude skill within a unit.' }, { label: 'Lessons', text: 'Short explanations and worked examples.' }].map(({ label, text }, i) => <div key={label} className="rounded-xl bg-slate-50 p-4"><div className="flex items-center gap-2 font-semibold text-slate-800"><Layers3 size={17} className="text-indigo-600" />{String(i + 1).padStart(2, '0')} · {label}</div><p className="mt-2 text-sm leading-5 text-slate-600">{text}</p></div>)}</div><p className="mt-4 text-sm leading-6 text-slate-600">Follow the lessons in order, solve the practice questions, mark your progress, and return to topics you found difficult.</p></Card>
    <Card className="border border-slate-100"><h2 className="text-xl font-bold text-slate-900">Recommended learning order</h2><div className="mt-4 space-y-4">{[{ title: 'Beginner', text: 'Number fundamentals → percentages and ratios → basic series → grammar foundations' }, { title: 'Intermediate', text: 'Work, speed and data interpretation → arrangements and syllogisms → comprehension' }, { title: 'Advanced', text: 'Geometry and modern maths → complex puzzles → critical reasoning and exam-specific topics' }].map(({ title, text }) => <div key={title} className="flex gap-3"><CheckCircle2 size={19} className="mt-0.5 shrink-0 text-emerald-600" /><div><h3 className="font-semibold text-slate-800">{title}</h3><p className="text-sm leading-6 text-slate-600">{text}</p></div></div>)}</div></Card>
  </section>
  <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 sm:p-7"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex gap-3"><Compass className="mt-1 shrink-0 text-indigo-700" /><div><h2 className="text-xl font-bold text-slate-900">Learn, then practise</h2><p className="mt-1 text-sm leading-6 text-slate-600">Use the existing test area for topic practice, timed tests and revision.</p></div></div><Link to="/test"><Button variant="primary"><ClipboardList className="mr-2 h-4 w-4" />Practice &amp; Revision</Button></Link></div></section>
</div>;

export default StartHerePage;
