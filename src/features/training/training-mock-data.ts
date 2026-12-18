export type TrainingQuestion = {
  id: string;
  type: "multiple_choice" | "true_false";
  question: string;
  options: string[];
  correctAnswer: number;
  correctAnswerText?: string;
  explanation?: string;
};

export type TrainingMaterial = {
  id: string;
  title: string;
  type: "video" | "pdf" | "image";
  contentRef: string;
  questions: TrainingQuestion[];
};

export type TrainingCourse = {
  name: string;
  title: string;
  category: string;
  slug: string;
  description: string;
  /** Intentionally not used by the course player. */
  banner?: string;
  thumbnailUrl?: string;
  skillLevel: "beginner" | "intermediate" | "advanced" | string;
  completionTime: number;
  tags: string[];
  maxAttempts: number;
  passingMarks: number;
  attemptUntil: string;
  employeeIds: string[];
  questions: TrainingQuestion[];
  materials: TrainingMaterial[];
  videos?: TrainingMaterial[];
};

export const mockCourses: TrainingCourse[] = [
  {
    name: "Cybersecurity Awareness Training",
    title: "Cybersecurity Awareness Training",
    category: "Security Awareness",
    slug: "cybersecurity-awareness-training",
    description: "A comprehensive training module covering cybersecurity awareness, phishing prevention and secure working practices.",
    thumbnailUrl: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80",
    skillLevel: "beginner",
    completionTime: 30,
    tags: ["Cybersecurity", "Security", "Awareness", "Phishing"],
    maxAttempts: 3,
    passingMarks: 70,
    attemptUntil: "2027-01-31",
    employeeIds: ["EMP001", "EMP002", "EMP003"],
    questions: [
      { id: "course-q1", type: "multiple_choice", question: "What is phishing?", options: ["A type of cyberattack", "A programming language", "A computer operating system", "A hardware component", "A networking protocol", "A database system"], correctAnswer: 0, correctAnswerText: "A type of cyberattack", explanation: "Phishing is a deceptive attempt to steal information or persuade someone to take an unsafe action." },
      { id: "course-q2", type: "true_false", question: "You should share your password with colleagues.", options: ["True", "False"], correctAnswer: 1, correctAnswerText: "False", explanation: "Passwords must remain private. Use approved access-sharing methods instead." },
    ],
    materials: [
      { id: "material-video", title: "Introduction to Cybersecurity", type: "video", contentRef: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", questions: [{ id: "video-q1", type: "multiple_choice", question: "Why is cybersecurity important?", options: ["Protects sensitive information", "Improves screen brightness", "Increases internet speed", "Changes computer hardware", "Reduces monitor size", "None of the above"], correctAnswer: 0, correctAnswerText: "Protects sensitive information" }] },
      { id: "material-pdf", title: "Cybersecurity Guidelines", type: "pdf", contentRef: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf", questions: [] },
      { id: "material-image", title: "Security Awareness Poster", type: "image", contentRef: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1400&q=85", questions: [] },
    ],
    videos: [],
  },
];

export function getMockCourse(slug: string) {
  return mockCourses.find((course) => course.slug === slug);
}
