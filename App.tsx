import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  LayoutGrid,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  db,
  generateSafeId,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  BLUEPRINT_LIMITS,
  CO_FOUNDER_EMAIL,
  CO_FOUNDER_NAME,
  DEFAULT_WIDGETS,
  OWNER_NAME,
  type ApprovedTeacher,
  type AssignmentSubmission,
  type BoardQuiz,
  type ClassLevel,
  type CourseProgress,
  type ExamBoard,
  type MathAssignment,
  type QuizAttempt,
  type QuizQuestion,
  type StudyNote,
  type TeacherRequest,
  type UserProfile,
  type UserRole,
  type WidgetId,
} from './types/education';
import {
  CLASS_SYLLABUS,
  downloadTextSheet,
  STARTER_ASSIGNMENTS,
  STARTER_NOTES,
  STARTER_QUIZZES,
  STUDIO_IMAGES,
} from './data/curriculumSeed';
import { MathVisualizerWidget } from './components/MathVisualizerWidget';
import { CustomizeDashboardModal } from './components/CustomizeDashboardModal';
import { CourseTrackerSection } from './components/CourseTrackerSection';
import { StudyNotesSection } from './components/StudyNotesSection';
import { AssignmentsSection } from './components/AssignmentsSection';
import { BoardQuizzesSection } from './components/BoardQuizzesSection';
import { TeacherPortalModal } from './components/TeacherPortalModal';

export default function App() {
  // Theme state synced with html.dark
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('ganitspark_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('ganitspark_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('ganitspark_theme', 'light');
    }
  }, [darkMode]);

  // Auth & Role state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('guest');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string>('');

  // Workspace preferences (synced to Firestore when signed in, localStorage for guests)
  const [selectedClass, setSelectedClass] = useState<ClassLevel>(() => {
    const saved = Number(localStorage.getItem('ganitspark_class'));
    return saved >= 6 && saved <= 12 ? (saved as ClassLevel) : 10;
  });
  const [board, setBoard] = useState<ExamBoard>('CBSE');
  const [widgets, setWidgets] = useState<WidgetId[]>(() => {
    try {
      const saved = localStorage.getItem('ganitspark_widgets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed as WidgetId[];
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_WIDGETS;
  });
  const [contentClassFilter, setContentClassFilter] = useState<ClassLevel | 'all'>('all');

  // Curriculum & User Data
  const [firestoreNotes, setFirestoreNotes] = useState<StudyNote[]>([]);
  const [firestoreAssignments, setFirestoreAssignments] = useState<MathAssignment[]>([]);
  const [firestoreQuizzes, setFirestoreQuizzes] = useState<BoardQuiz[]>([]);
  const [progressByCourse, setProgressByCourse] = useState<Record<string, CourseProgress>>({});
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [submissionsById, setSubmissionsById] = useState<Record<string, AssignmentSubmission>>({});

  // Teacher Approval Data
  const [myTeacherRequest, setMyTeacherRequest] = useState<TeacherRequest | null>(null);
  const [pendingRequests, setPendingRequests] = useState<TeacherRequest[]>([]);
  const [approvedTeachers, setApprovedTeachers] = useState<ApprovedTeacher[]>([]);

  // Modals
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [isPortalOpen, setIsPortalOpen] = useState(false);

  // Startup connection validation
  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setRole('guest');
        setProfile(null);
        setMyTeacherRequest(null);
        setPendingRequests([]);
        setApprovedTeachers([]);
        setProgressByCourse({});
        setQuizAttempts([]);
        setSubmissionsById({});
        setFirestoreNotes([]);
        setFirestoreAssignments([]);
        setFirestoreQuizzes([]);
        setAuthReady(true);
        return;
      }

      try {
        // Resolve Role: Co-Founder -> Owner -> Teacher -> Student
        let resolvedRole: UserRole = 'student';
        if (user.email === CO_FOUNDER_EMAIL && user.emailVerified) {
          resolvedRole = 'cofounder';
        } else {
          try {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            if (adminDoc.exists()) {
              resolvedRole = 'owner';
            } else {
              const teacherDoc = await getDoc(doc(db, 'teachers', user.uid));
              if (teacherDoc.exists()) {
                resolvedRole = 'teacher';
              }
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, `teachers/${user.uid}`);
          }
        }
        setRole(resolvedRole);

        // Load or create UserProfile
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile(data);
            setSelectedClass(data.classLevel);
            setBoard(data.board);
            if (Array.isArray(data.dashboardWidgets) && data.dashboardWidgets.length > 0) {
              setWidgets(data.dashboardWidgets);
            }
          } else {
            const initialProfile: UserProfile = {
              uid: user.uid,
              displayName: (user.displayName || user.email?.split('@')[0] || 'Student').slice(
                0,
                BLUEPRINT_LIMITS.displayNameMax
              ),
              email: user.email || '',
              classLevel: selectedClass,
              board: 'CBSE',
              dashboardWidgets: DEFAULT_WIDGETS,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(userRef, initialProfile);
            setProfile(initialProfile);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Subscribe to Notes, Assignments, Quizzes when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const isFaculty = role === 'owner' || role === 'cofounder' || role === 'teacher';

    const notesQ = isFaculty
      ? query(collection(db, 'notes'), orderBy('createdAt', 'desc'), limit(40))
      : query(
          collection(db, 'notes'),
          where('isPublished', '==', true),
          limit(40)
        );
    const unsubNotes = onSnapshot(
      notesQ,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as StudyNote);
        setFirestoreNotes(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notes')
    );

    const assignQ = isFaculty
      ? query(collection(db, 'assignments'), orderBy('createdAt', 'desc'), limit(40))
      : query(
          collection(db, 'assignments'),
          where('isPublished', '==', true),
          limit(40)
        );
    const unsubAssign = onSnapshot(
      assignQ,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as MathAssignment);
        setFirestoreAssignments(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'assignments')
    );

    const quizzesQ = isFaculty
      ? query(collection(db, 'quizzes'), orderBy('createdAt', 'desc'), limit(30))
      : query(
          collection(db, 'quizzes'),
          where('isPublished', '==', true),
          limit(30)
        );
    const unsubQuizzes = onSnapshot(
      quizzesQ,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as BoardQuiz);
        setFirestoreQuizzes(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'quizzes')
    );

    return () => {
      unsubNotes();
      unsubAssign();
      unsubQuizzes();
    };
  }, [authReady, firebaseUser, role]);

  // Subscribe to Student Progress, Quiz Attempts, Assignment Submissions, and Own Teacher Request
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const progQ = query(
      collection(db, 'users', uid, 'progress'),
      where('uid', '==', uid),
      limit(15)
    );
    const unsubProg = onSnapshot(
      progQ,
      (snap) => {
        const next: Record<string, CourseProgress> = {};
        snap.docs.forEach((d) => {
          const item = d.data() as CourseProgress;
          next[item.courseId] = item;
        });
        setProgressByCourse(next);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/progress`)
    );

    const attQ = query(
      collection(db, 'users', uid, 'quizAttempts'),
      where('uid', '==', uid),
      limit(30)
    );
    const unsubAtt = onSnapshot(
      attQ,
      (snap) => {
        setQuizAttempts(snap.docs.map((d) => d.data() as QuizAttempt));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/quizAttempts`)
    );

    const subQ = query(
      collection(db, 'users', uid, 'assignmentSubmissions'),
      where('uid', '==', uid),
      limit(40)
    );
    const unsubSub = onSnapshot(
      subQ,
      (snap) => {
        const next: Record<string, AssignmentSubmission> = {};
        snap.docs.forEach((d) => {
          const item = d.data() as AssignmentSubmission;
          next[item.assignmentId] = item;
        });
        setSubmissionsById(next);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/assignmentSubmissions`)
    );

    const reqRef = doc(db, 'teacherRequests', uid);
    const unsubReq = onSnapshot(
      reqRef,
      (snap) => {
        setMyTeacherRequest(snap.exists() ? (snap.data() as TeacherRequest) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `teacherRequests/${uid}`)
    );

    return () => {
      unsubProg();
      unsubAtt();
      unsubSub();
      unsubReq();
    };
  }, [authReady, firebaseUser]);

  // Listen to Teacher Doc live so an approved student upgrades to 'teacher' without reload
  useEffect(() => {
    if (!authReady || !firebaseUser || role === 'owner' || role === 'cofounder') return;
    const uid = firebaseUser.uid;
    const unsubTeacher = onSnapshot(
      doc(db, 'teachers', uid),
      (snap) => {
        setRole(snap.exists() ? 'teacher' : 'student');
      },
      (err) => handleFirestoreError(err, OperationType.GET, `teachers/${uid}`)
    );
    return unsubTeacher;
  }, [authReady, firebaseUser, role]);

  // Leadership Subscriptions: Pending Teacher Requests & Approved Teachers
  useEffect(() => {
    if (!authReady || !firebaseUser || (role !== 'owner' && role !== 'cofounder')) return;

    const reqsQ = query(
      collection(db, 'teacherRequests'),
      where('status', '==', 'pending'),
      limit(30)
    );
    const unsubReqs = onSnapshot(
      reqsQ,
      (snap) => {
        setPendingRequests(snap.docs.map((d) => d.data() as TeacherRequest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'teacherRequests')
    );

    const teachersQ = query(collection(db, 'teachers'), limit(30));
    const unsubTeachers = onSnapshot(
      teachersQ,
      (snap) => {
        setApprovedTeachers(snap.docs.map((d) => d.data() as ApprovedTeacher));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'teachers')
    );

    return () => {
      unsubReqs();
      unsubTeachers();
    };
  }, [authReady, firebaseUser, role]);

  const isLeadership = role === 'owner' || role === 'cofounder';
  const canManageContent = isLeadership || role === 'teacher';

  const displayedNotes = useMemo(
    () => (firestoreNotes.length > 0 ? firestoreNotes : STARTER_NOTES),
    [firestoreNotes]
  );
  const displayedAssignments = useMemo(
    () => (firestoreAssignments.length > 0 ? firestoreAssignments : STARTER_ASSIGNMENTS),
    [firestoreAssignments]
  );
  const displayedQuizzes = useMemo(
    () => (firestoreQuizzes.length > 0 ? firestoreQuizzes : STARTER_QUIZZES),
    [firestoreQuizzes]
  );

  // Handlers
  const handleSignIn = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      setIsPortalOpen(false);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setIsPortalOpen(false);
  }, []);

  const handleSelectClass = async (cls: ClassLevel) => {
    setSelectedClass(cls);
    localStorage.setItem('ganitspark_class', String(cls));
    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          classLevel: cls,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const handleSaveDashboardPrefs = async (
    nextWidgets: WidgetId[],
    nextClass: ClassLevel,
    nextBoard: ExamBoard
  ) => {
    setWidgets(nextWidgets);
    setSelectedClass(nextClass);
    setBoard(nextBoard);
    localStorage.setItem('ganitspark_widgets', JSON.stringify(nextWidgets));
    localStorage.setItem('ganitspark_class', String(nextClass));

    if (firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          dashboardWidgets: nextWidgets,
          classLevel: nextClass,
          board: nextBoard,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const handleToggleTopic = async (cls: ClassLevel, topicName: string) => {
    if (!firebaseUser) return;
    const info = CLASS_SYLLABUS[cls];
    const courseId = info.courseId;
    const existing = progressByCourse[courseId];
    const prevTopics = existing?.completedTopics ?? [];
    const nextTopics = prevTopics.includes(topicName)
      ? prevTopics.filter((t) => t !== topicName)
      : [...prevTopics, topicName];
    const masteryPercent = Math.round((nextTopics.length / info.chapters.length) * 100);
    const path = `users/${firebaseUser.uid}/progress/${courseId}`;

    try {
      if (existing) {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'progress', courseId), {
          completedTopics: nextTopics,
          masteryPercent,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'progress', courseId), {
          courseId,
          uid: firebaseUser.uid,
          classLevel: cls,
          completedTopics: nextTopics,
          studyMinutes: 0,
          masteryPercent,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleLogStudyMinutes = async (cls: ClassLevel, minutes: number) => {
    if (!firebaseUser) return;
    const info = CLASS_SYLLABUS[cls];
    const courseId = info.courseId;
    const existing = progressByCourse[courseId];
    const nextMinutes = Math.min(100000, (existing?.studyMinutes ?? 0) + minutes);
    const path = `users/${firebaseUser.uid}/progress/${courseId}`;

    try {
      if (existing) {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'progress', courseId), {
          studyMinutes: nextMinutes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'progress', courseId), {
          courseId,
          uid: firebaseUser.uid,
          classLevel: cls,
          completedTopics: [],
          studyMinutes: nextMinutes,
          masteryPercent: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleCreateNote = async (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    summary: string;
    formulas: string;
    content: string;
  }) => {
    if (!firebaseUser || !canManageContent) return;
    const noteId = generateSafeId('note');
    const authorName = (profile?.displayName || firebaseUser.displayName || 'Faculty').slice(
      0,
      BLUEPRINT_LIMITS.displayNameMax
    );
    try {
      await setDoc(doc(db, 'notes', noteId), {
        noteId,
        title: input.title,
        classLevel: input.classLevel,
        topic: input.topic,
        summary: input.summary,
        formulas: input.formulas,
        content: input.content,
        authorId: firebaseUser.uid,
        authorName,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notes/${noteId}`);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!firebaseUser || !canManageContent) return;
    try {
      await deleteDoc(doc(db, 'notes', noteId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notes/${noteId}`);
    }
  };

  const handleCreateAssignment = async (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    difficulty: 'Foundation' | 'Standard' | 'Board Challenge';
    dueDateLabel: string;
    instructions: string;
    problems: string;
  }) => {
    if (!firebaseUser || !canManageContent) return;
    const assignmentId = generateSafeId('assign');
    const authorName = (profile?.displayName || firebaseUser.displayName || 'Faculty').slice(
      0,
      BLUEPRINT_LIMITS.displayNameMax
    );
    try {
      await setDoc(doc(db, 'assignments', assignmentId), {
        assignmentId,
        title: input.title,
        classLevel: input.classLevel,
        topic: input.topic,
        difficulty: input.difficulty,
        dueDateLabel: input.dueDateLabel,
        instructions: input.instructions,
        problems: input.problems,
        authorId: firebaseUser.uid,
        authorName,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `assignments/${assignmentId}`);
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!firebaseUser || !canManageContent) return;
    try {
      await deleteDoc(doc(db, 'assignments', assignmentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `assignments/${assignmentId}`);
    }
  };

  const handleSaveSubmission = async (
    assignmentId: string,
    status: 'in_progress' | 'completed',
    studentNotes: string
  ) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}/assignmentSubmissions/${assignmentId}`;
    const existing = submissionsById[assignmentId];
    try {
      if (existing) {
        await updateDoc(doc(db, 'users', firebaseUser.uid, 'assignmentSubmissions', assignmentId), {
          status,
          studentNotes,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'assignmentSubmissions', assignmentId), {
          assignmentId,
          uid: firebaseUser.uid,
          status,
          studentNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleCreateQuiz = async (input: {
    title: string;
    classLevel: ClassLevel;
    topic: string;
    durationMinutes: number;
    examTag: string;
    questions: QuizQuestion[];
  }) => {
    if (!firebaseUser || !canManageContent) return;
    const quizId = generateSafeId('quiz');
    const authorName = (profile?.displayName || firebaseUser.displayName || 'Faculty').slice(
      0,
      BLUEPRINT_LIMITS.displayNameMax
    );
    try {
      await setDoc(doc(db, 'quizzes', quizId), {
        quizId,
        title: input.title,
        classLevel: input.classLevel,
        topic: input.topic,
        durationMinutes: input.durationMinutes,
        examTag: input.examTag,
        questions: input.questions,
        authorId: firebaseUser.uid,
        authorName,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `quizzes/${quizId}`);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!firebaseUser || !canManageContent) return;
    try {
      await deleteDoc(doc(db, 'quizzes', quizId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `quizzes/${quizId}`);
    }
  };

  const handleSaveQuizAttempt = async (input: {
    quizId: string;
    quizTitle: string;
    classLevel: ClassLevel;
    score: number;
    totalQuestions: number;
    correctCount: number;
  }) => {
    if (!firebaseUser) return;
    const attemptId = generateSafeId('attempt');
    const path = `users/${firebaseUser.uid}/quizAttempts/${attemptId}`;
    try {
      await setDoc(doc(db, 'users', firebaseUser.uid, 'quizAttempts', attemptId), {
        attemptId,
        uid: firebaseUser.uid,
        quizId: input.quizId,
        quizTitle: input.quizTitle,
        classLevel: input.classLevel,
        score: input.score,
        totalQuestions: input.totalQuestions,
        correctCount: input.correctCount,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSubmitTeacherRequest = async (input: {
    name: string;
    qualification: string;
    classesTaught: string;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await setDoc(doc(db, 'teacherRequests', uid), {
        uid,
        name: input.name,
        email: firebaseUser.email || '',
        qualification: input.qualification,
        classesTaught: input.classesTaught,
        status: 'pending',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `teacherRequests/${uid}`);
    }
  };

  const handleApproveTeacherRequest = async (req: TeacherRequest) => {
    if (!firebaseUser || !isLeadership) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'teacherRequests', req.uid), {
      status: 'approved',
      reviewedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teachers', req.uid), {
      uid: req.uid,
      name: req.name,
      email: req.email,
      approvedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `teachers/${req.uid}`);
    }
  };

  const handleApproveOwnerRequest = async (req: TeacherRequest) => {
    if (!firebaseUser || role !== 'cofounder') return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'teacherRequests', req.uid), {
      status: 'approved',
      reviewedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teachers', req.uid), {
      uid: req.uid,
      name: req.name,
      email: req.email,
      approvedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'admins', req.uid), {
      uid: req.uid,
      name: req.name,
      email: req.email,
      approvedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
      createdAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${req.uid}`);
    }
  };

  const handleDeclineTeacherRequest = async (req: TeacherRequest) => {
    if (!firebaseUser || !isLeadership) return;
    try {
      await updateDoc(doc(db, 'teacherRequests', req.uid), {
        status: 'declined',
        reviewedBy: firebaseUser.email || CO_FOUNDER_EMAIL,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `teacherRequests/${req.uid}`);
    }
  };

  const handleRevokeTeacher = async (teacherUid: string) => {
    if (!firebaseUser || !isLeadership) return;
    try {
      await deleteDoc(doc(db, 'teachers', teacherUid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teachers/${teacherUid}`);
    }
  };

  const handleSeedStarterPack = async () => {
    if (!firebaseUser || !isLeadership) return;
    const existingNotes = await getDocs(query(collection(db, 'notes'), limit(1)));
    const batch = writeBatch(db);
    if (existingNotes.empty) {
      STARTER_NOTES.forEach((n) => {
        const id = generateSafeId('note');
        batch.set(doc(db, 'notes', id), {
          noteId: id,
          title: n.title,
          classLevel: n.classLevel,
          topic: n.topic,
          summary: n.summary,
          formulas: n.formulas,
          content: n.content,
          authorId: firebaseUser.uid,
          authorName: 'Ravi Jha',
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      STARTER_ASSIGNMENTS.forEach((a) => {
        const id = generateSafeId('assign');
        batch.set(doc(db, 'assignments', id), {
          assignmentId: id,
          title: a.title,
          classLevel: a.classLevel,
          topic: a.topic,
          difficulty: a.difficulty,
          dueDateLabel: a.dueDateLabel,
          instructions: a.instructions,
          problems: a.problems,
          authorId: firebaseUser.uid,
          authorName: 'Ravi Jha',
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      STARTER_QUIZZES.forEach((q) => {
        const id = generateSafeId('quiz');
        batch.set(doc(db, 'quizzes', id), {
          quizId: id,
          title: q.title,
          classLevel: q.classLevel,
          topic: q.topic,
          durationMinutes: q.durationMinutes,
          examTag: q.examTag,
          questions: q.questions,
          authorId: firebaseUser.uid,
          authorName: 'Ravi Jha',
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'starter_pack');
      }
    }
  };

  // Derived Dashboard Metrics
  const activeSyllabus = CLASS_SYLLABUS[selectedClass];
  const activeCourseProgress = progressByCourse[activeSyllabus.courseId];
  const activeMastery = activeCourseProgress?.masteryPercent ?? 0;
  const totalStudyHours = (
    Object.values(progressByCourse).reduce((acc, p) => acc + (p.studyMinutes || 0), 0) / 60
  ).toFixed(1);
  const averageQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.score, 0) / quizAttempts.length)
      : null;

  const renderWidget = (id: WidgetId) => {
    switch (id) {
      case 'course_progress': {
        const wRadius = 22;
        const wCirc = 2 * Math.PI * wRadius;
        const wOffset = wCirc - (activeMastery / 100) * wCirc;
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -3 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
          >
            <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500" />
            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">
                      Class {selectedClass} · {board}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {activeCourseProgress?.completedTopics.length ?? 0}/{activeSyllabus.chapters.length} Chapters
                    </span>
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-2">
                    {activeSyllabus.trackTitle}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    {activeSyllabus.focusSummary}
                  </p>
                </div>

                <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                  <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                    <circle
                      cx="28"
                      cy="28"
                      r={wRadius}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="28"
                      cy="28"
                      r={wRadius}
                      fill="none"
                      stroke="url(#masteryGrad)"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={wCirc}
                      initial={{ strokeDashoffset: wCirc }}
                      animate={{ strokeDashoffset: wOffset }}
                      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <defs>
                      <linearGradient id="masteryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="100%" stopColor="#10B981" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                    {activeMastery}%
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${activeMastery}%` }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full"
                  />
                </div>
                <a
                  href="#courses-section"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Open Chapter Checklist
                </a>
              </div>
            </div>
          </motion.div>
        );
      }

      case 'math_lab':
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-2"
          >
            <MathVisualizerWidget />
          </motion.div>
        );

      case 'recent_notes':
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Latest Study Notes
                </h3>
                <a
                  href="#notes-section"
                  className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View All
                </a>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedNotes.slice(0, 3).map((n) => (
                  <div key={n.noteId} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {n.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Class {n.classLevel} · {n.topic}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextSheet(
                          `Class_${n.classLevel}_${n.title}.txt`,
                          `${n.title}\n\n${n.formulas}\n\n${n.content}`
                        )
                      }
                      aria-label={`Download ${n.title}`}
                      className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              {canManageContent
                ? 'Teacher mode active: add or remove notes below'
                : 'Read & download access enabled for all students'}
            </div>
          </motion.div>
        );

      case 'assignments_due':
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Practice Assignments
                </h3>
                <a
                  href="#assignments-section"
                  className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                >
                  Open Sets
                </a>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedAssignments.slice(0, 3).map((a) => {
                  const done = submissionsById[a.assignmentId]?.status === 'completed';
                  return (
                    <div key={a.assignmentId} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {a.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          Class {a.classLevel} · {a.difficulty}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          done
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {done ? 'Done' : a.dueDateLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
              <ClipboardList className="w-3.5 h-3.5 text-violet-500" />
              <span>
                {Object.values(submissionsById).filter((s) => s.status === 'completed').length}{' '}
                assignments completed
              </span>
            </div>
          </motion.div>
        );

      case 'quiz_readiness':
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                  Board Quiz Readiness
                </h3>
                <Award className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="mt-4 flex items-baseline gap-2 tabular-nums">
                <span className="text-3xl font-extrabold font-display text-slate-900 dark:text-white">
                  {averageQuizScore !== null ? `${averageQuizScore}%` : '--'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  avg across {quizAttempts.length} attempt{quizAttempts.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Timed board mock tests include worked solutions immediately on submission.
              </p>
            </div>
            <a
              href="#quizzes-section"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              Take a Practice Quiz
            </a>
          </motion.div>
        );

      case 'faculty_desk':
        return (
          <motion.div
            key={id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                Leadership & Faculty
              </div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white mt-1">
                {OWNER_NAME} & {CO_FOUNDER_NAME}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                Owner: {OWNER_NAME} (Lead Maths Teacher) · Co-Founder: {CO_FOUNDER_NAME}. Structured notes, worksheets, and board quizzes for Classes 6–12.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Role:{' '}
                <strong className="text-slate-900 dark:text-white capitalize">
                  {role === 'cofounder' ? 'Co-Founder' : role}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setIsPortalOpen(true)}
                className="px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {isLeadership
                  ? `Approvals (${pendingRequests.length})`
                  : role === 'guest'
                  ? 'Sign In / Teacher Request'
                  : role === 'teacher'
                  ? 'Faculty Status'
                  : 'Apply as Teacher'}
              </button>
            </div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 bg-math-grid text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Bar Contract: Strictly 3 Zones */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#overview-section"
            className="text-xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            GanitSpark
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#overview-section"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#courses-section"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Courses
            </a>
            <a
              href="#notes-section"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Notes
            </a>
            <a
              href="#assignments-section"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Assignments
            </a>
            <a
              href="#quizzes-section"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Quizzes
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <button
            type="button"
            onClick={() => setIsPortalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-36">
              {firebaseUser
                ? profile?.displayName || firebaseUser.displayName || 'Account'
                : 'Student Login'}
            </span>
          </button>
        </div>
      </header>

      {/* Workspace Control Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Active Track:
            </span>
            {([6, 7, 8, 9, 10, 11, 12] as ClassLevel[]).map((cls) => {
              const active = selectedClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => handleSelectClass(cls)}
                  className={`relative px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="toolbar-class-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-gradient-to-r from-orange-500 to-amber-500 rounded-lg"
                    />
                  )}
                  <span className="relative z-10">Cl. {cls}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isLeadership && (
              <button
                type="button"
                onClick={() => setIsPortalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-900 text-orange-700 dark:text-orange-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Teacher Approvals ({pendingRequests.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Customize Dashboard
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-blue-600" />}
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-14">
        {authError && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-sm text-rose-700 dark:text-rose-200">
            {authError}
          </div>
        )}

        {/* Hero Section */}
        <section id="overview-section" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 sm:p-9 flex flex-col justify-between gap-6 shadow-xs"
            >
              {/* Kinetic SVG Mathematical Curve Backdrop */}
              <svg
                viewBox="0 0 420 140"
                className="pointer-events-none absolute -bottom-2 right-0 w-72 sm:w-96 opacity-20 dark:opacity-25"
                aria-hidden="true"
              >
                <motion.path
                  d="M 10 120 Q 110 10, 210 75 T 410 25"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.path
                  d="M 10 95 Q 140 145, 250 50 T 410 85"
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.4, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>

              <div className="relative z-10 space-y-4">
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex flex-wrap items-center gap-2">
                  <span>Owner: {OWNER_NAME}</span>
                  <span aria-hidden="true">·</span>
                  <span>Co-Founder: {CO_FOUNDER_NAME}</span>
                  <span aria-hidden="true">·</span>
                  <span>Classes 6–12 · {board} Board</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight text-slate-900 dark:text-white leading-[1.08] [text-wrap:balance]">
                  Master Board Mathematics with{' '}
                  <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-orange-500 dark:from-blue-400 dark:via-indigo-400 dark:to-orange-400 bg-clip-text text-transparent">
                    Clarity &amp; Momentum
                  </span>
                </h1>

                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Track your Class 6 to Class 12 syllabus chapter by chapter, study downloadable formula sheets prepared by Ravi Jha, complete problem assignments, and test your speed with timed board exam quizzes.
                </p>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-3 pt-2">
                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  href="#courses-section"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-4 h-4" />
                  Track Class {selectedClass} Course
                </motion.a>
                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  href="#quizzes-section"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <Award className="w-4 h-4" />
                  Start Board Quiz
                </motion.a>
                {!firebaseUser && (
                  <motion.button
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => setIsPortalOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign In / Teacher Request
                  </motion.button>
                )}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.34, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-72 group shadow-xs"
            >
              <img
                src={STUDIO_IMAGES.hero}
                alt="Mathematics drafting studio with compass, parabola graphs, and polyhedra"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <div className="text-xs font-medium text-orange-300">
                  Interactive Learning &amp; Faculty Curation
                </div>
                <div className="text-lg font-bold font-display mt-1">
                  Structured Notes, Problem Sets &amp; Timed Mock Tests
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column KPI strip below hero split */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.16 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="h-1 w-full bg-gradient-to-r from-blue-600 to-cyan-500" />
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Active Class Mastery
                </div>
                <div className="text-2xl font-extrabold font-display text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
                  {activeMastery}%
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  Class {selectedClass} ({board})
                </div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.16 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="h-1 w-full bg-gradient-to-r from-orange-500 to-amber-400" />
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Study Time Logged
                </div>
                <div className="text-2xl font-extrabold font-display text-orange-500 mt-1 tabular-nums">
                  {totalStudyHours} hrs
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Synced across all classes
                </div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.16 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="h-1 w-full bg-gradient-to-r from-violet-600 to-fuchsia-500" />
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Published Materials
                </div>
                <div className="text-2xl font-extrabold font-display text-violet-600 dark:text-violet-400 mt-1 tabular-nums">
                  {displayedNotes.length + displayedAssignments.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {displayedNotes.length} notes · {displayedAssignments.length} sets
                </div>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -3 }}
              transition={{ duration: 0.16 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
            >
              <div className="h-1 w-full bg-gradient-to-r from-emerald-500 to-teal-400" />
              <div className="p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Quiz Average
                </div>
                <div className="text-2xl font-extrabold font-display text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                  {averageQuizScore !== null ? `${averageQuizScore}%` : 'Ready'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {displayedQuizzes.length} board quizzes available
                </div>
              </div>
            </motion.div>
          </div>

          {/* 3-Track Visual Curriculum Showcase */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                label: 'Classes 6–8 · Foundation Track',
                title: 'Number Systems, Linear Equations & Algebra',
                image: STUDIO_IMAGES.algebra,
                targetClass: 8 as ClassLevel,
                accent: 'text-amber-300',
              },
              {
                label: 'Classes 9–10 · Board Sprint',
                title: 'Euclidean Proofs, Quadratics & Trigonometry',
                image: STUDIO_IMAGES.geometry,
                targetClass: 10 as ClassLevel,
                accent: 'text-emerald-300',
              },
              {
                label: 'Classes 11–12 · Senior Calculus',
                title: 'Matrices, Derivatives, Integrals & Vectors',
                image: STUDIO_IMAGES.calculus,
                targetClass: 12 as ClassLevel,
                accent: 'text-sky-300',
              },
            ].map((track) => (
              <motion.a
                key={track.label}
                href="#courses-section"
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => handleSelectClass(track.targetClass)}
                className="relative h-44 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 group shadow-xs block"
              >
                <img
                  src={track.image}
                  alt={track.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/50 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5">
                  <div className={`text-xs font-semibold ${track.accent}`}>{track.label}</div>
                  <div className="text-base font-bold font-display text-white mt-0.5 leading-snug">
                    {track.title}
                  </div>
                </div>
              </motion.a>
            ))}
          </div>
        </section>

        {/* Customizable Dashboard Widgets Grid */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <LayoutGrid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-xl sm:text-2xl font-bold font-display text-slate-900 dark:text-white">
                Your Customizable Dashboard
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsCustomizeOpen(true)}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Reorder or toggle widgets
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {widgets.map((widgetId) => renderWidget(widgetId))}
          </div>
        </section>

        {/* Course Tracking Section */}
        <CourseTrackerSection
          selectedClass={selectedClass}
          onSelectClass={handleSelectClass}
          progressByCourse={progressByCourse}
          isSignedIn={Boolean(firebaseUser)}
          onToggleTopic={handleToggleTopic}
          onLogStudyMinutes={handleLogStudyMinutes}
          onRequireAuth={() => setIsPortalOpen(true)}
        />

        {/* Study Notes Section */}
        <StudyNotesSection
          notes={displayedNotes}
          selectedClassFilter={contentClassFilter}
          onChangeClassFilter={setContentClassFilter}
          canManageContent={canManageContent}
          onCreateNote={handleCreateNote}
          onDeleteNote={handleDeleteNote}
        />

        {/* Mathematics Assignments Section */}
        <AssignmentsSection
          assignments={displayedAssignments}
          selectedClassFilter={contentClassFilter}
          submissionsById={submissionsById}
          isSignedIn={Boolean(firebaseUser)}
          canManageContent={canManageContent}
          onCreateAssignment={handleCreateAssignment}
          onDeleteAssignment={handleDeleteAssignment}
          onSaveSubmission={handleSaveSubmission}
          onRequireAuth={() => setIsPortalOpen(true)}
        />

        {/* Board Practice Quizzes Section */}
        <BoardQuizzesSection
          quizzes={displayedQuizzes}
          selectedClassFilter={contentClassFilter}
          attempts={quizAttempts}
          isSignedIn={Boolean(firebaseUser)}
          canManageContent={canManageContent}
          onSaveAttempt={handleSaveQuizAttempt}
          onCreateQuiz={handleCreateQuiz}
          onDeleteQuiz={handleDeleteQuiz}
          onRequireAuth={() => setIsPortalOpen(true)}
        />
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 mt-16 bg-white dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-medium text-slate-700 dark:text-slate-300">
            GanitSpark · Owner: {OWNER_NAME} · Co-Founder: {CO_FOUNDER_NAME}
          </div>
          <div className="flex items-center gap-5">
            <a href="#courses-section" className="hover:text-slate-900 dark:hover:text-white">
              Courses
            </a>
            <a href="#notes-section" className="hover:text-slate-900 dark:hover:text-white">
              Notes
            </a>
            <a href="#quizzes-section" className="hover:text-slate-900 dark:hover:text-white">
              Board Quizzes
            </a>
            <button
              type="button"
              onClick={() => setIsPortalOpen(true)}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Teacher Access
            </button>
          </div>
        </div>
      </footer>

      <CustomizeDashboardModal
        isOpen={isCustomizeOpen}
        onClose={() => setIsCustomizeOpen(false)}
        widgets={widgets}
        classLevel={selectedClass}
        board={board}
        onSave={handleSaveDashboardPrefs}
      />

      <TeacherPortalModal
        isOpen={isPortalOpen}
        onClose={() => setIsPortalOpen(false)}
        role={role}
        userName={profile?.displayName || firebaseUser?.displayName || ''}
        userEmail={firebaseUser?.email || ''}
        myTeacherRequest={myTeacherRequest}
        pendingRequests={pendingRequests}
        approvedTeachers={approvedTeachers}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSubmitTeacherRequest={handleSubmitTeacherRequest}
        onApproveTeacherRequest={handleApproveTeacherRequest}
        onApproveOwnerRequest={handleApproveOwnerRequest}
        onDeclineTeacherRequest={handleDeclineTeacherRequest}
        onRevokeTeacher={handleRevokeTeacher}
        onSeedStarterPack={handleSeedStarterPack}
        hasFirestoreContent={firestoreNotes.length > 0}
      />
    </div>
  );
}
