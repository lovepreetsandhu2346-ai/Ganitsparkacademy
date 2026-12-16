import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, CheckCircle2, Clock, Play, Plus, Trash2, X, XCircle } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type BoardQuiz,
  type ClassLevel,
  type QuizAttempt,
  type QuizQuestion,
} from '../types/education';

interface BoardQuizzesSectionProps {
  quizzes: BoardQuiz[];
  selectedClassFilter: ClassLevel | 'all';
  attempts: QuizAttempt[];
  isSignedIn: boolean;
  canManageContent: boolean;
  onSaveAttempt: (input: {
    quizId: string;
    quizTitle: string;
    classLevel: ClassLevel;
    score: number;
    totalQuestions: number;
    correctCount: number;
  }) => Promise<void>;
  onCreateQuiz: (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    durationMinutes: number;
    examTag: string;
    questions: QuizQuestion[];
  }) => Promise<void>;
  onDeleteQuiz: (quizId: string) => Promise<void>;
  onRequireAuth: () => void;
}

export const BoardQuizzesSection: React.FC<BoardQuizzesSectionProps> = ({
  quizzes,
  selectedClassFilter,
  attempts,
  isSignedIn,
  canManageContent,
  onSaveAttempt,
  onCreateQuiz,
  onDeleteQuiz,
  onRequireAuth,
}) => {
  const [activeQuiz, setActiveQuiz] = useState<BoardQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [savingResult, setSavingResult] = useState(false);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  // Composer state
  const [title, setTitle] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel>(10);
  const [topic, setTopic] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [examTag, setExamTag] = useState('CBSE Board Mock');
  const [questions, setQuestions] = useState<QuizQuestion[]>([
    {
      prompt: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      explanation: '',
    },
  ]);
  const [formError, setFormError] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const filteredQuizzes = useMemo(() => {
    if (selectedClassFilter === 'all') return quizzes;
    return quizzes.filter((q) => q.classLevel === selectedClassFilter);
  }, [quizzes, selectedClassFilter]);

  useEffect(() => {
    if (!activeQuiz || submitted || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, submitted, secondsLeft]);

  const startQuiz = (quiz: BoardQuiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setSubmitted(false);
    setSecondsLeft(quiz.durationMinutes * 60);
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setSubmitted(true);
    if (!isSignedIn) return;

    let correctCount = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correctCount += 1;
    });
    const total = activeQuiz.questions.length;
    const score = Math.round((correctCount / total) * 100);

    setSavingResult(true);
    try {
      await onSaveAttempt({
        quizId: activeQuiz.quizId,
        quizTitle: activeQuiz.title.slice(0, BLUEPRINT_LIMITS.titleMax),
        classLevel: activeQuiz.classLevel,
        score,
        totalQuestions: total,
        correctCount,
      });
    } finally {
      setSavingResult(false);
    }
  };

  const addQuestionRow = () => {
    if (questions.length >= BLUEPRINT_LIMITS.maxQuestionsPerQuiz) return;
    setQuestions((prev) => [
      ...prev,
      { prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' },
    ]);
  };

  const updateQuestionField = (idx: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx: number, oIdx: number, val: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOptions = [...q.options];
        nextOptions[oIdx] = val;
        return { ...q, options: nextOptions };
      })
    );
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < BLUEPRINT_LIMITS.titleMin) {
      setFormError('Quiz title must be at least 3 characters.');
      return;
    }
    const cleanQuestions = questions.map((q) => ({
      prompt: q.prompt.trim().slice(0, 500),
      options: q.options.map((o) => o.trim()).filter(Boolean),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim().slice(0, 600) || 'Review the chapter theorem.',
    }));

    for (let i = 0; i < cleanQuestions.length; i++) {
      if (cleanQuestions[i].prompt.length < 3 || cleanQuestions[i].options.length < 2) {
        setFormError(`Question ${i + 1} needs a prompt and at least 2 answer options.`);
        return;
      }
      if (cleanQuestions[i].correctIndex >= cleanQuestions[i].options.length) {
        cleanQuestions[i].correctIndex = 0;
      }
    }

    setSubmittingQuiz(true);
    try {
      await onCreateQuiz({
        title: title.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
        classLevel,
        topic: topic.trim().slice(0, BLUEPRINT_LIMITS.topicMax) || 'Board Practice',
        durationMinutes: Math.max(5, Math.min(180, durationMinutes)),
        examTag: examTag.trim().slice(0, BLUEPRINT_LIMITS.examTagMax) || 'Board Mock',
        questions: cleanQuestions,
      });
      setTitle('');
      setTopic('');
      setQuestions([{ prompt: '', options: ['', '', '', ''], correctIndex: 0, explanation: '' }]);
      setIsComposerOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyDeleteId(id);
    try {
      await onDeleteQuiz(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyDeleteId(null);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const bestScoreForQuiz = (quizId: string): number | null => {
    const matching = attempts.filter((a) => a.quizId === quizId);
    if (matching.length === 0) return null;
    return Math.max(...matching.map((a) => a.score));
  };

  return (
    <section id="quizzes-section" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tracking-wide">
            Timed Exam Readiness & Instant Explanations
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-1 [text-wrap:balance]">
            Board Exam Practice Quizzes
          </h2>
        </div>

        {canManageContent && (
          <button
            type="button"
            onClick={() => setIsComposerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Practice Quiz
          </button>
        )}
      </div>

      {filteredQuizzes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Award className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No practice quizzes available for this class yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Switch to All Classes or wait for Ravi Jha to publish a new board sprint.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredQuizzes.map((quiz, idx) => {
            const best = bestScoreForQuiz(quiz.quizId);
            return (
              <motion.article
                key={quiz.quizId}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-md transition-colors"
              >
                <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    <div>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        Class {quiz.classLevel}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{quiz.examTag}</span>
                    </div>
                    {best !== null && (
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        Best: {best}%
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-2 leading-snug">
                    {quiz.title}
                  </h3>

                  <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{quiz.questions.length} Questions</span>
                    <span aria-hidden="true">·</span>
                    <span>{quiz.durationMinutes} Mins</span>
                    <span aria-hidden="true">·</span>
                    <span>By {quiz.authorName}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => startQuiz(quiz)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start Practice Test
                  </button>

                  {canManageContent && !quiz.isStarterPreview && (
                    <div className="flex items-center gap-1.5">
                      {confirmDeleteId === quiz.quizId ? (
                        <>
                          <button
                            type="button"
                            disabled={busyDeleteId === quiz.quizId}
                            onClick={() => handleConfirmDelete(quiz.quizId)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            {busyDeleteId === quiz.quizId ? 'Removing...' : 'Confirm Remove'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 text-xs font-semibold text-slate-500"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(quiz.quizId)}
                          aria-label={`Delete ${quiz.title}`}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Interactive Quiz Runner Modal */}
      <AnimatePresence>
        {activeQuiz && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    Class {activeQuiz.classLevel} · {activeQuiz.examTag}
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                    {activeQuiz.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-orange-500" />
                    {formatTimer(secondsLeft)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveQuiz(null)}
                    aria-label="Close quiz runner"
                    className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6 max-h-[68vh] overflow-y-auto">
                {submitted && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Quiz Evaluation Complete
                      </div>
                      <div className="text-2xl font-bold font-display text-slate-900 dark:text-white mt-0.5 tabular-nums">
                        Score:{' '}
                        {Math.round(
                          (activeQuiz.questions.filter((q, idx) => answers[idx] === q.correctIndex)
                            .length /
                            activeQuiz.questions.length) *
                            100
                        )}
                        % (
                        {
                          activeQuiz.questions.filter((q, idx) => answers[idx] === q.correctIndex)
                            .length
                        }
                        /{activeQuiz.questions.length} correct)
                      </div>
                    </div>
                    {!isSignedIn ? (
                      <button
                        type="button"
                        onClick={onRequireAuth}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        Sign in to Save Score History
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {savingResult ? 'Saving score...' : 'Attempt saved to your profile'}
                      </span>
                    )}
                  </div>
                )}

                {activeQuiz.questions.map((q, qIdx) => {
                  const chosen = answers[qIdx];
                  return (
                    <div
                      key={qIdx}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 space-y-3"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                        <span className="font-mono text-blue-600 dark:text-blue-400 mr-2 tabular-nums">
                          Q{qIdx + 1}.
                        </span>
                        {q.prompt}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = q.correctIndex === oIdx;
                          let style =
                            'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-400';

                          if (submitted) {
                            if (isCorrect) {
                              style =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                            } else if (isSelected && !isCorrect) {
                              style =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                            }
                          } else if (isSelected) {
                            style =
                              'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-100';
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-left text-sm font-medium transition-colors ${style}`}
                            >
                              <span>{opt}</span>
                              {submitted && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                              {submitted && isSelected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <div className="text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-slate-800">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            Solution Note:{' '}
                          </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {Object.keys(answers).length}/{activeQuiz.questions.length} answered
                </span>
                <div className="flex items-center gap-2">
                  {submitted ? (
                    <button
                      type="button"
                      onClick={() => startQuiz(activeQuiz)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                    >
                      Retake Quiz
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                    >
                      Submit & View Solutions
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher / Owner Quiz Composer Modal */}
      <AnimatePresence>
        {isComposerOpen && canManageContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          >
            <motion.form
              onSubmit={handleCreateQuiz}
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Create Board Exam Practice Quiz
                </h3>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  aria-label="Close quiz composer"
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {formError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Quiz Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.titleMax}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Class 10 Polynomials Board Sprint"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Class (6–12)
                    </label>
                    <select
                      value={classLevel}
                      onChange={(e) => setClassLevel(Number(e.target.value) as ClassLevel)}
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    >
                      {([6, 7, 8, 9, 10, 11, 12] as ClassLevel[]).map((cls) => (
                        <option key={cls} value={cls}>
                          Class {cls}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Topic
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.topicMax}
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g., Polynomials"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Duration (Mins)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Exam Tag
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.examTagMax}
                      value={examTag}
                      onChange={(e) => setExamTag(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Questions ({questions.length})
                    </span>
                    <button
                      type="button"
                      onClick={addQuestionRow}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      + Add Question
                    </button>
                  </div>

                  {questions.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3"
                    >
                      <input
                        type="text"
                        required
                        value={q.prompt}
                        onChange={(e) => updateQuestionField(qIdx, { prompt: e.target.value })}
                        placeholder={`Question ${qIdx + 1} prompt...`}
                        className="w-full px-3 py-2 rounded-lg text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() => updateQuestionField(qIdx, { correctIndex: oIdx })}
                              aria-label={`Mark option ${oIdx + 1} as correct`}
                            />
                            <input
                              type="text"
                              required={oIdx < 2}
                              value={opt}
                              onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                              placeholder={`Option ${oIdx + 1}`}
                              className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                            />
                          </div>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={q.explanation}
                        onChange={(e) => updateQuestionField(qIdx, { explanation: e.target.value })}
                        placeholder="Short step-by-step explanation..."
                        className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingQuiz}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50"
                >
                  {submittingQuiz ? 'Publishing...' : 'Publish Quiz'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
