"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import NextImage from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Download,
  LockKeyhole,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import type { TrainingCourse } from "@/features/training/training-mock-data";
import "./course-player.css";
import Logo from "../../../public/logo/phause-logo.png";


type Phase = "video" | "question" | "result" | "certificate" | "failed";

type CoursePlayerProps = {
  course: TrainingCourse;
};

export function CoursePlayer({ course }: CoursePlayerProps) {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("video");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [submittedAnswers, setSubmittedAnswers] = useState<Record<string, number>>({});
  const [answerCorrect, setAnswerCorrect] = useState<boolean | null>(null);
  const [certificateName, setCertificateName] = useState("");
  const [certificateReady, setCertificateReady] = useState(false);

  const lesson = course.lessons[lessonIndex];
  const totalLessons = course.lessons.length;
  const completedCount = Object.keys(submittedAnswers).length;
  const progress = Math.round((completedCount / totalLessons) * 100);
  const correctCount = useMemo(
    () =>
      course.lessons.reduce((total, item) => {
        return total + (submittedAnswers[item.question.id] === item.question.correctAnswer ? 1 : 0);
      }, 0),
    [course.lessons, submittedAnswers],
  );
  const score = Math.round((correctCount / totalLessons) * 100);

  function showQuestion() {
    setSelectedAnswer(null);
    setAnswerCorrect(null);
    setPhase("question");
  }

  function submitAnswer() {
    if (selectedAnswer === null) return;

    const correct = selectedAnswer === lesson.question.correctAnswer;
    setSubmittedAnswers((current) => ({
      ...current,
      [lesson.question.id]: selectedAnswer,
    }));
    setAnswerCorrect(correct);
    setPhase("result");
  }

  function continueCourse() {
    if (lessonIndex < totalLessons - 1) {
      setLessonIndex((current) => current + 1);
      setPhase("video");
      setSelectedAnswer(null);
      setAnswerCorrect(null);
      return;
    }

    if (score >= course.passingScore) {
      setPhase("certificate");
    } else {
      setPhase("failed");
    }
  }

  function restartCourse() {
    setLessonIndex(0);
    setPhase("video");
    setSelectedAnswer(null);
    setSubmittedAnswers({});
    setAnswerCorrect(null);
    setCertificateName("");
    setCertificateReady(false);
  }

  function prepareCertificate() {
    if (!certificateName.trim()) return;
    setCertificateReady(true);
  }

  function downloadCertificate() {
    window.print();
  }

  const isCertificate = phase === "certificate" && certificateReady;

  return (
    <main className="training-shell">
      <div className="training-orb training-orb--one" />
      <div className="training-orb training-orb--two" />

      <header className="training-topbar">
        <Link className="training-brand" href="/" aria-label="Phause home">
          <NextImage src={Logo} alt="Phause Logo" width={600} height={200} className="h-20 w-auto" />
        </Link>
        <div className="training-topbar__center">
          <span className="training-live-dot" />
          <span>SECURITY AWARENESS ACADEMY</span>
        </div>
        <Link className="training-exit" href="/training">
  <X size={16} />
  <span>Exit course</span>
</Link>
      </header>

      <section className="training-progress-wrap">
        <div className="training-progress-meta">
          <div>
            <span className="training-kicker">{course.category}</span>
            <h1>{course.title}</h1>
          </div>
          <div className="training-progress-count">
            <strong>{progress}%</strong>
            <span>completed</span>
          </div>
        </div>
        <div
          className="training-progress-track"
          role="progressbar"
          aria-label="Course completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <motion.div
            className="training-progress-fill"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        </div>
        <div className="training-progress-bottom">
          <span>Lesson {Math.min(lessonIndex + 1, totalLessons)} of {totalLessons}</span>
          <span>{completedCount} of {totalLessons} knowledge checks completed</span>
        </div>
      </section>

      <div className="training-layout">
        <section className="training-main-panel">
          <AnimatePresence mode="wait">
            {phase === "video" && (
              <motion.div
                key={`video-${lesson.id}`}
                className="training-step"
                initial={{ opacity: 0, x: 26 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -26 }}
                transition={{ duration: 0.28 }}
              >
                <div className="training-step-heading">
                  <div>
                    <span className="training-step-label"><Play size={13} /> VIDEO LESSON</span>
                    <h2>{lesson.title}</h2>
                    <p>{lesson.description}</p>
                  </div>
                  <span className="training-duration"><Clock3 size={14} /> {lesson.duration}</span>
                </div>

                <div className="training-video-frame">
                  <video
                    key={lesson.videoUrl + lesson.id}
                    className="training-video"
                    controls
                    playsInline
                    preload="metadata"
                    poster=""
                  >
                    <source src={lesson.videoUrl} type="video/mp4" />
                    Your browser does not support the video element.
                  </video>
                  <div className="training-video-caption">
                    <span><span className="training-live-dot" /> TRAINING VIDEO</span>
                    <span>{String(lessonIndex + 1).padStart(2, "0")} / {String(totalLessons).padStart(2, "0")}</span>
                  </div>
                </div>

                <div className="training-video-note">
                  <div className="training-note-icon"><CircleHelp size={18} /></div>
                  <p>Watch the lesson, then complete its short knowledge check to unlock the next section.</p>
                </div>

                <div className="training-actions training-actions--end">
                  <button className="training-button training-button--primary" onClick={showQuestion}>
                    Continue to questions <ArrowRight size={17} />
                  </button>
                </div>
              </motion.div>
            )}

            {phase === "question" && (
              <motion.div
                key={`question-${lesson.id}`}
                className="training-step"
                initial={{ opacity: 0, x: 26 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -26 }}
                transition={{ duration: 0.28 }}
              >
                <div className="training-step-heading">
                  <div>
                    <span className="training-step-label"><CircleHelp size={14} /> KNOWLEDGE CHECK</span>
                    <h2>Let&apos;s check what you learned.</h2>
                    <p>Choose the best answer. You must select an option before submitting.</p>
                  </div>
                  <span className="training-question-number">Q{String(lessonIndex + 1).padStart(2, "0")}</span>
                </div>

                <div className="training-question-card">
                  <div className="training-question-card__top">
                    <span>QUESTION {lessonIndex + 1}</span>
                    <span>{lesson.title}</span>
                  </div>
                  <h3>{lesson.question.prompt}</h3>
                  <div className="training-options" role="radiogroup" aria-label="Answer options">
                    {lesson.question.options.map((option, index) => {
                      const active = selectedAnswer === index;
                      return (
                        <button
                          key={option}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`training-option ${active ? "is-selected" : ""}`}
                          onClick={() => setSelectedAnswer(index)}
                        >
                          <span className="training-option__letter">{String.fromCharCode(65 + index)}</span>
                          <span>{option}</span>
                          <span className="training-option__radio">{active && <span />}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="training-question-hint">
                    <LockKeyhole size={14} />
                    The next lesson stays locked until you submit an answer.
                  </div>
                </div>

                <div className="training-actions training-actions--between">
                  <button className="training-button training-button--quiet" onClick={() => setPhase("video")}>
                    <ArrowLeft size={16} /> Back to video
                  </button>
                  <button
                    className="training-button training-button--primary"
                    disabled={selectedAnswer === null}
                    onClick={submitAnswer}
                  >
                    Submit answer <ArrowRight size={17} />
                  </button>
                </div>
              </motion.div>
            )}

            {phase === "result" && (
              <motion.div
                key={`result-${lesson.id}`}
                className="training-step training-result"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -18 }}
                transition={{ duration: 0.3 }}
              >
                <div className={`training-result-icon ${answerCorrect ? "is-correct" : "is-incorrect"}`}>
                  {answerCorrect ? <CheckCircle2 size={32} /> : <X size={30} />}
                </div>
                <span className="training-step-label">{answerCorrect ? "ANSWER CORRECT" : "NOT QUITE"}</span>
                <h2>{answerCorrect ? "Great work. Keep it up." : "That answer isn't correct."}</h2>
                <p className="training-result-copy">{lesson.question.explanation}</p>
                <div className="training-result-summary">
                  <span>Your answer</span>
                  <strong>{lesson.question.options[submittedAnswers[lesson.question.id]]}</strong>
                </div>
                <div className="training-actions training-actions--end">
                  <button className="training-button training-button--primary" onClick={continueCourse}>
                    {lessonIndex === totalLessons - 1 ? "View course result" : "Continue to next lesson"}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </motion.div>
            )}

            {phase === "certificate" && (
              <motion.div
                key="certificate"
                className="training-step training-completion"
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {!certificateReady ? (
                  <>
                    <div className="training-success-icon"><Award size={34} /></div>
                    <span className="training-step-label">COURSE COMPLETED</span>
                    <h2>Congratulations!</h2>
                    <p className="training-completion-copy">
                      You passed {course.title}. Your score is <strong>{score}%</strong>, above the required {course.passingScore}%.
                    </p>
                    <div className="training-score-card">
                      <div><strong>{score}%</strong><span>Your final score</span></div>
                      <div><strong>{correctCount}/{totalLessons}</strong><span>Correct answers</span></div>
                      <div><strong>{course.passingScore}%</strong><span>Pass mark</span></div>
                    </div>
                    <div className="training-name-form">
                      <label htmlFor="certificate-name">Name to print on your certificate</label>
                      <input
                        id="certificate-name"
                        value={certificateName}
                        onChange={(event) => setCertificateName(event.target.value)}
                        placeholder="Enter your full name"
                        maxLength={80}
                      />
                      <small>Please check the spelling. This name will appear on your certificate.</small>
                    </div>
                    <button
                      className="training-button training-button--primary training-button--wide"
                      disabled={!certificateName.trim()}
                      onClick={prepareCertificate}
                    >
                      Prepare my certificate <Award size={17} />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="training-success-icon"><Check size={34} /></div>
                    <span className="training-step-label">CERTIFICATE READY</span>
                    <h2>Your achievement is ready.</h2>
                    <p className="training-completion-copy">Your certificate has been prepared for {certificateName.trim()}.</p>
                    <CertificatePreview
                      name={certificateName.trim()}
                      courseTitle={course.title}
                      score={score}
                    />
                    <button className="training-button training-button--primary training-button--wide" onClick={downloadCertificate}>
                      <Download size={17} /> Download certificate
                    </button>
                    <p className="training-print-note">Choose “Save as PDF” in the print dialog to save your certificate.</p>
                  </>
                )}
              </motion.div>
            )}

            {phase === "failed" && (
              <motion.div
                key="failed"
                className="training-step training-completion"
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <div className="training-failed-icon"><X size={32} /></div>
                <span className="training-step-label">ASSESSMENT RESULT</span>
                <h2>One more try will get you there.</h2>
                <p className="training-completion-copy">
                  You scored <strong>{score}%</strong>. You need at least {course.passingScore}% to pass and receive a certificate.
                </p>
                <div className="training-score-card">
                  <div><strong>{score}%</strong><span>Your score</span></div>
                  <div><strong>{course.passingScore}%</strong><span>Pass mark</span></div>
                  <div><strong>{correctCount}/{totalLessons}</strong><span>Correct answers</span></div>
                </div>
                <button className="training-button training-button--primary training-button--wide" onClick={restartCourse}>
                  Retake training <ArrowRight size={17} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <aside className="training-sidebar">
          <div className="training-sidebar-card">
            <div className="training-sidebar-heading">
              <div>
                <span className="training-kicker">YOUR LEARNING PATH</span>
                <h3>Course content</h3>
              </div>
              <span className="training-sidebar-count">{totalLessons} lessons</span>
            </div>
            <div className="training-lesson-list">
              {course.lessons.map((item, index) => {
                const done = Boolean(submittedAnswers[item.question.id] !== undefined);
                const current = index === lessonIndex && phase !== "certificate" && phase !== "failed";
                const locked = index > lessonIndex;
                return (
                  <div
                    key={item.id}
                    className={`training-lesson-item ${current ? "is-current" : ""} ${done ? "is-done" : ""}`}
                  >
                    <span className="training-lesson-status">
                      {done ? <Check size={14} /> : locked ? <LockKeyhole size={13} /> : String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="training-lesson-text">
                      <strong>{item.title}</strong>
                      <small>{item.duration} · Video + quiz</small>
                    </span>
                    {current && <span className="training-current-indicator" />}
                    {done && <CheckCircle2 className="training-lesson-check" size={16} />}
                  </div>
                );
              })}
            </div>
            <div className="training-sidebar-footer">
              <div className="training-sidebar-footer-icon"><Award size={17} /></div>
              <div>
                <strong>Earn your certificate</strong>
                <span>Pass the assessment with {course.passingScore}% or higher.</span>
              </div>
            </div>
          </div>

          <div className="training-help-card">
            <div className="training-help-icon"><ShieldCheck size={18} /></div>
            <div>
              <strong>Learning securely</strong>
              <p>Your course answers are used to calculate your demonstration score.</p>
            </div>
          </div>
        </aside>
      </div>

      <footer className="training-footer">
        <span>© {new Date().getFullYear()} Phause</span>
        <span>Security awareness starts with you.</span>
      </footer>

      {isCertificate && (
        <div className="certificate-print-only">
          <div className="print-certificate">
            <div className="print-certificate__inner">
              <div className="print-certificate__brand"><ShieldCheck size={22} /> PHAUSE</div>
              <div className="print-certificate__eyebrow">CERTIFICATE OF COMPLETION</div>
              <h1>Certificate</h1>
              <p className="print-certificate__intro">This certificate is proudly presented to</p>
              <div className="print-certificate__name">{certificateName.trim()}</div>
              <p className="print-certificate__body">
                for successfully completing the training course
              </p>
              <h2>{course.title}</h2>
              <p className="print-certificate__body">with a final assessment score of <strong>{score}%</strong>.</p>
              <div className="print-certificate__bottom">
                <div><strong>{new Date().toLocaleDateString("en-GB")}</strong><span>Date of completion</span></div>
                <div className="print-certificate__seal"><Award size={28} /><span>COMPLETED</span></div>
                <div><strong>Phause Academy</strong><span>Authorised training provider</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function CertificatePreview({
  name,
  courseTitle,
  score,
}: {
  name: string;
  courseTitle: string;
  score: number;
}) {
  return (
    <div className="training-certificate-preview">
      <div className="training-certificate-preview__brand"><ShieldCheck size={15} /> PHAUSE ACADEMY</div>
      <span>CERTIFICATE OF COMPLETION</span>
      <Award size={27} />
      <strong>{name}</strong>
      <p>has successfully completed</p>
      <b>{courseTitle}</b>
      <small>Final score: {score}%</small>
    </div>
  );
}
