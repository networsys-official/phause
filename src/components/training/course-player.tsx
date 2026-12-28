"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Award, CheckCircle2, Clock3, FileText, Image as ImageIcon, LockKeyhole, Play, ShieldCheck, XCircle } from "lucide-react";
import type { TrainingCourse, TrainingMaterial, TrainingQuestion } from "@/features/training/training-mock-data";
import type {
  CertificateBranding,
  TrainingAccessContext,
} from "@/features/training/training-access";
import { getVideoEmbed } from "@/features/docs/docs-types";
import "./course-player.css";
import Logo from "../../../public/logo/phause-logo.png"
import Image from "next/image";
import { generateCertificate } from "@/features/training/generate-certificate";


type Props = {
  course: TrainingCourse;
  access?: TrainingAccessContext;
  organizationName?: string;
  certificateBranding?: CertificateBranding;
};
type Stage = { id: string; title: string; material?: TrainingMaterial; questions: TrainingQuestion[] };
type AnswerMap = Record<string, number>;
const AUTH_ENDPOINT = process.env.NEXT_PUBLIC_TRAINING_AUTH_ENDPOINT || "/api/training/authenticate";
const subscribeToBrowser = () => () => {};
const getBrowserHostname = () => window.location.hostname;
const getServerHostname = () => "";
type CompletionPayload = {
  moduleId: string;
  employeeId: string;
  status: "completed";
  attemptNumber: number;
  score: number;
  passed: boolean;
  correctAnswers: number;
  totalQuestions: number;
  durationSeconds: number;
  completedAt: string;
  answers: Array<{
    questionId: string;
    type: TrainingQuestion["type"];
    question: string;
    options: string[];
    selectedAnswerIndex: number | null;
    selectedAnswer: string | null;
    correctAnswerIndex: number;
    correctAnswer: string | undefined;
    isCorrect: boolean;
  }>;
};

type AuthResponse = { authenticated?: boolean; employeeId?: string; message?: string };

function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

function getDeadlineSeconds(date: string) {
  if (!date) return null;
  const deadline = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T23:59:59` : date).getTime();
  return Number.isNaN(deadline) ? null : Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function Countdown({ seconds }: { seconds: number }) {
  const urgent = seconds <= 10;
  const angle = (seconds % 60) * 6;
  return (
    <div className={`training-clock ${urgent ? "is-urgent" : ""}`} aria-live="off">
      <strong className="training-clock__digital">{formatTime(seconds)}</strong>
      <svg className="training-clock__face" viewBox="0 0 64 64" role="img" aria-label={`Time remaining ${formatTime(seconds)}`}>
        <circle cx="32" cy="32" r="28" className="training-clock__ring" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((tick) => {
          const a = (tick * 30 - 90) * Math.PI / 180;
          return <line key={tick} x1={32 + Math.cos(a) * 22} y1={32 + Math.sin(a) * 22} x2={32 + Math.cos(a) * 25} y2={32 + Math.sin(a) * 25} className="training-clock__tick" />;
        })}
        <line x1="32" y1="32" x2={32 + Math.cos((angle - 90) * Math.PI / 180) * 19} y2={32 + Math.sin((angle - 90) * Math.PI / 180) * 19} className="training-clock__hand" />
        <circle cx="32" cy="32" r="2.5" className="training-clock__pin" />
      </svg>
      <span className="training-clock__label">TIME LEFT</span>
    </div>
  );
}

export function CoursePlayer({ course, access, organizationName, certificateBranding }: Props) {
  const stages = useMemo<Stage[]>(() => {
    const courseMaterials = course.materials || [];
    const additionalVideos = (course.videos || []).filter(
      (video) => !courseMaterials.some((material) =>
        material.type === video.type &&
        material.title === video.title &&
        material.contentRef === video.contentRef,
      ),
    );
    const materials = [...courseMaterials, ...additionalVideos];
    const materialStages: Stage[] = materials.map((material) => ({ id: material.id, title: material.title, material, questions: material.questions || [] }));
    if (course.questions?.length) materialStages.push({ id: "final-assessment", title: "Final knowledge check", questions: course.questions });
    return materialStages;
  }, [course]);

  const [authenticated, setAuthenticated] = useState(Boolean(access));
  const [email, setEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [employeeId, setEmployeeId] = useState(access?.employee.id || "");
  const [stageIndex, setStageIndex] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [phase, setPhase] = useState<"material" | "question" | "result" | "certificate" | "expired">("material");
  const [remaining, setRemaining] = useState(course.completionTime * 60);
  const [attemptsUsed, setAttemptsUsed] = useState(0);
  const [certificateName, setCertificateName] = useState("");
  const [completionState, setCompletionState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [completionError, setCompletionError] = useState("");
  const [certificateError, setCertificateError] = useState("");
  const [completionPayload, setCompletionPayload] = useState<CompletionPayload | null>(null);
  const [certificateId, setCertificateId] = useState("");
  const [showReloadWarning, setShowReloadWarning] = useState(false);
  const [videoErrorUrl, setVideoErrorUrl] = useState("");
  const allowUnload = useRef(false);
  const embedParent = useSyncExternalStore(
    subscribeToBrowser,
    getBrowserHostname,
    getServerHostname,
  );

  const stage = stages[stageIndex];
  const questions = stage?.questions || [];
  const question = questions[questionIndex];
  const allQuestions = stages.flatMap((item) => item.questions);
  const answeredCount = Object.keys(answers).length;
  const progress = allQuestions.length ? Math.round((answeredCount / allQuestions.length) * 100) : (phase === "result" ? 100 : 0);
  const correctCount = allQuestions.filter((item) => answers[item.id] === item.correctAnswer).length;
  const score = allQuestions.length ? Math.round((correctCount / allQuestions.length) * 100) : 0;
  const attemptsLeft = Math.max(0, course.maxAttempts - attemptsUsed);
  const deadlineRemaining = getDeadlineSeconds(course.attemptUntil);
  const deadlinePassed = deadlineRemaining === 0;

  const isExpired = authenticated && remaining === 0;
  const displayPhase = isExpired ? "expired" : phase;

  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;

    if (navigation?.type === "reload") {
      allowUnload.current = true;
      window.location.replace("/");
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      const refreshShortcut =
        event.key === "F5" ||
        ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "r");
      if (!refreshShortcut) return;

      event.preventDefault();
      event.stopPropagation();
      setShowReloadWarning(true);
    }

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      if (allowUnload.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("beforeunload", warnBeforeUnload);
    };
  }, []);

 useEffect(() => {
  if (!authenticated || phase === "result" || phase === "certificate" || phase === "expired") {
    return;
  }

  const timer = window.setInterval(() => {
    setRemaining((current) => {
      if (current <= 1) {
        window.clearInterval(timer);
        return 0;
      }

      return current - 1;
    });
  }, 1000);

  return () => window.clearInterval(timer);
}, [authenticated, phase]);

  // useEffect(() => {
  //   if (authenticated && remaining === 0) setPhase("expired");
  // }, [authenticated, remaining]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    if (deadlinePassed) { setAuthError("The deadline for this training has passed."); return; }
    if (!email.trim()) return;
    setAuthBusy(true);
    try {
      const response = await fetch(AUTH_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), courseSlug: course.slug, employeeIds: course.employeeIds }),
      });
      const data = (await response.json().catch(() => ({}))) as AuthResponse;
      if (!response.ok || data.authenticated !== true) throw new Error(data.message || "We could not verify this email. Please check it and try again.");
      setEmployeeId(data.employeeId || "");
      setAuthenticated(true);
      setRemaining(course.completionTime * 60);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function saveCompletion(payload: CompletionPayload) {
    if (!access) return;
    setCompletionState("saving");
    setCompletionError("");

    try {
      const response = await fetch(`/api/training/access/${encodeURIComponent(access.token)}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json().catch(() => null);
      const message = result && typeof result === "object" && "message" in result && typeof result.message === "string"
        ? result.message
        : "";
      if (!response.ok) throw new Error(message || `Completion could not be saved (HTTP ${response.status}).`);
      const savedCertificateId =
        result &&
        typeof result === "object" &&
        "certificateId" in result &&
        typeof result.certificateId === "string"
          ? result.certificateId
          : "";
      if (savedCertificateId) setCertificateId(savedCertificateId);
      setCompletionState("saved");
    } catch (error) {
      setCompletionState("failed");
      setCompletionError(error instanceof Error ? error.message : "Completion could not be saved. Please try again.");
    }
  }

  function finishAttempt(finalAnswers: AnswerMap) {
    const finalCorrectCount = allQuestions.filter((item) => finalAnswers[item.id] === item.correctAnswer).length;
    const finalScore = allQuestions.length ? Math.round((finalCorrectCount / allQuestions.length) * 100) : 0;
    setPhase("result");
    setAttemptsUsed((count) => count + 1);
    if (finalScore >= course.passingMarks) {
      setCertificateError("");
      if (!access) {
        setCertificateId(
          `PHAUSE-${new Date().getFullYear()}-${crypto
            .randomUUID()
            .slice(0, 8)
            .toUpperCase()}`,
        );
      } else {
        setCertificateId("");
      }
    }

    if (access) {
      const payload: CompletionPayload = {
        moduleId: access.moduleId,
        employeeId: access.employee.id,
        status: "completed",
        attemptNumber: attemptsUsed + 1,
        score: finalScore,
        passed: finalScore >= course.passingMarks,
        correctAnswers: finalCorrectCount,
        totalQuestions: allQuestions.length,
        durationSeconds: Math.max(0, course.completionTime * 60 - remaining),
        completedAt: new Date().toISOString(),
        answers: allQuestions.map((item) => {
          const selectedAnswerIndex = finalAnswers[item.id] ?? null;
          return {
            questionId: item.id,
            type: item.type,
            question: item.question,
            options: item.options,
            selectedAnswerIndex,
            selectedAnswer: selectedAnswerIndex === null ? null : item.options[selectedAnswerIndex] ?? null,
            correctAnswerIndex: item.correctAnswer,
            correctAnswer: item.correctAnswerText,
            isCorrect: selectedAnswerIndex === item.correctAnswer,
          };
        }),
      };
      setCompletionPayload(payload);
      void saveCompletion(payload);
    }
  }

  function continueMaterial() {
    if (!authenticated || !stage || stage.questions.length) return;
    if (stageIndex < stages.length - 1) {
      setStageIndex((current) => current + 1);
      setPhase("material");
      return;
    }
    finishAttempt(answers);
  }

  function openQuestions() {
    if (!authenticated || !stage || !questions.length) return;
    setQuestionIndex(0);
    setSelected(null);
    setPhase("question");
  }

  function submitAnswer() {
    if (!authenticated || selected === null || !question) return;
    const nextAnswers = { ...answers, [question.id]: selected };
    setAnswers(nextAnswers);
    setSelected(null);
    if (questionIndex < questions.length - 1) {
      setQuestionIndex((current) => current + 1);
      return;
    }
    if (stageIndex < stages.length - 1) {
      setStageIndex((current) => current + 1);
      setQuestionIndex(0);
      setPhase("material");
      return;
    }
    finishAttempt(nextAnswers);
  }

  function retry() {
    if (passed || attemptsLeft <= 0 || deadlinePassed) return;
    setStageIndex(0); setQuestionIndex(0); setAnswers({}); setSelected(null);
    setRemaining(course.completionTime * 60); setPhase("material"); setCertificateName("");
    setCompletionState("idle"); setCompletionError(""); setCompletionPayload(null);
    setCertificateId("");
  }

  const passed = score >= course.passingMarks;
  const canDownloadCertificate =
  Boolean(certificateName.trim()) &&
  Boolean(certificateId) &&
  (!access || completionState === "saved");
  const material = stage?.material;
  const videoEmbed =
    material?.type === "video" ? getVideoEmbed(material.contentRef, embedParent || undefined) : null;

  async function downloadCertificate() {
    setCertificateError("");
    try {
      await generateCertificate({
        employeeName: certificateName.trim(),
        employeeId: employeeId || access?.employee.id || "N/A",
        courseTitle: course.title || course.name,
        completionDate: new Date().toLocaleDateString("en-GB"),
        score,
        certificateId,
        organizationName,
        logoUrl: certificateBranding?.logo,
        signatureUrl: certificateBranding?.signature,
      });
    } catch (error) {
      setCertificateError(
        error instanceof Error
          ? error.message
          : "Unable to generate the certificate. Please try again.",
      );
    }
  }

  function returnHome() {
    allowUnload.current = true;
    window.location.replace("/");
  }

  return (
    <main className="training-shell">
      <div className="training-orb training-orb--one" />
      <div className="training-orb training-orb--two" />
      <header className="training-topbar">
        <Link className="training-brand" href="/" aria-label="Phause home" onClick={(event) => { event.preventDefault(); returnHome(); }}><span className="training-brand__mark"><Image src={Logo} alt="Phause logo" width={20} height={20} className="h-5 w-5 object-contain" /></span></Link>
        <div className="training-topbar__center"><span className="training-live-dot" />SECURITY AWARENESS ACADEMY</div>
        <div className="training-topbar__right">
          {authenticated && <Countdown seconds={remaining} />}
          <Link className="training-exit" href="/training"><span>Exit course</span></Link>
        </div>
      </header>

      <section className="training-progress-wrap">
        <div className="training-progress-meta">
          <div><span className="training-kicker">{course.category}</span><h1>{course.title || course.name}</h1><p className="training-course-description">{course.description}</p></div>
          <div className="training-progress-count"><strong>{progress}%</strong><span>completed</span></div>
        </div>
        <div className="training-course-facts">
          <span className={`training-level training-level--${course.skillLevel.toLowerCase()}`}>{course.skillLevel} level</span>
          <span><Clock3 size={14} /> {course.completionTime} min</span>
          <span>Attempt until: <b>{new Date(`${course.attemptUntil.slice(0, 10)}T00:00:00`).toLocaleDateString()}</b></span>
          <span>Attempts: <b>{Math.max(0, course.maxAttempts - attemptsUsed)} / {course.maxAttempts} left</b></span>
          <span>Pass mark: <b>{course.passingMarks}%</b></span>
        </div>
        <div className="training-progress-track" role="progressbar" aria-label="Course completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><motion.div className="training-progress-fill" initial={false} animate={{ width: `${progress}%` }} transition={{ duration: .5 }} /></div>
        <div className="training-progress-bottom"><span>{authenticated ? `Section ${Math.min(stageIndex + 1, stages.length)} of ${stages.length}` : "Authentication required"}</span><span>{answeredCount} of {allQuestions.length} questions answered</span></div>
      </section>

      <div className={`training-layout ${!authenticated ? "is-locked" : ""}`} aria-disabled={!authenticated}>
        <section className="training-main-panel">
          <AnimatePresence mode="wait">
            {displayPhase === "material" && stage && (
              <motion.div key={`material-${stage.id}`} className="training-step" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="training-step-heading"><div><span className="training-step-label"><Play size={13} /> LEARNING MATERIAL</span><h2>{stage.title}</h2><p>Review this material carefully. Complete its knowledge check to continue.</p></div><span className="training-material-type">{material?.type || "Assessment"}</span></div>
                {material?.type === "video" && material.contentRef && <div className="training-video-frame">
                  {videoEmbed?.kind === "iframe" && <>
                    <iframe title={material.title} src={videoEmbed.src} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                    <a className="training-video-open" href={material.contentRef} target="_blank" rel="noreferrer">Open original video ↗</a>
                  </>}
                  {videoEmbed?.kind === "file" && (videoErrorUrl === material.contentRef
                    ? <p className="training-media-error" role="status">This video file could not be played here. <a href={material.contentRef} target="_blank" rel="noreferrer">Open video in a new tab</a>.</p>
                    : <video key={material.contentRef} className="training-video" controls playsInline preload="metadata" onError={() => setVideoErrorUrl(material.contentRef)} onCanPlay={() => setVideoErrorUrl("")}><source src={videoEmbed.src} />Your browser does not support video playback.</video>)}
                  {(!videoEmbed || videoEmbed.kind === "link") && <div className="training-video-link"><p>This video host cannot be embedded in the course.</p><a href={videoEmbed?.src ?? material.contentRef} target="_blank" rel="noreferrer">Open video ↗</a></div>}
                </div>}
                {material?.type === "pdf" && material.contentRef && <div className="training-document-viewer"><div className="training-document-toolbar"><FileText size={18} /><span>{material.title}</span><a href={material.contentRef} target="_blank" rel="noreferrer">Open PDF ↗</a></div><iframe title={material.title} src={`${material.contentRef}#toolbar=1&navpanes=0`} /></div>}
                {material?.type === "image" && material.contentRef && <div className="training-image-viewer"><img src={material.contentRef} alt={material.title} /><span><ImageIcon size={15} /> {material.title}</span></div>}
                {material && !material.contentRef && <div className="training-question-card"><h3>{material.title}</h3><p>This learning material is currently unavailable.</p></div>}
                {!material && <div className="training-question-card"><h3>Final knowledge check</h3><p>Answer the questions to complete your training.</p></div>}
                <div className="training-actions training-actions--end"><button className="training-button training-button--primary" disabled={!authenticated} onClick={questions.length ? openQuestions : continueMaterial}>{questions.length ? "Continue to questions" : "Continue to next section"}<ArrowRight size={17} /></button></div>
              </motion.div>
            )}
            {displayPhase === "question" && question && (
              <motion.div key={question.id} className="training-step" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="training-step-heading"><div><span className="training-step-label">KNOWLEDGE CHECK</span><h2>Check your understanding</h2><p>Choose one answer to unlock the next step.</p></div><span className="training-question-number">{questionIndex + 1}/{questions.length}</span></div>
                <div className="training-question-card"><div className="training-question-card__top"><span>{question.type === "true_false" ? "TRUE OR FALSE" : "MULTIPLE CHOICE"}</span><span>{stage?.title}</span></div><h3>{question.question}</h3><div className="training-options" role="radiogroup" aria-label="Answer options">{question.options.map((option, index) => <button key={`${question.id}-${index}`} type="button" role="radio" aria-checked={selected === index} className={`training-option ${selected === index ? "is-selected" : ""}`} onClick={() => setSelected(index)} disabled={!authenticated}><span className="training-option__letter">{String.fromCharCode(65 + index)}</span><span>{option}</span><span className="training-option__radio">{selected === index && <span />}</span></button>)}</div><div className="training-question-hint"><LockKeyhole size={14} /> Next remains locked until you select and submit an answer.</div></div>
                <div className="training-actions training-actions--between"><button className="training-button training-button--quiet" disabled={!authenticated} onClick={() => setPhase("material")}><ArrowLeft size={16} /> Back to material</button><button className="training-button training-button--primary" disabled={!authenticated || selected === null} onClick={submitAnswer}>Submit answer <ArrowRight size={17} /></button></div>
              </motion.div>
            )}
            {displayPhase === "result" && <motion.div key="result" className="training-step training-result" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}><div className={`training-result-icon ${passed ? "is-correct" : "is-incorrect"}`}>{passed ? <CheckCircle2 size={32} /> : <XCircle size={32} />}</div><span className="training-step-label">TRAINING RESULT</span><h2>{passed ? "Training completed successfully" : "You did not reach the passing mark"}</h2><p className="training-result-copy">Your score is <b>{score}%</b>. The required passing mark is {course.passingMarks}%.</p>{access && <div className={`training-completion-status is-${completionState}`} role="status" aria-live="polite">{completionState === "saving" && "Saving your completion…"}            {completionState === "saved" && "Your training result has been recorded."}{completionState === "failed" && <>Unable to save completion: {completionError} <button type="button" onClick={() => completionPayload && void saveCompletion(completionPayload)}>Retry saving</button></>}</div>}<div className="training-result-summary"><span>Correct answers</span><strong>{correctCount} / {allQuestions.length}</strong></div>{passed && <div className="training-certificate-form"><label htmlFor="certificate-name">Name for your certificate</label><input id="certificate-name" value={certificateName} onChange={(event) => setCertificateName(event.target.value)} placeholder="Enter your full name" /><button
  type="button"
  className="training-button training-button--primary"
  disabled={!canDownloadCertificate}
  onClick={() => void downloadCertificate()}
>
  <Award size={17} />
  Download Certificate PDF
</button>
{certificateId && <p className="training-certificate-note">Certificate ID: {certificateId}</p>}
{certificateError && <p className="training-auth-error" role="alert">{certificateError}</p>}

{access && completionState !== "saved" && (
  <p className="training-certificate-note">
    Your certificate will be available once your course completion
    has been successfully recorded.
  </p>
)}
</div>}{!passed && <button className="training-button training-button--primary" disabled={attemptsLeft <= 0 || deadlinePassed} onClick={retry}>{attemptsLeft > 0 ? `Try again (${attemptsLeft} left)` : "No attempts remaining"}<ArrowRight size={17} /></button>}</motion.div>}
            {displayPhase === "expired" && <motion.div key="expired" className="training-step training-result" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><div className="training-result-icon is-incorrect"><Clock3 size={32} /></div><h2>Time is up</h2><p className="training-result-copy">Your training time has expired. Your answers have been locked.</p></motion.div>}
          </AnimatePresence>
        </section>
        <aside className="training-sidebar"><div className="training-sidebar-card"><span className="training-step-label">COURSE OVERVIEW</span><h3>{course.title || course.name}</h3><p>{course.description}</p><div className="training-sidebar-stat"><span>Skill level</span><b>{course.skillLevel}</b></div><div className="training-sidebar-stat"><span>Passing marks</span><b>{course.passingMarks}%</b></div><div className="training-sidebar-stat"><span>Attempts remaining</span><b>{Math.max(0, course.maxAttempts - attemptsUsed)} / {course.maxAttempts}</b></div><div className="training-sidebar-stat"><span>Attempt deadline</span><b>{course.attemptUntil}</b></div>{course.tags?.length > 0 && <div className="training-tags">{course.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</div></aside>
      </div>

      {!authenticated && <div className="training-auth-backdrop"><section className="training-auth-modal" role="dialog" aria-modal="true" aria-labelledby="training-auth-title"><div className="training-auth-icon"><LockKeyhole size={23} /></div><span className="training-step-label">IDENTITY VERIFICATION</span><h2 id="training-auth-title">Verify your work email</h2><p>Enter your registered company email address to unlock this training. The course remains locked until your identity is verified.</p><form onSubmit={authenticate}><label htmlFor="training-email">Work email address</label><input id="training-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@company.com" /><button className="training-button training-button--primary" type="submit" disabled={authBusy || !email.trim() || deadlinePassed}>{deadlinePassed ? "Training deadline passed" : authBusy ? "Verifying…" : "Verify and start training"}<ArrowRight size={17} /></button>{authError && <p className="training-auth-error" role="alert">{authError}</p>}</form><div className="training-auth-footnote"><ShieldCheck size={15} /> Secure access · {employeeId ? `Employee ${employeeId}` : "Registered employees only"}</div></section></div>}
      {showReloadWarning && <div className="training-reload-backdrop"><section className="training-reload-modal" role="alertdialog" aria-modal="true" aria-labelledby="training-reload-title" aria-describedby="training-reload-description"><div className="training-reload-icon"><XCircle size={23} /></div><span className="training-reload-kicker">TEST IN PROGRESS</span><h2 id="training-reload-title">Leave this assessment?</h2><p id="training-reload-description">Refreshing will end this test. If you continue, you will be returned to the home page and this attempt will not be resumed.</p><div className="training-reload-actions"><button type="button" className="training-button training-button--quiet" onClick={() => setShowReloadWarning(false)}>Stay on test</button><button type="button" className="training-button training-button--danger" onClick={returnHome}>Leave test and go home</button></div></section></div>}
    </main>
  );
}
