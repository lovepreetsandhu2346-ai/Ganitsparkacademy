export type ClassLevel = 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type ExamBoard = 'CBSE' | 'ICSE' | 'State';

export type WidgetId =
  | 'course_progress'
  | 'math_lab'
  | 'recent_notes'
  | 'assignments_due'
  | 'quiz_readiness'
  | 'faculty_desk';

export type UserRole = 'guest' | 'student' | 'teacher' | 'owner' | 'cofounder';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  classLevel: ClassLevel;
  board: ExamBoard;
  dashboardWidgets: WidgetId[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseProgress {
  courseId: string;
  uid: string;
  classLevel: ClassLevel;
  completedTopics: string[];
  studyMinutes: number;
  masteryPercent: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizAttempt {
  attemptId: string;
  uid: string;
  quizId: string;
  quizTitle: string;
  classLevel: ClassLevel;
  score: number;
  totalQuestions: number;
  correctCount: number;
  createdAt?: unknown;
}

export interface AssignmentSubmission {
  assignmentId: string;
  uid: string;
  status: 'in_progress' | 'completed';
  studentNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherRequest {
  uid: string;
  name: string;
  email: string;
  qualification: string;
  classesTaught: string;
  status: 'pending' | 'approved' | 'declined';
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApprovedTeacher {
  uid: string;
  name: string;
  email: string;
  approvedBy: string;
  createdAt?: unknown;
}

export interface StudyNote {
  noteId: string;
  title: string;
  classLevel: ClassLevel;
  topic: string;
  summary: string;
  content: string;
  formulas: string;
  authorId: string;
  authorName: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterPreview?: boolean;
}

export interface MathAssignment {
  assignmentId: string;
  title: string;
  classLevel: ClassLevel;
  topic: string;
  difficulty: 'Foundation' | 'Standard' | 'Board Challenge';
  dueDateLabel: string;
  instructions: string;
  problems: string;
  authorId: string;
  authorName: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterPreview?: boolean;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BoardQuiz {
  quizId: string;
  title: string;
  classLevel: ClassLevel;
  topic: string;
  durationMinutes: number;
  examTag: string;
  questions: QuizQuestion[];
  authorId: string;
  authorName: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarterPreview?: boolean;
}

export const CO_FOUNDER_EMAIL = 'lovepreetsandhu2346@gmail.com';
export const OWNER_NAME = 'Ravi Jha';
export const CO_FOUNDER_NAME = 'Lovepreet Sandhu';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  displayNameMax: 80,
  titleMin: 3,
  titleMax: 140,
  topicMin: 2,
  topicMax: 80,
  summaryMin: 5,
  summaryMax: 400,
  noteContentMin: 10,
  noteContentMax: 15000,
  formulasMax: 2000,
  instructionsMin: 5,
  instructionsMax: 4000,
  problemsMin: 5,
  problemsMax: 12000,
  dueDateMax: 40,
  examTagMax: 60,
  qualificationMax: 200,
  studentNotesMax: 1000,
  maxQuestionsPerQuiz: 25,
} as const;

export const DEFAULT_WIDGETS: WidgetId[] = [
  'course_progress',
  'math_lab',
  'recent_notes',
  'assignments_due',
  'quiz_readiness',
  'faculty_desk',
];

export const WIDGET_LABELS: Record<WidgetId, { title: string; subtitle: string }> = {
  course_progress: {
    title: 'Course Mastery Tracker',
    subtitle: 'Track completed chapters and study hours across Classes 6-12',
  },
  math_lab: {
    title: 'Interactive Function Plotter',
    subtitle: 'Explore quadratic curves, roots, and trigonometric waves live',
  },
  recent_notes: {
    title: 'Latest Study Notes',
    subtitle: 'Quick access to downloadable formula sheets and chapter notes',
  },
  assignments_due: {
    title: 'Mathematics Assignments',
    subtitle: 'Active practice sets and personal completion tracker',
  },
  quiz_readiness: {
    title: 'Board Exam Quiz Readiness',
    subtitle: 'Practice test scores and target readiness milestones',
  },
  faculty_desk: {
    title: 'Leadership & Faculty Desk',
    subtitle: 'Owner: Ravi Jha · Co-Founder: Lovepreet Sandhu',
  },
};
