import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, CheckCircle2, Circle, Clock, Plus, TrendingUp } from 'lucide-react';
import { CLASS_SYLLABUS } from '../data/curriculumSeed';
import type { ClassLevel, CourseProgress } from '../types/education';

interface CourseTrackerSectionProps {
  selectedClass: ClassLevel;
  onSelectClass: (cls: ClassLevel) => void;
  progressByCourse: Record<string, CourseProgress>;
  isSignedIn: boolean;
  onToggleTopic: (classLevel: ClassLevel, topicName: string) => Promise<void>;
  onLogStudyMinutes: (classLevel: ClassLevel, minutes: number) => Promise<void>;
  onRequireAuth: () => void;
}

export const CourseTrackerSection: React.FC<CourseTrackerSectionProps> = ({
  selectedClass,
  onSelectClass,
  progressByCourse,
  isSignedIn,
  onToggleTopic,
  onLogStudyMinutes,
  onRequireAuth,
}) => {
  const [busyTopic, setBusyTopic] = useState<string | null>(null);
  const [loggingTime, setLoggingTime] = useState(false);

  const info = CLASS_SYLLABUS[selectedClass];
  const progress = progressByCourse[info.courseId];
  const completedTopics = progress?.completedTopics ?? [];
  const totalChapters = info.chapters.length;
  const completedCount = completedTopics.length;
  const masteryPercent = Math.round((completedCount / totalChapters) * 100);
  const studyMinutes = progress?.studyMinutes ?? 0;

  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (masteryPercent / 100) * ringCircumference;

  const handleTopicClick = async (chapter: string) => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setBusyTopic(chapter);
    try {
      await onToggleTopic(selectedClass, chapter);
    } finally {
      setBusyTopic(null);
    }
  };

  const handleAddMinutes = async (mins: number) => {
    if (!isSignedIn) {
      onRequireAuth();
      return;
    }
    setLoggingTime(true);
    try {
      await onLogStudyMinutes(selectedClass, mins);
    } finally {
      setLoggingTime(false);
    }
  };

  return (
    <section id="courses-section" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 tracking-wide">
            Classes 6–12 Structured Syllabus
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-1 [text-wrap:balance]">
            Course Mastery Tracker
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          {([6, 7, 8, 9, 10, 11, 12] as ClassLevel[]).map((cls) => {
            const active = selectedClass === cls;
            return (
              <button
                key={cls}
                type="button"
                onClick={() => onSelectClass(cls)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="course-class-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg"
                  />
                )}
                <span className="relative z-10">Class {cls}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedClass}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-xs">
            <div className="relative h-56 bg-slate-900 overflow-hidden group">
              <img
                src={info.image}
                alt={`Class ${info.classLevel} Mathematics visual`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-orange-300">
                    Class {info.classLevel} Mathematics · Mentor: Ravi Jha
                  </div>
                  <h3 className="text-xl font-bold font-display text-white mt-1">
                    {info.trackTitle}
                  </h3>
                </div>

                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                    <circle
                      cx="30"
                      cy="30"
                      r={ringRadius}
                      fill="none"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="30"
                      cy="30"
                      r={ringRadius}
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      initial={{ strokeDashoffset: ringCircumference }}
                      animate={{ strokeDashoffset: ringOffset }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </svg>
                  <span className="absolute text-xs font-bold text-white tabular-nums">
                    {masteryPercent}%
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {info.focusSummary}
              </p>

              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-2 tabular-nums">
                    <span className="text-slate-600 dark:text-slate-400">Syllabus Completion</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {completedCount}/{totalChapters} Chapters · {masteryPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${masteryPercent}%` }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 rounded-full"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    <Clock className="w-4 h-4 text-orange-500" />
                    <span>{(studyMinutes / 60).toFixed(1)} hrs logged</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      disabled={loggingTime}
                      onClick={() => handleAddMinutes(30)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-900/50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      30m Study
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      disabled={loggingTime}
                      onClick={() => handleAddMinutes(60)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      1h Session
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                    Class {selectedClass} Chapter Checklist
                  </h3>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  Click any chapter to mark mastery
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {info.chapters.map((chapter, index) => {
                  const isDone = completedTopics.includes(chapter);
                  const isBusy = busyTopic === chapter;
                  return (
                    <motion.button
                      key={chapter}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleTopicClick(chapter)}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                        isDone
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 bg-slate-50/60 dark:bg-slate-950/50'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          Unit 0{index + 1} · {isDone ? 'Completed' : 'Pending'}
                        </div>
                        <div
                          className={`text-sm font-semibold mt-0.5 leading-snug ${
                            isDone
                              ? 'text-emerald-950 dark:text-emerald-100'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {chapter}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {!isSignedIn && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Sign in with your student account to save chapter progress permanently.</span>
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={onRequireAuth}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Sign In to Track
                </motion.button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </section>
  );
};
