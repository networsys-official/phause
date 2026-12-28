import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/training/access/[token]/complete/route";
import { fetchTrainingAccess } from "@/features/training/training-access-service";

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.TRAINING_API_BASE_URL;
});

const accessPayload = {
  module: {
    id: "module-1",
    name: "Workplace Safety",
    title: "Workplace Safety",
    category: "Safety",
    slug: "workplace-safety",
    description: "Safety course",
    banner: null,
    thumbnailUrl: "",
    skillLevel: "intermediate",
    completionTime: 30,
    tags: ["Safety"],
    maxAttempts: 3,
    passingMarks: 70,
    attemptUntil: "2026-12-25",
    employeeIds: ["employee-1"],
    questions: [{
      type: "true_false",
      options: ["True", "False"],
      question: "Know this?",
      correctAnswer: 0,
      correctAnswerText: "True",
    }],
    videos: [{
      type: "video",
      title: "Emergency training",
      questions: [],
      contentRef: "https://media.example/video.mp4",
    }],
    materials: [{
      type: "pdf",
      title: "Safety guide",
      questions: [],
      contentRef: "https://media.example/guide.pdf",
    }, {
      type: "image",
      title: "Safety poster",
      questions: [],
      contentRef: "https://media.example/poster.png",
    }],
  },
  employee: { id: "employee-1", name: "Sumit", email: "sumit@example.com" },
  organization: { name: "Example Organization" },
  certificateBranding: {
    logo: "https://media.example/logo.png",
    signature: "https://media.example/signature.png",
  },
  status: "pending",
  expiresAt: "2026-12-25T23:59:59.999Z",
};

describe("token-based training access", () => {
  it("loads and maps all course sections without exposing the employee email to the player", async () => {
    process.env.TRAINING_API_BASE_URL = "https://training.example/api";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(accessPayload), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await fetchTrainingAccess("access/token");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://training.example/api/training/access/access%2Ftoken",
      { cache: "no-store" },
    );
    expect(result.course).toMatchObject({
      slug: "workplace-safety",
      attemptUntil: "2026-12-25T23:59:59.999Z",
      questions: [{ id: "final-question-1", question: "Know this?" }],
      materials: [
        { id: "material-1", title: "Safety guide", contentRef: "https://media.example/guide.pdf" },
        { id: "material-2", title: "Safety poster", contentRef: "https://media.example/poster.png" },
      ],
      videos: [{ id: "video-1", title: "Emergency training", contentRef: "https://media.example/video.mp4" }],
    });
    expect(result.access.employee).toEqual({ id: "employee-1", name: "Sumit" });
    expect(result.organizationName).toBe("Example Organization");
    expect(result.certificateBranding).toEqual({
      logo: "https://media.example/logo.png",
      signature: "https://media.example/signature.png",
    });
    expect(JSON.stringify(result)).not.toContain("sumit@example.com");
  });

  it("posts the full completion payload to the token-specific API endpoint", async () => {
    process.env.TRAINING_API_BASE_URL = "https://training.example/api";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "completed" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const payload = {
      moduleId: "module-1",
      employeeId: "employee-1",
      status: "completed",
      score: 100,
      answers: [{ questionId: "final-question-1", selectedAnswerIndex: 0, isCorrect: true }],
    };

    const response = await POST(
      new Request("http://localhost/api/training/access/token-123/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
      { params: Promise.resolve({ token: "token-123" }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "completed" });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://training.example/api/training/access/token-123/complete",
      expect.objectContaining({
        method: "POST",
        cache: "no-store",
        body: JSON.stringify(payload),
      }),
    );
  });

  it("returns a validation error instead of posting malformed completion data", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      new Request("http://localhost/api/training/access/token-123/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([]),
      }),
      { params: Promise.resolve({ token: "token-123" }) },
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
