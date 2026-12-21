import type { Metadata } from "next";
import { CoursePlayer } from "@/components/training/course-player";
import {
  TrainingAccessApiError,
  fetchTrainingAccess,
  type TrainingAccessData,
} from "@/features/training/training-access-service";

export const metadata: Metadata = {
  title: "Security Awareness Training | Phause",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Props = {
  params: Promise<{ token: string }>;
};

export default async function TrainingAccessPage({ params }: Props) {
  const { token } = await params;
  let data: TrainingAccessData | null = null;
  let errorMessage: string | null = null;

  try {
    data = await fetchTrainingAccess(token);
  } catch (error) {
    if (!(error instanceof TrainingAccessApiError)) throw error;
    errorMessage = error.message;
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-[#070d14] px-5 py-16 text-slate-100">
        <section className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-[#101d29] p-8 text-slate-100 shadow-2xl">
          <h1 className="text-[22px] font-bold">Training link unavailable</h1>
          <p className="mt-3 text-base leading-6 text-slate-300">
            {errorMessage}
          </p>
        </section>
      </main>
    );
  }

  return (
    <CoursePlayer
      course={data.course}
      access={data.access}
      organizationName={data.organizationName}
      certificateBranding={data.certificateBranding}
    />
  );
}
