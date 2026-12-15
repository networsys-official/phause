export type TrainingQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
};

export type TrainingLesson = {
  id: string;
  title: string;
  description: string;
  duration: string;
  videoUrl: string;
  question: TrainingQuestion;
};

export type TrainingCourse = {
  slug: string;
  title: string;
  category: string;
  description: string;
  instructor: string;
  duration: string;
  passingScore: number;
  lessons: TrainingLesson[];
};

const demoVideo =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export const mockCourses: TrainingCourse[] = [
  {
    slug: "phishing-awareness",
    title: "Phishing Awareness Training",
    category: "Security awareness",
    description:
      "Learn how to recognise suspicious messages, avoid malicious links and report phishing attempts confidently.",
    instructor: "Phause Security Team",
    duration: "12 min",
    passingScore: 75,
    lessons: [
      {
        id: "lesson-01",
        title: "Understanding phishing",
        description:
          "Understand what phishing is, why attackers use it and how it can affect an organisation.",
        duration: "2:40",
        videoUrl: demoVideo,
        question: {
          id: "q-01",
          prompt: "What is the main purpose of a phishing attack?",
          options: [
            "To improve the performance of your computer",
            "To trick people into revealing information or taking an unsafe action",
            "To send routine company announcements",
            "To update your email signature",
          ],
          correctAnswer: 1,
          explanation:
            "Phishing uses deceptive messages to make people reveal sensitive information, open malicious files or visit unsafe websites.",
        },
      },
      {
        id: "lesson-02",
        title: "Spotting suspicious emails",
        description:
          "Look for unexpected requests, unusual sender addresses, pressure tactics and suspicious attachments.",
        duration: "3:10",
        videoUrl: demoVideo,
        question: {
          id: "q-02",
          prompt: "Which is the strongest warning sign in an unexpected email?",
          options: [
            "It uses your organisation's normal font",
            "It contains a standard meeting reminder",
            "It pressures you to act urgently and open an unfamiliar attachment",
            "It includes your department name",
          ],
          correctAnswer: 2,
          explanation:
            "Urgency combined with an unfamiliar attachment is a strong warning sign. Verify the request through a trusted channel.",
        },
      },
      {
        id: "lesson-03",
        title: "Checking links safely",
        description:
          "Learn to inspect links carefully and avoid entering credentials on pages reached through unexpected messages.",
        duration: "2:55",
        videoUrl: demoVideo,
        question: {
          id: "q-03",
          prompt: "An email asks you to sign in using a link. What should you do?",
          options: [
            "Click it because the email looks professional",
            "Reply with your password to confirm your identity",
            "Open the organisation's known website directly or verify with IT",
            "Forward it to your whole team",
          ],
          correctAnswer: 2,
          explanation:
            "Use a trusted bookmark or type the known website address yourself. Report unexpected sign-in requests.",
        },
      },
      {
        id: "lesson-04",
        title: "Reporting a phishing attempt",
        description:
          "Know what to do when you receive a suspicious email or accidentally interact with one.",
        duration: "3:15",
        videoUrl: demoVideo,
        question: {
          id: "q-04",
          prompt: "You suspect that you clicked a phishing link. What is the best next step?",
          options: [
            "Ignore it and hope nothing happens",
            "Delete the email and tell nobody",
            "Report it to your IT or security team immediately and follow their guidance",
            "Send the link to colleagues to ask if it is safe",
          ],
          correctAnswer: 2,
          explanation:
            "Prompt reporting helps the security team investigate, limit potential damage and guide you through the next steps.",
        },
      },
    ],
  },
];

export function getMockCourse(slug: string) {
  return mockCourses.find((course) => course.slug === slug);
}
