import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_WIDGETS,
  WIDGET_LABELS,
  type ClassLevel,
  type ExamBoard,
  type WidgetId,
} from '../types/education';

interface CustomizeDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  widgets: WidgetId[];
  classLevel: ClassLevel;
  board: ExamBoard;
  onSave: (widgets: WidgetId[], classLevel: ClassLevel, board: ExamBoard) => Promise<void> | void;
}

const ALL_WIDGET_IDS: WidgetId[] = [
  'course_progress',
  'math_lab',
  'recent_notes',
  'assignments_due',
  'quiz_readiness',
  'faculty_desk',
];

export const CustomizeDashboardModal: React.FC<CustomizeDashboardModalProps> = ({
  isOpen,
  onClose,
  widgets,
  classLevel,
  board,
  onSave,
}) => {
  const [draftWidgets, setDraftWidgets] = useState<WidgetId[]>(widgets);
  const [draftClass, setDraftClass] = useState<ClassLevel>(classLevel);
  const [draftBoard, setDraftBoard] = useState<ExamBoard>(board);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setDraftWidgets(widgets.length > 0 ? widgets : DEFAULT_WIDGETS);
      setDraftClass(classLevel);
      setDraftBoard(board);
    }
  }, [isOpen, widgets, classLevel, board]);

  const toggleWidget = (id: WidgetId) => {
    setDraftWidgets((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const moveWidget = (id: WidgetId, direction: -1 | 1) => {
    setDraftWidgets((prev) => {
      const idx = prev.indexOf(id);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleApply = async () => {
    setSaving(true);
    try {
      await onSave(draftWidgets, draftClass, draftBoard);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Customize Dashboard
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose your class track, exam board, and visible study widgets
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close customize dashboard modal"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Target Class (6 to 12)
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([6, 7, 8, 9, 10, 11, 12] as ClassLevel[]).map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setDraftClass(cls)}
                        className={`py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                          draftClass === cls
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        Cl. {cls}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Examination Board
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['CBSE', 'ICSE', 'State'] as ExamBoard[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setDraftBoard(b)}
                        className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                          draftBoard === b
                            ? 'bg-orange-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Dashboard Widgets Order & Visibility
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraftWidgets(DEFAULT_WIDGETS)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Default
                  </button>
                </div>

                <div className="space-y-2">
                  {[...draftWidgets, ...ALL_WIDGET_IDS.filter((id) => !draftWidgets.includes(id))].map(
                    (id) => {
                      const activeIdx = draftWidgets.indexOf(id);
                      const isActive = activeIdx !== -1;
                      const info = WIDGET_LABELS[id];
                      return (
                        <div
                          key={id}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${
                            isActive
                              ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 opacity-75'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleWidget(id)}
                            className="flex items-center gap-3 text-left flex-1 min-w-0"
                          >
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                                isActive
                                  ? 'bg-blue-600 text-white'
                                  : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                              }`}
                            >
                              {isActive && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                {info.title}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {info.subtitle}
                              </div>
                            </div>
                          </button>

                          {isActive && (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={activeIdx === 0}
                                onClick={() => moveWidget(id, -1)}
                                aria-label={`Move ${info.title} up`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-white dark:hover:bg-slate-800"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={activeIdx === draftWidgets.length - 1}
                                onClick={() => moveWidget(id, 1)}
                                aria-label={`Move ${info.title} down`}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30 hover:bg-white dark:hover:bg-slate-800"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleApply}
                className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {saving ? 'Saving...' : 'Save Layout'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
