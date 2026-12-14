import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  GraduationCap,
  Rocket,
  Search,
  Target,
} from 'lucide-react';
import { CompanyBrandMark } from '../../../shared/ui/CompanyBrandMark';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { useToast, useToastStore } from '../../../shared/hooks/useToast';
import { api } from '../../../services/api';
import type { Subject, Chapter, CurriculumTestScope } from '../../../shared/types';
import { QUERY_KEYS } from '../../../shared/constants';

interface TestType {
  id: string;
  name: string;
  description: string;
  Icon: typeof ClipboardList;
}

interface Company {
  id: string;
  name: string;
  testsCount: number;
}

const getDomainIcon = (name: string) => {
  const lower = name.toLowerCase();
  if (lower.includes('math') || lower.includes('quant')) return Calculator;
  if (lower.includes('logic')) return Brain;
  return BookOpen;
};

function PracticeUnitOption({ chapter, domainName, selected, onToggle }: {
  chapter: Chapter;
  domainName: string;
  selected: boolean;
  onToggle: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { data: lessons = [], isLoading, isError, refetch } = useQuery({
    queryKey: [QUERY_KEYS.LESSONS, 'practice-test-unit', chapter.id],
    queryFn: () => api.lessons.getByChapter(chapter.id),
    enabled: expanded,
  });

  return (
    <article className={`overflow-hidden rounded-xl border transition-colors ${selected ? 'border-indigo-500 bg-indigo-50/70' : 'border-slate-200 bg-[#FFFDF9] hover:border-indigo-300'}`}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onToggle}
        className="flex min-h-16 w-full items-start gap-3 p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600"
      >
        <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${selected ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-300 bg-white'}`}>
          {selected && <Check size={13} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900">{chapter.name}</span>
          <span className="mt-0.5 block text-xs text-slate-500">{domainName} · Chapter {chapter.order} · {chapter.lessonsCount} lessons</span>
        </span>
      </button>
      <div className="border-t border-slate-100 px-3 py-1.5">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="inline-flex min-h-7 items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
        >
          {expanded ? 'Hide lessons' : 'Preview lessons'}
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        {expanded && (
          <div className="mt-1.5 border-t border-slate-100 pt-1.5">
            {isLoading ? (
              <p className="py-1.5 text-xs text-slate-500">Loading lessons…</p>
            ) : isError ? (
              <p className="py-1.5 text-xs text-rose-700">
                Could not load lessons. <button type="button" onClick={() => { void refetch(); }} className="font-semibold underline">Retry</button>
              </p>
            ) : lessons.length > 0 ? (
              <ol className="space-y-1 max-h-36 overflow-y-auto">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id} className="flex items-start gap-1.5 text-xs text-slate-700">
                    <span className="font-semibold tabular-nums text-slate-400">{index + 1}.</span>
                    <span className="truncate">{lesson.name}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="py-1.5 text-xs text-slate-500">No lessons in this chapter yet.</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

const TestSelectionPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const addToast = useToastStore((state) => state.addToast);
  const subjectSectionRef = useRef<HTMLDivElement>(null);
  const companySectionRef = useRef<HTMLDivElement>(null);
  const proceedSectionRef = useRef<HTMLDivElement>(null);

  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showSubjectSelection, setShowSubjectSelection] = useState(false);
  const [showCompanySelection, setShowCompanySelection] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [selectedChapters, setSelectedChapters] = useState<string[]>([]);
  const [scopeMode, setScopeMode] = useState<'DOMAIN' | 'UNIT' | 'TOPICS' | 'LEGACY_CHAPTER'>('DOMAIN');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [topicSearch, setTopicSearch] = useState('');
  const [onlyWithQuestions, setOnlyWithQuestions] = useState(false);
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [selectedCompany, setSelectedCompany] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [subjectsError, setSubjectsError] = useState(false);
  const [chaptersError, setChaptersError] = useState(false);

  const [searchParams] = useSearchParams();
  const preselectedRef = useRef(false);
  const { data: curriculum = [] } = useQuery({ queryKey: ['curriculum'], queryFn: api.curriculum.getAll });

  useEffect(() => {
    if (preselectedRef.current || !curriculum.length) return;
    const topicIdParam = searchParams.get('topicId');
    const domainIdParam = searchParams.get('domainId');
    if (!topicIdParam && !domainIdParam) return;
    const targetDomain = curriculum.find((d) =>
      (topicIdParam && d.units.some((u) => u.topics.some((t) => t.id === topicIdParam))) ||
      (domainIdParam && d.id === domainIdParam)
    );
    if (!targetDomain) return;
    preselectedRef.current = true;
    setSelectedType('practice');
    setShowSubjectSelection(true);
    setSelectedSubject(targetDomain.id);
    if (topicIdParam) {
      setScopeMode('TOPICS');
      setSelectedTopicIds([topicIdParam]);
      const matchingUnit = targetDomain.units.find((u) => u.topics.some((t) => t.id === topicIdParam));
      if (matchingUnit) setExpandedUnits({ [matchingUnit.id]: true });
    } else {
      setScopeMode('DOMAIN');
    }
  }, [curriculum, searchParams]);

  const loadSubjects = useCallback(async () => {
    setSubjectsLoading(true);
    setSubjectsError(false);
    try {
      const data = await api.subjects.getAll() as Subject[];
      setSubjects(data);
    } catch {
      setSubjectsError(true);
      addToast('Could not load subjects. Check your connection and try again.', 'error');
    } finally {
      setSubjectsLoading(false);
    }
  }, [addToast]);

  const loadCompanies = useCallback(() => {
    setCompanies([
      { id: '1', name: 'Google', testsCount: 45 },
      { id: '2', name: 'Microsoft', testsCount: 38 },
      { id: '3', name: 'Amazon', testsCount: 52 },
      { id: '4', name: 'Apple', testsCount: 31 },
      { id: '5', name: 'Meta', testsCount: 29 },
      { id: '6', name: 'Netflix', testsCount: 22 },
      { id: '7', name: 'Tesla', testsCount: 18 },
      { id: '8', name: 'IBM', testsCount: 35 },
      { id: '9', name: 'Oracle', testsCount: 27 },
      { id: '10', name: 'Adobe', testsCount: 24 },
      { id: '11', name: 'Salesforce', testsCount: 20 },
      { id: '12', name: 'Intel', testsCount: 26 },
    ]);
  }, []);

  useEffect(() => {
    void loadSubjects();
    loadCompanies();
  }, [loadSubjects, loadCompanies]);

  const loadChapters = async (subjectId: string) => {
    setChaptersError(false);
    setChapters([]);
    try {
      setLoading(true);
      const data = await api.chapters.getBySubject(subjectId) as Chapter[];
      setChapters(data);
    } catch {
      setChaptersError(true);
      toast.error('Could not load this subject’s legacy chapters. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const testTypes: TestType[] = [
    {
      id: 'practice',
      name: 'Practice Test',
      description: 'Focus on a domain, unit, specific topics, or legacy chapter.',
      Icon: ClipboardList,
    },
    {
      id: 'mock',
      name: 'Mock Test',
      description: 'Prepare for company-style aptitude assessment patterns.',
      Icon: Target,
    },
    {
      id: 'advanced',
      name: 'Competitive / Full Test',
      description: 'Comprehensive timed test covering all aptitude concepts.',
      Icon: Rocket,
    },
  ];

  const handleSelectTest = (typeId: string) => {
    sessionStorage.removeItem('testScope');
    setSelectedType(typeId);
    setShowSubjectSelection(false);
    setShowCompanySelection(false);
    setSelectedSubject(null);
    setSelectedChapters([]);
    setScopeMode('DOMAIN');
    setSelectedUnitId('');
    setSelectedTopicIds([]);
    setTopicSearch('');
    setExpandedUnits({});
    setSelectedCompany(null);

    if (typeId === 'practice') {
      setShowSubjectSelection(true);
      setTimeout(() => subjectSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } else if (typeId === 'mock') {
      setShowCompanySelection(true);
      setTimeout(() => companySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } else if (typeId === 'advanced') {
      setTimeout(() => proceedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  };

  const handleSubjectSelect = (subjectId: string) => {
    setSelectedSubject(subjectId);
    setSelectedChapters([]);
    setSelectedUnitId('');
    setSelectedTopicIds([]);
    setTopicSearch('');
    const domain = curriculum.find((d) => d.id === subjectId);
    const firstPopulatedUnit = domain?.units.find((u) => u.topics.some((t) => t.questionCount > 0)) ?? domain?.units[0];
    setExpandedUnits(firstPopulatedUnit ? { [firstPopulatedUnit.id]: true } : {});
    loadChapters(subjectId);
  };

  const selectedDomain = curriculum.find((domain) => domain.id === selectedSubject);
  const selectedUnit = selectedDomain?.units.find((unit) => unit.id === selectedUnitId);
  const toggleTopic = (topicId: string) =>
    setSelectedTopicIds((current) =>
      current.includes(topicId) ? current.filter((id) => id !== topicId) : [...current, topicId]
    );
  const toggleUnitExpanded = (unitId: string) =>
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));

  const selectedSubjectData = subjects.find((subject) => subject.id === selectedSubject);
  const selectedDomainName = selectedDomain?.name ?? selectedSubjectData?.name ?? '';

  const filteredUnits = (selectedDomain?.units ?? [])
    .map((unit) => {
      const q = topicSearch.trim().toLowerCase();
      const topics = unit.topics.filter((t) => {
        if (onlyWithQuestions && t.questionCount === 0) return false;
        if (!q) return true;
        return t.name.toLowerCase().includes(q) || unit.name.toLowerCase().includes(q);
      });
      return { ...unit, topics };
    })
    .filter((unit) => unit.topics.length > 0);

  const handleProceed = () => {
    if (!selectedType) {
      toast.error('Please select a test type');
      return;
    }

    if (selectedType === 'practice') {
      if (!selectedDomain) {
        toast.error('Please select a learning domain');
        return;
      }
      let scope: CurriculumTestScope;
      if (scopeMode === 'DOMAIN') scope = { type: 'DOMAIN', subjectId: selectedDomain.id };
      else if (scopeMode === 'UNIT') {
        if (!selectedUnit) { toast.error('Please select a unit'); return; }
        scope = { type: 'UNIT', unitId: selectedUnit.id };
      } else if (scopeMode === 'TOPICS') {
        if (!selectedTopicIds.length) { toast.error('Please select at least one topic'); return; }
        scope = selectedTopicIds.length === 1
          ? { type: 'TOPIC', topicId: selectedTopicIds[0] }
          : { type: 'TOPICS', topicIds: selectedTopicIds };
      } else {
        if (selectedChapters.length !== 1) { toast.error('Choose exactly one legacy chapter'); return; }
        scope = { type: 'LEGACY_CHAPTER', chapterId: selectedChapters[0], subjectId: selectedDomain.id };
      }
      try { sessionStorage.setItem('testScope', JSON.stringify(scope)); }
      catch { toast.error('Unable to save the test selection. Please try again.'); return; }
      sessionStorage.setItem('testType', selectedType);
      sessionStorage.setItem('testSubject', selectedDomain.id);
      sessionStorage.setItem('testChapters', JSON.stringify(scopeMode === 'LEGACY_CHAPTER' ? selectedChapters : []));
    } else if (selectedType === 'mock') {
      if (!selectedCompany) {
        toast.error('Please select a company');
        return;
      }
      sessionStorage.setItem('testType', selectedType);
      sessionStorage.setItem('testCompany', selectedCompany);
      sessionStorage.removeItem('testScope');
    } else if (selectedType === 'advanced') {
      sessionStorage.setItem('testType', selectedType);
      sessionStorage.removeItem('testScope');
    }

    navigate('/test/instructions');
  };

  const canProceed =
    (selectedType === 'practice' &&
      selectedSubject &&
      (scopeMode === 'DOMAIN' ||
        (scopeMode === 'UNIT' && selectedUnitId) ||
        (scopeMode === 'TOPICS' && selectedTopicIds.length > 0) ||
        (scopeMode === 'LEGACY_CHAPTER' && selectedChapters.length === 1))) ||
    (selectedType === 'mock' && selectedCompany) ||
    selectedType === 'advanced';

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-5 sm:px-6 pb-10">
      {/* Header + Teacher Test Banner */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFDF9] to-indigo-50/70 p-6 sm:p-7 shadow-sm"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
              <ClipboardList size={14} /> Assessment Center
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">Choose Your Test</h1>
            <p className="mt-1 text-sm text-slate-600">
              Practice by domain, unit, or specific topic—or take a mock or competitive full-length test.
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-indigo-200/70 bg-white/90 px-4 py-3 shadow-sm">
            <GraduationCap size={20} className="shrink-0 text-indigo-700" />
            <div className="text-xs">
              <p className="font-bold text-slate-900">Have a teacher’s test?</p>
              <p className="text-slate-500">Access class tests via My Classes</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/my-classes')}>
              My Classes
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Step 1: Test Type */}
      <section aria-label="Test types" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {testTypes.map((type) => {
          const Icon = type.Icon;
          const active = selectedType === type.id;
          const theme =
            type.id === 'practice'
              ? {
                  card: 'bg-gradient-to-br from-sky-100/80 via-[#FFFDF9] to-cyan-50/80 border-sky-200',
                  icon: active ? 'bg-sky-700 text-white' : 'bg-sky-100 text-sky-800',
                  accent: 'text-sky-800',
                }
              : type.id === 'mock'
                ? {
                    card: 'bg-gradient-to-br from-violet-100/80 via-[#FFFDF9] to-purple-50/80 border-violet-200',
                    icon: active ? 'bg-violet-700 text-white' : 'bg-violet-100 text-violet-800',
                    accent: 'text-violet-800',
                  }
                : {
                    card: 'bg-gradient-to-br from-amber-100/80 via-[#FFFDF9] to-orange-50/80 border-amber-200',
                    icon: active ? 'bg-amber-700 text-white' : 'bg-amber-100 text-amber-800',
                    accent: 'text-amber-800',
                  };
          return (
            <button
              key={type.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectTest(type.id)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${theme.card} ${
                active
                  ? 'border-2 border-indigo-600 ring-4 ring-indigo-500/15 shadow-md'
                  : 'hover:-translate-y-0.5 hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${theme.icon}`}>
                    <Icon size={20} />
                  </span>
                  {active ? (
                    <CheckCircle2 size={20} className="text-emerald-600" />
                  ) : (
                    <ArrowRight size={17} className="text-slate-400 transition-transform group-hover:translate-x-1" />
                  )}
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{type.name}</h2>
                <p className="mt-1 text-sm leading-5 text-slate-600">{type.description}</p>
              </div>
              <p className={`mt-4 text-xs font-semibold ${active ? 'text-indigo-700' : theme.accent}`}>
                {active ? 'Selected' : 'Select mode →'}
              </p>
            </button>
          );
        })}
      </section>

      {/* Step 2 (Practice): Domain & Scope */}
      {showSubjectSelection && selectedType === 'practice' && (
        <motion.div
          ref={subjectSectionRef}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Domain Selector */}
          <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5">
            <h2 className="text-base font-bold text-slate-900 mb-3">1. Select Learning Domain</h2>
            {subjectsLoading ? (
              <p className="py-4 text-sm text-slate-500">Loading domains…</p>
            ) : subjectsError ? (
              <p className="py-4 text-sm text-rose-700">
                Could not load domains. <button type="button" onClick={() => { void loadSubjects(); }} className="font-semibold underline">Try again</button>
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {subjects.map((subject) => {
                  const domain = curriculum.find((d) => d.id === subject.id);
                  const label = domain?.name ?? subject.name;
                  const active = selectedSubject === subject.id;
                  const Icon = getDomainIcon(label);
                  return (
                    <button
                      type="button"
                      key={subject.id}
                      onClick={() => handleSubjectSelect(subject.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <span className={`rounded-xl p-2.5 ${active ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{label}</p>
                        <p className="text-xs text-slate-500">
                          {domain?.units.length ?? subject.chaptersCount ?? 0} units · {domain?.questionCount ?? 0} questions
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Scope Selector */}
          {selectedSubject && (
            <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold text-slate-900">2. Choose Practice Scope</h2>
                <span className="text-xs font-medium text-slate-500">{selectedDomainName}</span>
              </div>

              <div className="mb-4 grid grid-cols-2 lg:grid-cols-4 gap-2">
                {([
                  ['DOMAIN', 'Entire domain'],
                  ['UNIT', 'One unit'],
                  ['TOPICS', 'Selected topics'],
                  ['LEGACY_CHAPTER', 'Legacy chapter'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={scopeMode === value}
                    onClick={() => {
                      setScopeMode(value);
                      setSelectedChapters([]);
                      setSelectedTopicIds([]);
                      setSelectedUnitId('');
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition-all ${
                      scopeMode === value
                        ? 'border-indigo-600 bg-indigo-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {scopeMode === 'DOMAIN' && (
                <p className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-4 py-3 text-sm text-slate-700">
                  Questions will be drawn from across all <strong>{selectedDomainName}</strong> ({selectedDomain?.questionCount ?? 0} available).
                </p>
              )}

              {scopeMode === 'UNIT' && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Select Unit</label>
                  <select
                    value={selectedUnitId}
                    onChange={(event) => setSelectedUnitId(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm sm:max-w-xl focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Choose a unit…</option>
                    {(selectedDomain?.units ?? []).map((unit) => {
                      const unitQuestions = unit.topics.reduce((s, t) => s + t.questionCount, 0);
                      return (
                        <option key={unit.id} value={unit.id}>
                          {unit.name} ({unit.topics.length} topics · {unitQuestions} questions)
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              {scopeMode === 'TOPICS' && (
                <div className="space-y-3">
                  {/* Search & Filter Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="relative flex-1 sm:max-w-sm">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={topicSearch}
                        onChange={(e) => setTopicSearch(e.target.value)}
                        placeholder="Search topics or units…"
                        className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyWithQuestions}
                        onChange={(e) => setOnlyWithQuestions(e.target.checked)}
                      />
                      Only topics with questions
                    </label>
                  </div>

                  {/* Compact Scrollable Accordion List */}
                  <div className="max-h-[22rem] overflow-y-auto space-y-2 pr-1">
                    {filteredUnits.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center text-sm text-slate-500">
                        No matching topics found.
                      </p>
                    ) : (
                      filteredUnits.map((unit) => {
                        const isSearching = Boolean(topicSearch.trim()) || onlyWithQuestions;
                        const isOpen = isSearching || Boolean(expandedUnits[unit.id]);
                        const unitSelectedCount = unit.topics.filter((t) => selectedTopicIds.includes(t.id)).length;
                        const unitQuestions = unit.topics.reduce((s, t) => s + t.questionCount, 0);

                        return (
                          <div key={unit.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <button
                              type="button"
                              onClick={() => toggleUnitExpanded(unit.id)}
                              className="flex w-full items-center justify-between gap-2 bg-slate-50/80 px-3.5 py-2.5 text-left hover:bg-slate-100/80"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {isOpen ? <ChevronDown size={15} className="text-slate-500 shrink-0" /> : <ChevronRight size={15} className="text-slate-500 shrink-0" />}
                                <span className="truncate text-xs font-bold uppercase tracking-wider text-slate-700">{unit.name}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 text-xs">
                                {unitSelectedCount > 0 && (
                                  <span className="rounded-full bg-indigo-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                                    {unitSelectedCount} selected
                                  </span>
                                )}
                                <span className="text-slate-500">{unitQuestions} Qs</span>
                              </div>
                            </button>

                            {isOpen && (
                              <div className="grid gap-2 p-3 sm:grid-cols-2 border-t border-slate-100">
                                {unit.topics.map((topic) => {
                                  const checked = selectedTopicIds.includes(topic.id);
                                  return (
                                    <label
                                      key={topic.id}
                                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-sm cursor-pointer transition-colors ${
                                        checked
                                          ? 'border-indigo-500 bg-indigo-50/70'
                                          : 'border-slate-200 bg-[#FFFDF9] hover:border-indigo-300'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleTopic(topic.id)}
                                        className="mt-1"
                                      />
                                      <span className="min-w-0 flex-1">
                                        <strong className="block truncate text-xs sm:text-sm text-slate-900">{topic.name}</strong>
                                        <small className="block text-xs text-slate-500">
                                          {topic.questionCount} {topic.questionCount === 1 ? 'question' : 'questions'} available
                                        </small>
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {scopeMode === 'LEGACY_CHAPTER' && (
                <div>
                  {loading ? (
                    <p className="py-6 text-center text-sm text-slate-500">Loading legacy chapters…</p>
                  ) : chaptersError ? (
                    <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm text-rose-700">
                      Chapters could not be loaded. <button type="button" onClick={() => { void loadChapters(selectedSubject); }} className="font-semibold underline">Try again</button>
                    </p>
                  ) : chapters.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 text-sm text-slate-600">
                      No legacy chapters available for {selectedDomainName}.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {chapters.map((chapter) => (
                        <PracticeUnitOption
                          key={chapter.id}
                          chapter={chapter}
                          domainName={selectedDomainName}
                          selected={selectedChapters.includes(chapter.id)}
                          onToggle={() => setSelectedChapters([chapter.id])}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )}
        </motion.div>
      )}

      {/* Step 2 (Mock): Company Selection */}
      {showCompanySelection && selectedType === 'mock' && (
        <motion.div
          ref={companySectionRef}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border border-slate-200/90 bg-[#FFFDF9] !p-5">
            <h2 className="text-base font-bold text-slate-900 mb-1">Select Company Pattern</h2>
            <p className="text-xs sm:text-sm text-slate-600 mb-4">
              Choose a company to practice placement-style aptitude questions.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {companies.map((company) => {
                const active = selectedCompany === company.id;
                return (
                  <button
                    type="button"
                    key={company.id}
                    onClick={() => setSelectedCompany(company.id)}
                    aria-pressed={active}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex h-10 items-center justify-center mb-2">
                      <CompanyBrandMark name={company.name} />
                    </div>
                    <p className="font-bold text-sm text-slate-900">{company.name}</p>
                    <p className="text-xs text-slate-500">{company.testsCount} questions</p>
                  </button>
                );
              })}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Proceed Bar */}
      {canProceed && (
        <motion.div
          ref={proceedSectionRef}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-[#FFFDF9] to-amber-50/70 !p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Ready to start?</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  {testTypes.find((t) => t.id === selectedType)?.name}
                  {selectedType === 'practice' && (
                    <>
                      {' • '}
                      {selectedDomainName}
                      {' • '}
                      {scopeMode === 'DOMAIN'
                        ? 'Entire domain'
                        : scopeMode === 'UNIT'
                          ? selectedUnit?.name
                          : scopeMode === 'TOPICS'
                            ? `${selectedTopicIds.length} topic(s)`
                            : '1 legacy chapter'}
                    </>
                  )}
                  {selectedType === 'mock' && (
                    <>
                      {' • '}
                      {companies.find((c) => c.id === selectedCompany)?.name}
                    </>
                  )}
                  {selectedType === 'advanced' && <> • All concepts covered</>}
                </p>
              </div>
              <Button variant="primary" size="lg" onClick={handleProceed} className="w-full sm:w-auto">
                Continue to Instructions <ArrowRight size={17} />
              </Button>
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
};

export default TestSelectionPage;
