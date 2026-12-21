import {
  parseTrainingAccessResponse,
  type CertificateBranding,
  type TrainingAccessContext,
} from "@/features/training/training-access";
import type { TrainingCourse } from "@/features/training/training-mock-data";

const DEFAULT_TRAINING_API_BASE_URL = "https://phishingsimulation.webandappdevelopmenttech.com/api";

export class TrainingAccessApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TrainingAccessApiError";
  }
}

export type TrainingAccessData = {
  course: TrainingCourse;
  access: TrainingAccessContext;
  organizationName: string;
  certificateBranding: CertificateBranding;
};

function getAccessEndpoint(token: string): string {
  const configuredBase = process.env.TRAINING_API_BASE_URL?.trim();
  const baseUrl = configuredBase || DEFAULT_TRAINING_API_BASE_URL;

  try {
    const url = new URL(baseUrl);
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      throw new Error("The training API must use HTTPS.");
    }
    if (url.username || url.password || url.search || url.hash) {
      throw new Error("The training API base URL is invalid.");
    }
    return `${url.toString().replace(/\/$/, "")}/training/access/${encodeURIComponent(token)}`;
  } catch (error) {
    if (error instanceof TrainingAccessApiError) throw error;
    throw new TrainingAccessApiError("The training service is not configured correctly.", 503);
  }
}

export async function fetchTrainingAccess(token: string): Promise<TrainingAccessData> {
  if (!token.trim()) {
    throw new TrainingAccessApiError("This training link is invalid.", 400);
  }

  const endpoint = getAccessEndpoint(token);
  let response: Response;
  try {
    response = await fetch(endpoint, { cache: "no-store" });
  } catch {
    throw new TrainingAccessApiError("The training service is temporarily unavailable.", 502);
  }

  if (!response.ok) {
    const message = response.status === 404 || response.status === 410
      ? "This training link is invalid or has expired."
      : "Unable to load this training right now. Please try again later.";
    throw new TrainingAccessApiError(message, response.status);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new TrainingAccessApiError("The training service returned an invalid response.", 502);
  }

  try {
    return parseTrainingAccessResponse(payload, token);
  } catch {
    throw new TrainingAccessApiError("The training service returned incomplete course data.", 502);
  }
}

export async function postTrainingCompletion(token: string, payload: unknown): Promise<Response> {
  if (!token.trim()) {
    throw new TrainingAccessApiError("This training link is invalid.", 400);
  }

  const endpoint = `${getAccessEndpoint(token)}/complete`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    throw new TrainingAccessApiError("The training service is temporarily unavailable.", 502);
  }
  return response;
}
