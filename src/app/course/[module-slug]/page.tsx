import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMockCourse } from "@/features/training/training-mock-data";
import { CoursePlayer } from "@/components/training/course-player";

type Props = {
  params: Promise<{ "module-slug": string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { "module-slug": slug } = await params;
  const course = getMockCourse(slug);

  if (!course) {
    return { title: "Course not found | Phause" };
  }

  return {
    title: `${course.title} | Phause Training`,
    description: course.description,
    robots: { index: false, follow: false },
  };
}

export default async function TrainingCoursePage({ params }: Props) {
  const { "module-slug": slug } = await params;
  const course = getMockCourse(slug);

  if (!course) notFound();

  return <CoursePlayer course={course} />;
}
