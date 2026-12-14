export type Priority = 'Core' | 'Next' | 'Exam-specific';

export type SyllabusTopic = { name: string; priority: Priority; aliases?: string[]; crossLink?: string; optional?: boolean };
export type SyllabusUnit = { name: string; topics: SyllabusTopic[] };
export type SyllabusDomain = { id: string; name: string; description: string; icon: string; units: SyllabusUnit[] };

export const countPrimaryTopics = (domain: SyllabusDomain) => domain.units.reduce(
  (count, unit) => count + unit.topics.filter((topic) => !topic.crossLink).length,
  0,
);

// Progress covers the complete planned syllabus. When published lesson content
// is larger than the topic map, use that larger lesson count as the denominator.
export const getSyllabusProgress = (domain: SyllabusDomain, completedLessons = 0, availableLessons = 0) => {
  const denominator = Math.max(countPrimaryTopics(domain), availableLessons);
  return denominator > 0 ? Math.min(100, Math.round((completedLessons / denominator) * 100)) : 0;
};

export const getLearningDomainName = (subjectName: string) => {
  if (/math|quant/i.test(subjectName)) return 'Quantitative Aptitude';
  if (/reason|logic/i.test(subjectName)) return 'Logical Reasoning';
  if (/verbal|english/i.test(subjectName)) return 'Verbal Ability';
  return subjectName;
};

const core = (name: string, aliases?: string[]): SyllabusTopic => ({ name, priority: 'Core', aliases });
const next = (name: string, aliases?: string[]): SyllabusTopic => ({ name, priority: 'Next', aliases });
const exam = (name: string, aliases?: string[]): SyllabusTopic => ({ name, priority: 'Exam-specific', aliases });

export const aptitudeSyllabus: SyllabusDomain[] = [
  {
    id: 'quantitative-aptitude', name: 'Quantitative Aptitude', icon: 'calculator',
    description: 'Build number sense and solve quantitative problems with accuracy and speed.',
    units: [
      { name: 'Number System and Fundamentals', topics: [core('Number systems', ['Number Systems']), core('Fractions and decimals'), core('Divisibility rules', ['Divisibility and Remainders']), core('Factors and multiples', ['LCM and HCF']), core('HCF and LCM', ['LCM and HCF']), core('Simplification and BODMAS'), next('Surds and indices'), core('Remainders', ['Divisibility and Remainders']), next('Unit digit and cyclicity', ['Divisibility and Remainders']), next('Factorials and trailing zeros')] },
      { name: 'Arithmetic', topics: [core('Percentages', ['Percentages & Profit/Loss']), core('Ratio and proportion', ['Ratio, Proportion & Averages']), core('Averages', ['Ratio, Proportion & Averages']), core('Profit, loss and discount', ['Percentages & Profit/Loss']), core('Simple interest', ['Simple and Compound Interest']), next('Compound interest', ['Simple and Compound Interest']), core('Time and work', ['Time & Work']), next('Pipes and cisterns', ['Time & Work']), core('Time, speed and distance', ['Time, Speed & Distance']), next('Problems on trains', ['Trains and Boats']), next('Boats and streams', ['Trains and Boats']), next('Mixtures and alligation'), next('Partnership'), next('Problems on ages'), next('Problems on numbers'), exam('Races and games'), exam('Clocks and calendars', ['Clocks and Calendars'])] },
      { name: 'Algebra', topics: [core('Basic algebra and expressions', ['Algebra & Equations']), core('Algebraic identities', ['Algebra & Equations']), core('Linear equations', ['Algebra & Equations']), next('Simultaneous equations', ['Algebra & Equations']), core('Quadratic equations', ['Algebra & Equations']), next('Inequalities'), next('Polynomials'), next('Sequences and series'), next('Logarithms'), exam('Functions and graphs')] },
      { name: 'Geometry and Mensuration', topics: [next('Lines and angles'), next('Triangles'), next('Quadrilaterals and polygons'), next('Circles'), exam('Coordinate geometry'), next('Two-dimensional mensuration: area and perimeter'), next('Three-dimensional mensuration: volume and surface area')] },
          { name: 'Modern Mathematics', topics: [next('Permutations', ['Permutations and Combinations']), next('Combinations', ['Permutations and Combinations']), next('Basic probability'), exam('Conditional probability'), next('Independent and mutually exclusive events'), next('Set theory'), { ...next('Venn diagrams'), crossLink: 'logical-reasoning' }, exam('Binomial theorem')] },
      { name: 'Data Interpretation', topics: [core('Tables', ['Data Interpretation']), core('Bar graphs', ['Data Interpretation']), core('Line graphs', ['Data Interpretation']), core('Pie charts', ['Data Interpretation']), next('Caselet data interpretation'), next('Mixed graphs'), { ...exam('Data sufficiency'), crossLink: 'logical-reasoning' }] },
      { name: 'Advanced Quantitative Topics', topics: [exam('Advanced functions'), exam('Advanced sequences'), exam('Exam-specific mathematical problem solving')] },
    ],
  },
  {
    id: 'logical-reasoning', name: 'Logical Reasoning', icon: 'brain',
    description: 'Recognise patterns, interpret conditions and make sound deductions.',
    units: [
      { name: 'Series and Patterns', topics: [core('Number series', ['Series & Patterns']), core('Arithmetic, geometric and alternating series', ['Series & Patterns']), next('Missing and wrong number series', ['Series & Patterns']), core('Alphabet series', ['Series & Patterns']), core('Alphanumeric series', ['Series & Patterns']), next('Figure series and pattern completion')] },
      { name: 'Analogy and Classification', topics: [core('Number analogy'), core('Alphabet analogy'), core('Word analogy', ['Analogy and Classification']), next('Figure analogy'), core('Odd one out and classification', ['Analogy and Classification'])] },
      { name: 'Coding and Decoding', topics: [core('Letter coding', ['Coding & Decoding']), core('Number coding', ['Number Coding and Substitution']), core('Substitution coding', ['Number Coding and Substitution']), next('Symbol and mixed coding'), exam('Matrix and conditional coding')] },
      { name: 'Direction and Distance', topics: [core('Basic directions and turns', ['Directions & Distance']), core('Distance calculation', ['Directions & Distance']), core('Final direction', ['Directions & Distance']), exam('Shadow-based problems')] },
      { name: 'Blood Relations', topics: [core('Basic family relations', ['Blood Relations & Ranking']), next('Generation-based and coded relations'), core('Family tree problems', ['Blood Relations & Ranking'])] },
      { name: 'Ranking and Order', topics: [core('Position and comparative ranking', ['Blood Relations & Ranking']), core('Total number from rankings', ['Blood Relations & Ranking']), next('Height, weight and age ordering')] },
      { name: 'Syllogisms and Logical Deductions', topics: [core('Basic syllogisms', ['Syllogisms & Statements']), core('All, some and none', ['Syllogisms & Statements']), core('Venn diagram method', ['Syllogisms & Statements']), core('Valid and invalid conclusions', ['Syllogisms & Statements']), next('Possibility cases'), core('Statement and conclusion', ['Assumptions and Inferences']), core('Statement and assumption', ['Assumptions and Inferences']), exam('Data sufficiency')] },
      { name: 'Seating Arrangements and Puzzles', topics: [core('Linear arrangements', ['Seating Arrangements']), core('Circular arrangements', ['Seating Arrangements']), next('Square and rectangular arrangements'), core('Floor and box puzzles', ['Seating Arrangements']), next('Scheduling, comparison and distribution puzzles')] },
      { name: 'Non-Verbal and Spatial Reasoning', topics: [core('Figure classification'), core('Mirror and water images'), next('Paper folding and cutting'), next('Embedded figures and figure counting'), core('Figure completion'), next('Cubes and dice'), exam('3D spatial visualisation')] },
      { name: 'Critical Reasoning and Advanced', topics: [core('Statement and argument', ['Critical Reasoning']), core('Cause and effect', ['Critical Reasoning']), next('Course of action'), core('Assumptions and inferences', ['Critical Reasoning']), next('Strengthen and weaken an argument'), exam('Data sufficiency')] },
    ],
  },
  {
    id: 'verbal-ability', name: 'Verbal Ability', icon: 'book-open',
    description: 'Improve grammar, vocabulary, reading comprehension and clear reasoning with language.',
    units: [
      { name: 'Grammar Fundamentals', topics: [core('Parts of speech', ['Grammar & Sentence Correction']), core('Sentence structure', ['Grammar & Sentence Correction']), core('Tenses', ['Grammar & Sentence Correction']), core('Subject–verb agreement', ['Grammar & Sentence Correction']), core('Articles and determiners', ['Grammar & Sentence Correction']), core('Prepositions and conjunctions', ['Grammar & Sentence Correction']), next('Pronouns and modifiers'), next('Active and passive voice'), next('Direct and indirect speech')] },
      { name: 'Vocabulary', topics: [core('Synonyms and antonyms', ['Vocabulary']), core('Word meaning in context', ['Vocabulary']), core('One-word substitutions', ['Vocabulary']), next('Idioms and phrases'), next('Word analogies', ['Word Analogies']), next('Roots, prefixes and suffixes')] },
      { name: 'Error Spotting and Sentence Correction', topics: [core('Error identification', ['Grammar & Sentence Correction']), core('Sentence improvement', ['Grammar & Sentence Correction']), next('Sentence completion'), next('Common usage errors')] },
      { name: 'Reading Comprehension', topics: [core('Main idea and purpose', ['Reading Comprehension']), core('Inference and tone', ['Reading Comprehension']), core('Fact-based questions', ['Reading Comprehension']), next('Passage structure and vocabulary in context')] },
      { name: 'Fill in the Blanks and Cloze Tests', topics: [core('Single and double blanks', ['Cloze Tests & Context']), core('Context clues', ['Cloze Tests & Context']), next('Cloze passages', ['Cloze Tests & Context'])] },
      { name: 'Para Jumbles and Verbal Reasoning', topics: [core('Sentence ordering', ['Para Jumbles & Sentence Order']), core('Para jumbles', ['Para Jumbles & Sentence Order']), next('Paragraph completion'), next('Logical flow and coherence')] },
      { name: 'Verbal Enrichment', topics: [{ ...next('Summary writing'), optional: true }, { ...next('Listening comprehension'), optional: true }, { ...next('Spoken communication'), optional: true }, exam('Assessment-specific communication tasks')] },
    ],
  },
];

export const examPaths = ['TCS', 'Infosys', 'Accenture', 'Cognizant', 'Wipro', 'HCLTech', 'Capgemini', 'Tech Mahindra', 'IBM', 'LTIMindtree', 'Deloitte'];
