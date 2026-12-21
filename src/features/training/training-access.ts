import type { TrainingCourse, TrainingMaterial, TrainingQuestion } from "@/features/training/training-mock-data";

export type TrainingAccessContext = {
  token: string;
  moduleId: string;
  employee: {
    id: string;
    name: string;
  };
  status: string;
  expiresAt: string;
};

export type CertificateBranding = {
  logo?: string;
  signature?: string;
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(record: JsonRecord, key: string, label: string): string {
  const value = record[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`The training response is missing ${label}.`);
  }
  return value;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function requiredNumber(record: JsonRecord, key: string, label: string): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`The training response has an invalid ${label}.`);
  }
  return value;
}

function stringArray(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`The training response has an invalid ${label}.`);
  }
  return value;
}

function parseQuestion(value: unknown, id: string): TrainingQuestion {
  if (!isRecord(value)) throw new Error("The training response contains an invalid question.");
  const type = value.type;
  if (type !== "multiple_choice" && type !== "true_false") {
    throw new Error("The training response contains an unsupported question type.");
  }
  const options = stringArray(value.options, "question options");
  const correctAnswer = requiredNumber(value, "correctAnswer", "correct answer");
  if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
    throw new Error("The training response contains an invalid correct answer.");
  }

  return {
    id,
    type,
    options,
    question: requiredString(value, "question", "a question prompt"),
    correctAnswer,
    correctAnswerText: optionalString(value.correctAnswerText),
    explanation: optionalString(value.explanation),
  };
}

function parseQuestions(value: unknown, prefix: string): TrainingQuestion[] {
  if (!Array.isArray(value)) throw new Error("The training response contains an invalid question list.");
  return value.map((question, index) => parseQuestion(question, `${prefix}-question-${index + 1}`));
}

function parseMaterial(value: unknown, id: string): TrainingMaterial {
  if (!isRecord(value)) throw new Error("The training response contains an invalid learning material.");
  const type = value.type;
  if (type !== "video" && type !== "pdf" && type !== "image") {
    throw new Error("The training response contains an unsupported learning material type.");
  }
  if (value.questions !== undefined && !Array.isArray(value.questions)) {
    throw new Error("The training response contains an invalid material question list.");
  }

  return {
    id,
    type,
    title: requiredString(value, "title", "a material title"),
    contentRef: optionalString(value.contentRef) ?? "",
    questions: parseQuestions(value.questions ?? [], id),
  };
}

function parseMaterials(value: unknown, prefix: string): TrainingMaterial[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error("The training response contains an invalid material list.");
  return value.map((material, index) => parseMaterial(material, `${prefix}-${index + 1}`));
}

export function parseTrainingAccessResponse(
  payload: unknown,
  token: string,
): {
  course: TrainingCourse;
  access: TrainingAccessContext;
  organizationName: string;
  certificateBranding: CertificateBranding;
} {
  if (!isRecord(payload) || !isRecord(payload.module) || !isRecord(payload.employee)) {
    throw new Error("The training service returned an invalid access response.");
  }

  const moduleData = payload.module;
  const employee = payload.employee;
  const organization = isRecord(payload.organization) ? payload.organization : {};
  const branding = isRecord(payload.certificateBranding)
    ? payload.certificateBranding
    : {};
  const moduleId = requiredString(moduleData, "id", "a module ID");
  const employeeId = requiredString(employee, "id", "an employee ID");
  const employeeName = requiredString(employee, "name", "an employee name");
  const status = requiredString(payload, "status", "an access status");
  const expiresAt = requiredString(payload, "expiresAt", "an access expiration date");
  const expirationDate = new Date(expiresAt);
  if (Number.isNaN(expirationDate.getTime())) {
    throw new Error("The training response has an invalid access expiration date.");
  }

  const slug = requiredString(moduleData, "slug", "a module slug");
  const course: TrainingCourse = {
    name: requiredString(moduleData, "name", "a module name"),
    title: requiredString(moduleData, "title", "a module title"),
    category: requiredString(moduleData, "category", "a module category"),
    slug,
    description: requiredString(moduleData, "description", "a module description"),
    banner: optionalString(moduleData.banner),
    thumbnailUrl: optionalString(moduleData.thumbnailUrl),
    skillLevel: requiredString(moduleData, "skillLevel", "a skill level"),
    completionTime: requiredNumber(moduleData, "completionTime", "completion time"),
    tags: stringArray(moduleData.tags, "module tags"),
    maxAttempts: requiredNumber(moduleData, "maxAttempts", "maximum attempts"),
    passingMarks: requiredNumber(moduleData, "passingMarks", "passing marks"),
    attemptUntil: expiresAt,
    employeeIds: stringArray(moduleData.employeeIds, "employee IDs"),
    questions: parseQuestions(moduleData.questions, "final"),
    materials: parseMaterials(moduleData.materials, "material"),
    videos: parseMaterials(moduleData.videos, "video"),
  };

  return {
    course,
    organizationName: optionalString(organization.name) ?? "",
    certificateBranding: {
      logo: optionalString(branding.logo),
      signature: optionalString(branding.signature),
    },
    access: {
      token,
      moduleId,
      employee: { id: employeeId, name: employeeName },
      status,
      expiresAt,
    },
  };
}
