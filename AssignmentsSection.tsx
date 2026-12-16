import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, ClipboardList, Download, Eye, Plus, Trash2, X } from 'lucide-react';
import { downloadTextSheet } from '../data/curriculumSeed';
import {
  BLUEPRINT_LIMITS,
  type AssignmentSubmission,
  type ClassLevel,
  type MathAssignment,
} from '../types/education';

interface AssignmentsSectionProps {
  assignments: MathAssignment[];
  selectedClassFilter: ClassLevel | 'all';
  submissionsById: Record<string, AssignmentSubmission>;
  isSignedIn: boolean;
  canManageContent: boolean;
  onCreateAssignment: (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    difficulty: 'Foundation' | 'Standard' | 'Board Challenge';
    dueDateLabel: string;
    instructions: string;
    problems: string;
  }) => Promise<void>;
  onDeleteAssignment: (assignmentId: string) => Promise<void>;
  onSaveSubmission: (
    assignmentId: string,
    status: 'in_progress' | 'completed',
    studentNotes: string
  ) => Promise<void>;
  onRequireAuth: () => void;
}

export const AssignmentsSection: React.FC<AssignmentsSectionProps> = ({
  assignments,
  selectedClassFilter,
  submissionsById,
  isSignedIn,
  canManageContent,
  onCreateAssignment,
  onDeleteAssignment,
  onSaveSubmission,
  onRequireAuth,
}) => {
  const [activeAssignment, setActiveAssignment] = useState<MathAssignment | null>(null);
  const [studentNotesDraft, setStudentNotesDraft] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel>(10);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'Foundation' | 'Standard' | 'Board Challenge'>('Standard');
  const [dueDateLabel, setDueDateLabel] = useState('Weekly Practice');
  const [instructions, setInstructions] = useState('');
  const [problems, setProblems] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    if (selectedClassFilter === 'all') return assignments;
    return assignments.filter((a) => a.classLevel === selectedClassFilter);
  }, [assignments, selectedClassFilter]);

  const openAssignment = (item: MathAssignment) => {
    setActiveAssignment(item);
    setStudentNotesDraft(submissionsById[item.assignmentId]?.studentNotes ?? '');
  };

  const handleDownload = (item: MathAssignment) => {
    const body = [
      `GANITSPARK MATHEMATICS ASSIGNMENT`,
      `Title: ${item.title}`,
      `Class: ${item.classLevel} | Topic: ${item.topic} | Difficulty: ${item.difficulty}`,
      `Schedule: ${item.dueDateLabel} | Prepared By: ${item.authorName}`,
      `------------------------------------------------------------`,
      `INSTRUCTIONS`,
      item.instructions,
      ``,
      `PROBLEM SET`,
      item.problems,
    ].join('\n');
    downloadTextSheet(`Assignment_Class_${item.classLevel}_${item.title}.txt`, body);
  };

  const handleMarkStatus = async (status: 'in_progress' | 'completed') => {
    if (!activeAssignment) return;
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setSavingProgress(true);
    try {
      await onSaveSubmission(
        activeAssignment.assignmentId,
        status,
        studentNotesDraft.slice(0, BLUEPRINT_LIMITS.studentNotesMax)
      );
      setActiveAssignment(null);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (title.trim().length < BLUEPRINT_LIMITS.titleMin) {
      setFormError('Please enter a descriptive assignment title.');
      return;
    }
    if (instructions.trim().length < BLUEPRINT_LIMITS.instructionsMin) {
      setFormError('Instructions must be at least 5 characters.');
      return;
    }
    if (problems.trim().length < BLUEPRINT_LIMITS.problemsMin) {
      setFormError('Please enter the problem set.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateAssignment({
        title: title.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
        classLevel,
        topic: topic.trim().slice(0, BLUEPRINT_LIMITS.topicMax),
        difficulty,
        dueDateLabel: dueDateLabel.trim().slice(0, BLUEPRINT_LIMITS.dueDateMax) || 'Weekly Practice',
        instructions: instructions.trim().slice(0, BLUEPRINT_LIMITS.instructionsMax),
        problems: problems.trim().slice(0, BLUEPRINT_LIMITS.problemsMax),
      });
      setTitle('');
      setTopic('');
      setInstructions('');
      setProblems('');
      setIsComposerOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not publish assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setBusyDeleteId(id);
    try {
      await onDeleteAssignment(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <section id="assignments-section" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-violet-600 dark:text-violet-400 tracking-wide">
            Structured Problem Sets & Worked Practice
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-1 [text-wrap:balance]">
            Mathematics Assignments
          </h2>
        </div>

        {canManageContent && (
          <button
            type="button"
            onClick={() => setIsComposerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Assignment
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No assignments posted for this class filter
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select &ldquo;All Classes&rdquo; above or check back once Ravi Jha posts a new problem set.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item, idx) => {
            const sub = submissionsById[item.assignmentId];
            const isDone = sub?.status === 'completed';
            return (
              <motion.article
                key={item.assignmentId}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-violet-300 dark:hover:border-violet-700 hover:shadow-md transition-colors"
              >
                <div className="h-1 w-full bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500" />
                <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    <div>
                      <span className="text-violet-600 dark:text-violet-400 font-semibold">
                        Class {item.classLevel}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{item.difficulty}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{item.dueDateLabel}</span>
                    </div>
                    {isDone && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 leading-relaxed">
                    {item.instructions}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Topic: {item.topic} · By {item.authorName}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAssignment(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Open Set
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>

                  {canManageContent && !item.isStarterPreview && (
                    <div className="flex items-center gap-1.5">
                      {confirmDeleteId === item.assignmentId ? (
                        <>
                          <button
                            type="button"
                            disabled={busyDeleteId === item.assignmentId}
                            onClick={() => handleConfirmDelete(item.assignmentId)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                          >
                            {busyDeleteId === item.assignmentId ? 'Removing...' : 'Confirm Remove'}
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
                          onClick={() => setConfirmDeleteId(item.assignmentId)}
                          aria-label={`Delete ${item.title}`}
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

      {/* Assignment Viewer & Personal Completion Tracker */}
      <AnimatePresence>
        {activeAssignment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                    <span className="text-violet-600 dark:text-violet-400 font-semibold">
                      Class {activeAssignment.classLevel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeAssignment.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>By {activeAssignment.authorName}</span>
                  </div>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white mt-1">
                    {activeAssignment.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveAssignment(null)}
                  aria-label="Close assignment modal"
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeAssignment.instructions}
                </p>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-semibold text-violet-600 dark:text-violet-400 mb-2">
                    Problem Set
                  </div>
                  <pre className="text-sm font-sans text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {activeAssignment.problems}
                  </pre>
                </div>

                {!activeAssignment.isStarterPreview && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Your Personal Work Notes (saved to your student account)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={BLUEPRINT_LIMITS.studentNotesMax}
                      value={studentNotesDraft}
                      onChange={(e) => setStudentNotesDraft(e.target.value)}
                      placeholder="Write final answers, doubts to ask Ravi Jha, or revision reminders..."
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => handleDownload(activeAssignment)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Download Problem Sheet
                </button>

                {!activeAssignment.isStarterPreview && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingProgress}
                      onClick={() => handleMarkStatus('in_progress')}
                      className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      Save In Progress
                    </button>
                    <button
                      type="button"
                      disabled={savingProgress}
                      onClick={() => handleMarkStatus('completed')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Completed
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher / Owner Create Assignment Modal */}
      <AnimatePresence>
        {isComposerOpen && canManageContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          >
            <motion.form
              onSubmit={handleCreateSubmit}
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Create Mathematics Assignment
                </h3>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  aria-label="Close assignment composer"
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
                      Assignment Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.titleMax}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Arithmetic Progressions Board Drill"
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
                      placeholder="e.g., Sequences & Series"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Difficulty
                    </label>
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(
                          e.target.value as 'Foundation' | 'Standard' | 'Board Challenge'
                        )
                      }
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="Foundation">Foundation</option>
                      <option value="Standard">Standard</option>
                      <option value="Board Challenge">Board Challenge</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Schedule / Due Label
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.dueDateMax}
                      value={dueDateLabel}
                      onChange={(e) => setDueDateLabel(e.target.value)}
                      placeholder="e.g., Due Friday"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Instructions
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={BLUEPRINT_LIMITS.instructionsMax}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Steps, marking scheme, or formula hints..."
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Questions / Problems
                  </label>
                  <textarea
                    rows={5}
                    required
                    maxLength={BLUEPRINT_LIMITS.problemsMax}
                    value={problems}
                    onChange={(e) => setProblems(e.target.value)}
                    placeholder="Q1. ...\nQ2. ..."
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish Assignment'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
