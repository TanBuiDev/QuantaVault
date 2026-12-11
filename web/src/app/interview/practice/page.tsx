import { Suspense } from "react";
import { InterviewStudyPlan } from "@/features/interview/InterviewStudyPlan";
import { getInterviewQuestionById } from "@/lib/interview";
import lessons from "@/data/interview-practice.json";

export const metadata = { title: "Luyện phỏng vấn Java · 110 câu, 22 buổi" };

export default function InterviewPracticePage() {
  const plan = lessons.map(lesson => ({
    label: lesson.label,
    questions: lesson.questions.map(item => {
      const question = getInterviewQuestionById(item.id);
      if (!question) throw new Error(`Missing interview question ${item.id}`);
      return { ...item, title: item.title ?? question.title };
    }),
  }));

  return (
    <Suspense fallback={<p role="status" className="p-6">Đang tải buổi học…</p>}>
      <InterviewStudyPlan lessons={plan} />
    </Suspense>
  );
}
