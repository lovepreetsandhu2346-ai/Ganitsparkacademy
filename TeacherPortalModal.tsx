import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, LogOut, ShieldCheck, Sparkles, UserCheck, UserPlus, X, XCircle } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  type ApprovedTeacher,
  type TeacherRequest,
  type UserRole,
} from '../types/education';

interface TeacherPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
  userName: string;
  userEmail: string;
  myTeacherRequest: TeacherRequest | null;
  pendingRequests: TeacherRequest[];
  approvedTeachers: ApprovedTeacher[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSubmitTeacherRequest: (input: {
    name: string;
    qualification: string;
    classesTaught: string;
  }) => Promise<void>;
  onApproveTeacherRequest: (req: TeacherRequest) => Promise<void>;
  onApproveOwnerRequest: (req: TeacherRequest) => Promise<void>;
  onDeclineTeacherRequest: (req: TeacherRequest) => Promise<void>;
  onRevokeTeacher: (teacherUid: string) => Promise<void>;
  onSeedStarterPack: () => Promise<void>;
  hasFirestoreContent: boolean;
}

export const TeacherPortalModal: React.FC<TeacherPortalModalProps> = ({
  isOpen,
  onClose,
  role,
  userName,
  userEmail,
  myTeacherRequest,
  pendingRequests,
  approvedTeachers,
  onSignIn,
  onSignOut,
  onSubmitTeacherRequest,
  onApproveTeacherRequest,
  onApproveOwnerRequest,
  onDeclineTeacherRequest,
  onRevokeTeacher,
  onSeedStarterPack,
  hasFirestoreContent,
}) => {
  const [name, setName] = useState(userName || '');
  const [qualification, setQualification] = useState('M.Sc. Mathematics · Board Faculty');
  const [classesTaught, setClassesTaught] = useState('Classes 6–12');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState('');

  React.useEffect(() => {
    if (userName && !name) {
      setName(userName);
    }
  }, [userName, name]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    setSubmittingReq(true);
    try {
      await onSubmitTeacherRequest({
        name: name.trim().slice(0, BLUEPRINT_LIMITS.displayNameMax) || userName,
        qualification: qualification.trim().slice(0, BLUEPRINT_LIMITS.qualificationMax),
        classesTaught: classesTaught.trim().slice(0, 80) || 'Classes 6–12',
      });
      setFeedback('Teacher access request sent to the platform owner for approval.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleApprove = async (req: TeacherRequest) => {
    setBusyUid(req.uid);
    try {
      await onApproveTeacherRequest(req);
    } finally {
      setBusyUid(null);
    }
  };

  const handleApproveOwner = async (req: TeacherRequest) => {
    setBusyUid(req.uid);
    try {
      await onApproveOwnerRequest(req);
    } finally {
      setBusyUid(null);
    }
  };

  const isLeadership = role === 'owner' || role === 'cofounder';

  const handleDecline = async (req: TeacherRequest) => {
    setBusyUid(req.uid);
    try {
      await onDeclineTeacherRequest(req);
    } finally {
      setBusyUid(null);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setFeedback('');
    try {
      await onSeedStarterPack();
      setFeedback('Starter study notes, assignments, and quizzes published to Firestore.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Could not publish starter pack.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Account & Teacher Access Portal
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage student sign-in, teacher approval requests, and publishing permissions
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close account portal"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {role === 'guest' ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center space-y-4">
                  <UserCheck className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto" />
                  <div>
                    <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                      Sign in with Google
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">
                      Students can track Classes 6–12 courses, download notes, and save board quiz scores. Teachers like Ravi Jha can request publishing approval directly from here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    Continue with Google Sign-In
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {role === 'cofounder'
                          ? 'Co-Founder (Lovepreet Sandhu) · Full Approval & Publishing Authority'
                          : role === 'owner'
                          ? 'Owner (Ravi Jha) · Full Approval & Publishing Authority'
                          : role === 'teacher'
                          ? 'Approved Mathematics Teacher · Add & Remove Content'
                          : 'Student Account · View, Download & Course Tracking'}
                      </div>
                      <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {userName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{userEmail}</div>
                    </div>

                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>

                  {feedback && (
                    <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs font-medium text-blue-800 dark:text-blue-200">
                      {feedback}
                    </div>
                  )}

                  {/* Student -> Request Teacher Authority */}
                  {role === 'student' && (
                    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                      <div className="flex items-start gap-3">
                        <UserPlus className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                        <div>
                          <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
                            Are you a Mathematics Teacher (e.g., Ravi Jha)?
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            Students can only view and download notes. Submit a teacher request below so the platform owner can approve your authority to publish or remove notes, assignments, and quizzes.
                          </p>
                        </div>
                      </div>

                      {myTeacherRequest ? (
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            Request Status:{' '}
                            <span
                              className={
                                myTeacherRequest.status === 'pending'
                                  ? 'text-orange-600 dark:text-orange-400'
                                  : myTeacherRequest.status === 'approved'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }
                            >
                              {myTeacherRequest.status === 'pending'
                                ? 'Pending Owner Approval'
                                : myTeacherRequest.status === 'approved'
                                ? 'Approved (Refresh if needed)'
                                : 'Declined by Owner'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Submitted as {myTeacherRequest.name} · {myTeacherRequest.qualification}
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handleRequestSubmit} className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                Full Name
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={BLUEPRINT_LIMITS.displayNameMax}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g., Ravi Jha"
                                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                Classes Taught
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={classesTaught}
                                onChange={(e) => setClassesTaught(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                              Subject & Credentials
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={BLUEPRINT_LIMITS.qualificationMax}
                              value={qualification}
                              onChange={(e) => setQualification(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={submittingReq}
                            className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {submittingReq ? 'Sending Request...' : 'Request Teacher Authority'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Owner & Co-Founder Approval Queue */}
                  {isLeadership && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Ravi Jha Starter Curriculum Pack
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {hasFirestoreContent
                              ? 'Your Firestore database already has published materials.'
                              : 'Publish starter study notes, assignments, and board quizzes to Firestore in one click.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={handleSeed}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {seeding ? 'Publishing...' : 'Publish Starter Pack'}
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-orange-500" />
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                            Incoming Teacher Approval Requests ({pendingRequests.length})
                          </h3>
                        </div>

                        {pendingRequests.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                            No pending teacher requests right now. When a teacher like Ravi Jha logs in and requests access, their approval card appears here.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {pendingRequests.map((req) => (
                              <div
                                key={req.uid}
                                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3"
                              >
                                <div>
                                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                                    {req.name}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {req.email} · {req.qualification} · {req.classesTaught}
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {role === 'cofounder' && (
                                    <button
                                      type="button"
                                      disabled={busyUid === req.uid}
                                      onClick={() => handleApproveOwner(req)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                                    >
                                      <ShieldCheck className="w-3.5 h-3.5" />
                                      Approve as Owner
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={busyUid === req.uid}
                                    onClick={() => handleApprove(req)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Yes, Approve Teacher
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyUid === req.uid}
                                    onClick={() => handleDecline(req)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-semibold"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Decline
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                          Authorized Teachers ({approvedTeachers.length})
                        </h3>
                        {approvedTeachers.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            No additional teachers approved yet.
                          </p>
                        ) : (
                          approvedTeachers.map((t) => (
                            <div
                              key={t.uid}
                              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {t.name}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {t.email}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRevokeTeacher(t.uid)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                Revoke Access
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
