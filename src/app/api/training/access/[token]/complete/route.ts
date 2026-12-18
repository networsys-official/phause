import { NextResponse } from "next/server";
import { TrainingAccessApiError, postTrainingCompletion } from "@/features/training/training-access-service";

function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const payload: unknown = await request.json().catch(() => null);
  if (!isJsonRecord(payload)) {
    return NextResponse.json({ message: "A valid completion payload is required." }, { status: 400 });
  }

  try {
    const upstreamResponse = await postTrainingCompletion(token, payload);
    if (upstreamResponse.status === 204) {
      return new NextResponse(null, {
        status: 204,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const upstreamPayload: unknown = await upstreamResponse.json().catch(() => null);
    return NextResponse.json(
      upstreamPayload ?? { message: upstreamResponse.ok ? "Completion recorded." : "Unable to record training completion." },
      { status: upstreamResponse.status, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (!(error instanceof TrainingAccessApiError)) throw error;
    return NextResponse.json(
      { message: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
