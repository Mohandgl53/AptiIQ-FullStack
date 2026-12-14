import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Brain, Calculator, ClipboardList, Compass, Sparkles } from 'lucide-react';
import { api } from '../../../services/api';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { SkeletonCard } from '../../../shared/ui/Skeleton';

const icons = [Calculator, Brain, BookOpen];
const tones = ['border-sky-200 bg-sky-50/70 text-sky-800', 'border-violet-200 bg-violet-50/70 text-violet-800', 'border-emerald-200 bg-emerald-50/70 text-emerald-800'];

const SubjectsPage = () => {
  const { data: domains = [], isLoading, isError } = useQuery({ queryKey: ['curriculum'], queryFn: api.curriculum.getAll });
  const inProgress = domains.find((domain) => domain.progress > 0 && domain.progress < 100);

  if (isLoading) return <div className="mx-auto max-w-6xl space-y-4 px-4 py-4"><SkeletonCard /><div className="grid gap-4 md:grid-cols-3">{[0, 1, 2].map(i => <SkeletonCard key={i} />)}</div></div>;
  return <div className="mx-auto max-w-6xl space-y-5 px-4 py-4 sm:px-6 sm:py-5">
    <header className="flex flex-col gap-3.5 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.14em] text-amber-800"><Sparkles size={15} /> AptiIQ Learn</p><h1 className="mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">Learn aptitude, one skill at a time.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">A structured syllabus for quantitative aptitude, logical reasoning and verbal ability, with clear priorities and progress tracking.</p></div>
      <Link className="shrink-0" to="/learn/start-here"><Button variant="primary">Start Here <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
    </header>

    {isError && <Card className="border border-rose-200 bg-rose-50 text-sm text-rose-800">Could not load the learning syllabus. Please refresh and try again.</Card>}
    {inProgress && <Card className="border border-indigo-100 bg-indigo-50/60 !p-3"><div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-slate-500">Continue learning</p><h2 className="mt-0.5 text-base font-bold text-slate-900">{inProgress.name} <span className="font-medium text-slate-500">· {inProgress.progress}% complete</span></h2></div><Link to={`/learn/${inProgress.key}`}><Button size="sm" variant="primary">Resume <ArrowRight className="ml-1 h-4 w-4" /></Button></Link></div></Card>}

    <section aria-labelledby="learning-domains-title"><div className="mb-3"><h2 id="learning-domains-title" className="text-xl font-bold text-slate-900 sm:text-2xl">Choose a learning domain</h2><p className="mt-1 text-sm text-slate-600">Start with core topics, then continue into next and exam-specific material. Progress reflects lessons explicitly assigned to topics.</p></div><div className="grid gap-4 md:grid-cols-3">{domains.map((domain, index) => { const Icon = icons[index % icons.length]; return <Link key={domain.id} to={`/learn/${domain.key}`}><Card hover className={`h-full border !p-4 sm:!p-5 ${tones[index % tones.length]}`}><div className="flex items-start justify-between"><span className="rounded-xl bg-white p-3 shadow-sm"><Icon size={23} /></span><span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-600">{domain.progress}% complete</span></div><h3 className="mt-3.5 text-lg font-bold text-slate-900">{domain.name}</h3><p className="mt-1.5 min-h-10 text-sm leading-5 text-slate-600">{domain.description}</p><div className="mt-3.5 flex items-center justify-between border-t border-slate-200/70 pt-3 text-sm"><span>{domain.units.length} units · {domain.topicCount} topics</span><span className="inline-flex items-center gap-1 font-semibold">Explore <ArrowRight size={14} /></span></div></Card></Link>; })}</div></section>

    <Link to="/learn/exam-paths" aria-label="Browse company-related aptitude question paths" className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"><Card hover className="border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-white !p-4 sm:!p-5"><div className="flex items-center gap-3.5"><span className="shrink-0 rounded-xl bg-white p-3 text-indigo-700 shadow-sm"><Compass size={22} /></span><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700 sm:text-xs">Company-related aptitude questions</p><h2 id="exam-prep-title" className="mt-0.5 text-lg font-bold text-slate-900 sm:text-xl">Prepare for a specific assessment</h2><p className="mt-1 text-sm leading-5 text-slate-600">Browse TCS, Infosys, Accenture and other company paths, with relevant questions linked to shared lessons. Hiring formats vary by role and cycle.</p></div><span className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-indigo-700 sm:inline-flex">Browse paths <ArrowRight className="transition-transform group-hover:translate-x-1" size={16} /></span><ArrowRight className="shrink-0 text-indigo-700 sm:hidden" size={18} /></div></Card></Link>

    <footer aria-labelledby="practice-revision-title" className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5"><div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-center gap-3"><span className="shrink-0 rounded-xl bg-white p-3 text-amber-700 shadow-sm"><ClipboardList size={21} /></span><div className="min-w-0"><h2 id="practice-revision-title" className="text-lg font-bold text-slate-900">Practice &amp; Revision</h2><p className="mt-0.5 text-sm leading-5 text-slate-600">Topic quizzes · Timed practice · Mock tests · Mistake review</p></div></div><Link className="shrink-0" to="/test"><Button size="md" variant="primary">Go to Tests <ArrowRight className="ml-1 h-4 w-4" /></Button></Link></div></footer>
  </div>;
};

export default SubjectsPage;
