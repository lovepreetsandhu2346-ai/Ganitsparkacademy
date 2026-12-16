import type { BoardQuiz, ClassLevel, MathAssignment, StudyNote } from '../types/education';

export const STUDIO_IMAGES = {
  hero: '/src/assets/images/hero_math_studio_1796997235117.jpg',
  algebra: '/src/assets/images/course_algebra_card_1796997235003.jpg',
  geometry: '/src/assets/images/course_geometry_card_1796997236551.jpg',
  calculus: '/src/assets/images/course_calculus_card_1796997236072.jpg',
} as const;

export interface ClassCurriculumInfo {
  classLevel: ClassLevel;
  courseId: string;
  trackTitle: string;
  focusSummary: string;
  image: string;
  chapters: string[];
}

export const CLASS_SYLLABUS: Record<ClassLevel, ClassCurriculumInfo> = {
  6: {
    classLevel: 6,
    courseId: 'class_6_maths',
    trackTitle: 'Foundations of Number & Geometry',
    focusSummary: 'Whole numbers, fractions, decimals, ratios, and perimeter-area basics.',
    image: STUDIO_IMAGES.geometry,
    chapters: [
      'Knowing Our Numbers & Place Value',
      'Whole Numbers & Properties',
      'Playing with Numbers (HCF & LCM)',
      'Basic Geometrical Ideas',
      'Fractions & Decimals',
      'Ratio, Proportion & Unitary Method',
      'Mensuration: Perimeter & Area',
      'Introduction to Algebra',
    ],
  },
  7: {
    classLevel: 7,
    courseId: 'class_7_maths',
    trackTitle: 'Pre-Algebra & Triangle Theorems',
    focusSummary: 'Integers, simple linear equations, triangle properties, and percentage math.',
    image: STUDIO_IMAGES.algebra,
    chapters: [
      'Integers & Operations',
      'Fractions, Decimals & Rational Numbers',
      'Simple Linear Equations',
      'Lines, Angles & Parallel Transversals',
      'The Triangle & Its Properties',
      'Comparing Quantities & Percentages',
      'Algebraic Expressions',
      'Exponents & Powers',
    ],
  },
  8: {
    classLevel: 8,
    courseId: 'class_8_maths',
    trackTitle: 'Algebraic Identities & Mensuration',
    focusSummary: 'Linear equations, quadrilaterals, algebraic factorization, and surface area.',
    image: STUDIO_IMAGES.algebra,
    chapters: [
      'Rational Numbers & Properties',
      'Linear Equations in One Variable',
      'Understanding Quadrilaterals',
      'Squares, Square Roots & Cubes',
      'Comparing Quantities & Compound Interest',
      'Algebraic Expressions & Identities',
      'Mensuration: Cylinder, Cube & Cuboid',
      'Factorization & Direct-Inverse Proportions',
    ],
  },
  9: {
    classLevel: 9,
    courseId: 'class_9_maths',
    trackTitle: 'Euclidean Proofs & Polynomials',
    focusSummary: 'Irrational numbers, polynomials, coordinate geometry, circles, and Heron formula.',
    image: STUDIO_IMAGES.geometry,
    chapters: [
      'Number Systems & Real Numbers',
      'Polynomials & Remainder Theorem',
      'Coordinate Geometry',
      'Linear Equations in Two Variables',
      'Triangles & Congruence Criteria',
      'Quadrilaterals & Mid-Point Theorem',
      'Circles & Cyclic Quadrilaterals',
      'Surface Areas, Volumes & Statistics',
    ],
  },
  10: {
    classLevel: 10,
    courseId: 'class_10_maths',
    trackTitle: 'Class 10 Board Exam Mastery',
    focusSummary: 'Quadratics, AP, Trigonometry identities, triangles similarity, and probability.',
    image: STUDIO_IMAGES.geometry,
    chapters: [
      'Real Numbers & Fundamental Theorem',
      'Polynomials & Zeroes-Coefficient Relation',
      'Pair of Linear Equations in Two Variables',
      'Quadratic Equations & Discriminant',
      'Arithmetic Progressions (AP)',
      'Similar Triangles & Thales Theorem',
      'Introduction to Trigonometry & Applications',
      'Areas Related to Circles, Volumes & Probability',
    ],
  },
  11: {
    classLevel: 11,
    courseId: 'class_11_maths',
    trackTitle: 'Functions, Conics & Introductory Calculus',
    focusSummary: 'Sets, trigonometric functions, complex numbers, permutations, and limits.',
    image: STUDIO_IMAGES.calculus,
    chapters: [
      'Sets, Relations & Functions',
      'Trigonometric Functions & Identities',
      'Complex Numbers & Quadratic Equations',
      'Permutations & Combinations',
      'Binomial Theorem & Sequences',
      'Straight Lines & Conic Sections',
      'Limits & Derivatives',
      'Statistics & Axiomatic Probability',
    ],
  },
  12: {
    classLevel: 12,
    courseId: 'class_12_maths',
    trackTitle: 'Class 12 Board Calculus & Vectors',
    focusSummary: 'Matrices, determinants, differential & integral calculus, vectors, and Bayes theorem.',
    image: STUDIO_IMAGES.calculus,
    chapters: [
      'Relations, Functions & Inverse Trigonometry',
      'Matrices & Determinants',
      'Continuity & Differentiability',
      'Applications of Derivatives',
      'Indefinite & Definite Integrals',
      'Differential Equations',
      'Vectors & 3D Geometry',
      'Linear Programming & Bayes Probability',
    ],
  },
};

export const STARTER_NOTES: StudyNote[] = [
  {
    noteId: 'starter_note_10_trig',
    title: 'Trigonometric Identities & Heights-Distances Toolkit',
    classLevel: 10,
    topic: 'Trigonometry',
    summary: 'Complete Class 10 Board sheet covering Pythagorean identities, standard angles 0 to 90 degrees, and angle of elevation tricks.',
    formulas:
      'sin^2(θ) + cos^2(θ) = 1\n1 + tan^2(θ) = sec^2(θ)\n1 + cot^2(θ) = cosec^2(θ)\ntan(θ) = sin(θ) / cos(θ)\nsin(30°) = 1/2, cos(30°) = √3/2, tan(45°) = 1',
    content:
      '1. Core Pythagorean Relations:\nAlways convert sec, cosec, tan, and cot expressions into sin and cos first when proving board exam identities.\n\n2. Standard Angle Table Shortcut:\nWrite 0, 1, 2, 3, 4; divide each by 4 and take the square root to obtain sin values for 0°, 30°, 45°, 60°, and 90°.\n\n3. Heights & Distances Strategy:\nDraw a neat labeled right-angled triangle, mark the angle of elevation or depression from the horizontal line of sight, and pick tan(θ) whenever linking height and horizontal distance.',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    noteId: 'starter_note_12_calc',
    title: 'Definite Integrals & Properties for Class 12 Boards',
    classLevel: 12,
    topic: 'Integral Calculus',
    summary: 'King property, even-odd symmetry rules, and integration by parts step-by-step framework.',
    formulas:
      '∫[a to b] f(x) dx = ∫[a to b] f(a + b - x) dx\n∫[-a to a] f(x) dx = 2 ∫[0 to a] f(x) dx if f(-x) = f(x), else 0\n∫ u·v dx = u∫v dx - ∫(u′ ∫v dx) dx',
    content:
      '1. The King Property (P4):\nWhenever limits are [0, a] or [a, b] and the integrand contains sin/cos or symmetric polynomials, replace x with (a + b - x) and add both equations.\n\n2. ILATE Priority Rule:\nChoose the first function u in order: Inverse trig, Logarithmic, Algebraic, Trigonometric, Exponential.\n\n3. Board Marking Tip:\nAlways write the property statement explicitly in a bracket before applying it to secure full step marks.',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    noteId: 'starter_note_8_algebra',
    title: 'Algebraic Identities & Fast Factorization Guide',
    classLevel: 8,
    topic: 'Algebraic Expressions',
    summary: 'Visual geometric meaning and rapid numerical applications of standard quadratic identities.',
    formulas:
      '(a + b)^2 = a^2 + 2ab + b^2\n(a - b)^2 = a^2 - 2ab + b^2\na^2 - b^2 = (a + b)(a - b)\n(x + a)(x + b) = x^2 + (a + b)x + ab',
    content:
      '1. Splitting the Middle Term:\nTo factorize x^2 + px + q, find two numbers whose sum is p and product is q.\n\n2. Mental Arithmetic Trick:\nCompute 103^2 as (100 + 3)^2 = 10000 + 600 + 9 = 10609 in seconds without long multiplication.\n\n3. Difference of Squares:\nWatch for hidden squares like 49x^2 - 36y^2 = (7x - 6y)(7x + 6y).',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
];

export const STARTER_ASSIGNMENTS: MathAssignment[] = [
  {
    assignmentId: 'starter_assign_10_quad',
    title: 'Quadratic Equations & Nature of Roots Worksheet',
    classLevel: 10,
    topic: 'Quadratic Equations',
    difficulty: 'Board Challenge',
    dueDateLabel: 'Weekly Practice Set',
    instructions:
      'Solve all 5 board-level problems showing discriminant steps clearly. Verify roots by substitution.',
    problems:
      'Q1. Find the values of k for which 2x^2 + kx + 3 = 0 has two equal real roots.\nQ2. Solve for x: 1/(x+4) - 1/(x-7) = 11/30, where x ≠ -4, 7.\nQ3. A train travels 360 km at a uniform speed. If speed had been 5 km/h more, it would take 1 hour less. Find original speed.\nQ4. Find two consecutive odd positive integers whose sum of squares is 290.\nQ5. Determine whether 3x^2 - 4√3x + 4 = 0 has real roots; if yes, find them.',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    assignmentId: 'starter_assign_12_matrices',
    title: 'Matrices, Invertibility & Linear Systems Drill',
    classLevel: 12,
    topic: 'Matrices & Determinants',
    difficulty: 'Standard',
    dueDateLabel: 'Board Prep Set 04',
    instructions:
      'Show matrix multiplication dimensions and cofactor steps neatly. Use A^(-1) = adj(A) / |A|.',
    problems:
      'Q1. If A = [[2, 3], [1, -4]], verify A(adj A) = |A|I.\nQ2. Express B = [[6, -2, 2], [-2, 3, -1], [2, -1, 3]] as the sum of symmetric and skew-symmetric matrices.\nQ3. Solve using matrix method: 2x + 3y + 3z = 5, x - 2y + z = -4, 3x - y - 2z = 3.\nQ4. Find k if points (k, 2-2k), (-k+1, 2k), and (-4-k, 6-2k) are collinear.',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    assignmentId: 'starter_assign_7_triangles',
    title: 'Angle Sum & Exterior Angle Property Set',
    classLevel: 7,
    topic: 'Triangles',
    difficulty: 'Foundation',
    dueDateLabel: 'Chapter 5 Drill',
    instructions:
      'Sketch each triangle before solving and state the theorem used in each step.',
    problems:
      'Q1. An exterior angle of a triangle is 115° and one interior opposite angle is 45°. Find the other two interior angles.\nQ2. The angles of a triangle are in the ratio 2 : 3 : 4. Find all three angles.\nQ3. A 13 m ladder leans against a wall with its foot 5 m away from the base. Find how high it reaches.',
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
];

export const STARTER_QUIZZES: BoardQuiz[] = [
  {
    quizId: 'starter_quiz_10_board',
    title: 'Class 10 Board Sprint: Trigonometry & Quadratics',
    classLevel: 10,
    topic: 'Board Revision',
    durationMinutes: 15,
    examTag: 'CBSE Class 10 Mock',
    questions: [
      {
        prompt: 'If sin(A) = 1/2 and cos(B) = 1/2 (where A, B are acute), what is the value of A + B?',
        options: ['60°', '75°', '90°', '120°'],
        correctIndex: 2,
        explanation: 'sin(30°) = 1/2 so A = 30°, and cos(60°) = 1/2 so B = 60°. Thus A + B = 90°.',
      },
      {
        prompt: 'What is the discriminant D of the quadratic equation 3x^2 - 2x + 1/3 = 0?',
        options: ['0', '4', '-4', '12'],
        correctIndex: 0,
        explanation: 'D = b^2 - 4ac = (-2)^2 - 4(3)(1/3) = 4 - 4 = 0, meaning two equal real roots.',
      },
      {
        prompt: 'Evaluate 9 sec^2(A) - 9 tan^2(A):',
        options: ['1', '9', '8', '0'],
        correctIndex: 1,
        explanation: 'Factor out 9: 9(sec^2(A) - tan^2(A)) = 9(1) = 9.',
      },
      {
        prompt: 'In an AP, if d = -4, n = 7, and a_n = 4, what is the first term a?',
        options: ['6', '7', '20', '28'],
        correctIndex: 3,
        explanation: 'a_n = a + (n - 1)d => 4 = a + 6(-4) => 4 = a - 24 => a = 28.',
      },
    ],
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    quizId: 'starter_quiz_12_board',
    title: 'Class 12 Board Sprint: Derivatives & Matrices',
    classLevel: 12,
    topic: 'Calculus & Algebra',
    durationMinutes: 20,
    examTag: 'CBSE Class 12 Mock',
    questions: [
      {
        prompt: 'If A is a square matrix of order 3 and |A| = 5, what is |adj A|?',
        options: ['5', '15', '25', '125'],
        correctIndex: 2,
        explanation: 'For an n x n matrix, |adj A| = |A|^(n-1). Here 5^(3-1) = 5^2 = 25.',
      },
      {
        prompt: 'What is the derivative of sin(x^2 + 5) with respect to x?',
        options: ['cos(x^2 + 5)', '2x cos(x^2 + 5)', '-2x cos(x^2 + 5)', '2x sin(x^2 + 5)'],
        correctIndex: 1,
        explanation: 'By chain rule: cos(x^2 + 5) · d/dx(x^2 + 5) = 2x cos(x^2 + 5).',
      },
      {
        prompt: 'Evaluate the definite integral ∫[-1 to 1] x^3 cos^2(x) dx:',
        options: ['2', '1/2', '0', '1'],
        correctIndex: 2,
        explanation: 'x^3 cos^2(x) is an odd function since (-x)^3 cos^2(-x) = -x^3 cos^2(x), so the integral over [-1, 1] is 0.',
      },
    ],
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
  {
    quizId: 'starter_quiz_8_foundation',
    title: 'Class 8 Algebra & Mensuration Speed Check',
    classLevel: 8,
    topic: 'Identities & Mensuration',
    durationMinutes: 10,
    examTag: 'Class 8 Checkpoint',
    questions: [
      {
        prompt: 'Using (a - b)(a + b) = a^2 - b^2, what is 51^2 - 49^2?',
        options: ['100', '200', '400', '250'],
        correctIndex: 1,
        explanation: '(51 - 49)(51 + 49) = 2 × 100 = 200.',
      },
      {
        prompt: 'If the side of a cube is doubled, its total surface area becomes:',
        options: ['2 times', '4 times', '6 times', '8 times'],
        correctIndex: 1,
        explanation: 'TSA = 6a^2. Replacing a with 2a gives 6(2a)^2 = 4(6a^2), which is 4 times.',
      },
    ],
    authorId: 'ravi_jha_faculty',
    authorName: 'Ravi Jha',
    isPublished: true,
    isStarterPreview: true,
  },
];

export function downloadTextSheet(filename: string, body: string): void {
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
