import { create } from 'zustand';

export interface ActiveTestSession {
  testId: string;
  startTime: number;
  // answers: questionId → letter 'A'|'B'|'C'|'D' or '' for cleared
  answers: Record<string, string>;
  markedForReview: Set<string>;
  violations: number;
  isFullscreen: boolean;
  // for teacher tests
  isTeacherTest: boolean;
}

interface TestState {
  session: ActiveTestSession | null;
  startTest: (testId: string, isTeacherTest?: boolean) => void;
  setAnswer: (questionId: string, answer: string) => void;
  clearAnswer: (questionId: string) => void;
  toggleMarkForReview: (questionId: string) => void;
  incrementViolations: () => void;
  setFullscreen: (v: boolean) => void;
  endTest: () => void;
}

export const useTestStore = create<TestState>((set) => ({
  session: null,

  startTest: (testId, isTeacherTest = false) => set({
    session: {
      testId,
      startTime: Date.now(),
      answers: {},
      markedForReview: new Set<string>(),
      violations: 0,
      isFullscreen: true,
      isTeacherTest,
    },
  }),

  setAnswer: (questionId, answer) => set((state) => {
    if (!state.session) return state;
    return {
      session: {
        ...state.session,
        answers: { ...state.session.answers, [questionId]: answer },
      },
    };
  }),

  clearAnswer: (questionId) => set((state) => {
    if (!state.session) return state;
    const answers = { ...state.session.answers };
    delete answers[questionId];
    return { session: { ...state.session, answers } };
  }),

  toggleMarkForReview: (questionId) => set((state) => {
    if (!state.session) return state;
    const marked = new Set(state.session.markedForReview);
    if (marked.has(questionId)) marked.delete(questionId);
    else marked.add(questionId);
    return { session: { ...state.session, markedForReview: marked } };
  }),

  incrementViolations: () => set((state) => {
    if (!state.session) return state;
    return { session: { ...state.session, violations: state.session.violations + 1 } };
  }),

  setFullscreen: (v) => set((state) => {
    if (!state.session) return state;
    return { session: { ...state.session, isFullscreen: v } };
  }),

  endTest: () => set({ session: null }),
}));
