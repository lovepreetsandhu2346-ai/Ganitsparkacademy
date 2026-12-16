import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, Eye, FileText, Plus, Search, Trash2, X } from 'lucide-react';
import { downloadTextSheet } from '../data/curriculumSeed';
import { BLUEPRINT_LIMITS, type ClassLevel, type StudyNote } from '../types/education';

interface StudyNotesSectionProps {
  notes: StudyNote[];
  selectedClassFilter: ClassLevel | 'all';
  onChangeClassFilter: (cls: ClassLevel | 'all') => void;
  canManageContent: boolean;
  onCreateNote: (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    summary: string;
    formulas: string;
    content: string;
  }) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

export const StudyNotesSection: React.FC<StudyNotesSectionProps> = ({
  notes,
  selectedClassFilter,
  onChangeClassFilter,
  canManageContent,
  onCreateNote,
  onDeleteNote,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [readingNote, setReadingNote] = useState<StudyNote | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel>(10);
  const [topic, setTopic] = useState('');
  const [summary, setSummary] = useState('');
  const [formulas, setFormulas] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (selectedClassFilter !== 'all' && n.classLevel !== selectedClassFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.topic.toLowerCase().includes(q) ||
        n.authorName.toLowerCase().includes(q)
      );
    });
  }, [notes, selectedClassFilter, searchQuery]);

  const handleDownload = (note: StudyNote) => {
    const body = [
      `GANITSPARK MATHEMATICS STUDY NOTE`,
      `Title: ${note.title}`,
      `Class: ${note.classLevel} | Topic: ${note.topic}`,
      `Prepared By: ${note.authorName}`,
      `------------------------------------------------------------`,
      `SUMMARY`,
      note.summary,
      ``,
      `KEY FORMULAS & IDENTITIES`,
      note.formulas || 'N/A',
      ``,
      `DETAILED CONCEPTS`,
      note.content,
    ].join('\n');
    downloadTextSheet(`Class_${note.classLevel}_${note.title}.txt`, body);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const t = title.trim();
    const tp = topic.trim();
    const sm = summary.trim();
    const ct = content.trim();
    const fm = formulas.trim();

    if (t.length < BLUEPRINT_LIMITS.titleMin || t.length > BLUEPRINT_LIMITS.titleMax) {
      setFormError(`Title must be between ${BLUEPRINT_LIMITS.titleMin} and ${BLUEPRINT_LIMITS.titleMax} characters.`);
      return;
    }
    if (tp.length < BLUEPRINT_LIMITS.topicMin || tp.length > BLUEPRINT_LIMITS.topicMax) {
      setFormError(`Topic must be between ${BLUEPRINT_LIMITS.topicMin} and ${BLUEPRINT_LIMITS.topicMax} characters.`);
      return;
    }
    if (sm.length < BLUEPRINT_LIMITS.summaryMin || sm.length > BLUEPRINT_LIMITS.summaryMax) {
      setFormError(`Summary must be between ${BLUEPRINT_LIMITS.summaryMin} and ${BLUEPRINT_LIMITS.summaryMax} characters.`);
      return;
    }
    if (ct.length < BLUEPRINT_LIMITS.noteContentMin || ct.length > BLUEPRINT_LIMITS.noteContentMax) {
      setFormError(`Content must be between ${BLUEPRINT_LIMITS.noteContentMin} and ${BLUEPRINT_LIMITS.noteContentMax} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await onCreateNote({
        title: t,
        classLevel,
        topic: tp,
        summary: sm,
        formulas: fm.slice(0, BLUEPRINT_LIMITS.formulasMax),
        content: ct,
      });
      setTitle('');
      setTopic('');
      setSummary('');
      setFormulas('');
      setContent('');
      setIsComposerOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async (noteId: string) => {
    setBusyDeleteId(noteId);
    try {
      await onDeleteNote(noteId);
      setConfirmDeleteId(null);
    } finally {
      setBusyDeleteId(null);
    }
  };

  return (
    <section id="notes-section" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 tracking-wide">
            Curated by Ravi Jha & Mathematics Faculty
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-display text-slate-900 dark:text-white mt-1 [text-wrap:balance]">
            Study Notes & Formula Sheets
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or title..."
              className="pl-9 pr-4 py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-56"
            />
          </div>

          {canManageContent && (
            <button
              type="button"
              onClick={() => setIsComposerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Study Note
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => onChangeClassFilter('all')}
          className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            selectedClassFilter === 'all'
              ? 'text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {selectedClassFilter === 'all' && (
            <motion.span
              layoutId="notes-class-filter"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg"
            />
          )}
          <span className="relative z-10">All Classes</span>
        </button>
        {([6, 7, 8, 9, 10, 11, 12] as ClassLevel[]).map((cls) => {
          const active = selectedClassFilter === cls;
          return (
            <button
              key={cls}
              type="button"
              onClick={() => onChangeClassFilter(cls)}
              className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="notes-class-filter"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg"
                />
              )}
              <span className="relative z-10">Class {cls}</span>
            </button>
          );
        })}
      </div>

      {filteredNotes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No study notes match this filter yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try switching classes or clearing your search query.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredNotes.map((note, idx) => (
            <motion.article
              key={note.noteId}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2), ease: [0.16, 1, 0.3, 1] }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:border-blue-300 dark:hover:border-blue-700 hover:shadow-md transition-colors"
            >
              <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-500" />
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 tabular-nums">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    Class {note.classLevel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{note.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{note.authorName}</span>
                </div>

                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-2 leading-snug">
                  {note.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 line-clamp-3 leading-relaxed">
                  {note.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReadingNote(note)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Read Note
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(note)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>

                {canManageContent && !note.isStarterPreview && (
                  <div className="flex items-center gap-1.5">
                    {confirmDeleteId === note.noteId ? (
                      <>
                        <button
                          type="button"
                          disabled={busyDeleteId === note.noteId}
                          onClick={() => handleConfirmDelete(note.noteId)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          {busyDeleteId === note.noteId ? 'Removing...' : 'Confirm Remove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(note.noteId)}
                        aria-label={`Delete ${note.title}`}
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
          ))}
        </div>
      )}

      {/* Note Reader Modal (View & Download Only for Students) */}
      <AnimatePresence>
        {readingNote && (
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
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">
                      Class {readingNote.classLevel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{readingNote.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>By {readingNote.authorName}</span>
                  </div>
                  <h3 className="text-xl font-bold font-display text-slate-900 dark:text-white mt-1">
                    {readingNote.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReadingNote(null)}
                  aria-label="Close note reader"
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {readingNote.summary}
                </p>

                {readingNote.formulas && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-semibold text-orange-600 dark:text-orange-400 mb-2">
                      Key Formulas & Identities
                    </div>
                    <pre className="text-xs sm:text-sm font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {readingNote.formulas}
                    </pre>
                  </div>
                )}

                <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {readingNote.content}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Read-only student access · Download for offline revision
                </span>
                <button
                  type="button"
                  onClick={() => handleDownload(readingNote)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Download Sheet
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Teacher / Owner Add Study Note Modal */}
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
                  Publish New Mathematics Study Note
                </h3>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  aria-label="Close note composer"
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
                      Note Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.titleMax}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Coordinate Geometry Section Formula Guide"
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Chapter / Topic
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.topicMax}
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="e.g., Coordinate Geometry"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Short Summary
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.summaryMax}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Brief overview for students..."
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Key Formulas & Theorems
                  </label>
                  <textarea
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.formulasMax}
                    value={formulas}
                    onChange={(e) => setFormulas(e.target.value)}
                    placeholder="Distance = √((x₂ - x₁)² + (y₂ - y₁)²)"
                    className="w-full px-3.5 py-2 rounded-xl text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Detailed Study Content
                  </label>
                  <textarea
                    rows={5}
                    required
                    maxLength={BLUEPRINT_LIMITS.noteContentMax}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write step-by-step explanations, worked examples, and board tips..."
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
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                >
                  {submitting ? 'Publishing...' : 'Publish Note'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
