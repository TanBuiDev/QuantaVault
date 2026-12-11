import { expect, it } from "vitest";
import lessons from "@/data/interview-practice.json";
import { getInterviewQuestionById } from "../index";

it("keeps all 110 drills separate from the original bank and reuses its progress IDs", () => {
  expect(lessons).toHaveLength(22);
  const seen = new Set<string>();
  for (const lesson of lessons) {
    expect(lesson.questions).toHaveLength(5);
    for (const { id, drill } of lesson.questions) {
      const original = getInterviewQuestionById(id);
      expect(original).toBeDefined();
      expect(original?.answerMarkdown).not.toContain(drill);
      expect(drill).toContain("### Luyện trả lời");
      expect(drill).toContain("**Lỗi dễ mắc**");
      const [answer, followUps] = drill.split("### Hỏi sâu thêm");
      expect(answer).toContain("**Ví dụ**");
      expect(followUps.match(/^\*\*.+\?\*\* .+/gm)).toHaveLength(2);
      expect(followUps).not.toContain("<?**");
      expect(drill.split("```").length % 2).toBe(1);
      seen.add(id);
    }
  }
  expect(seen.size).toBe(110);
});

it("distinguishes the runtime, class format and compilation target in the JDK example", () => {
  const { drill } = lessons[0].questions.find(q => q.id === "q-042")!;
  expect(drill).toContain("Java Development Kit");
  expect(drill).toContain("Java Runtime Environment");
  expect(drill).toContain("Java Virtual Machine");
  expect(drill).toContain("javac --release 17 Cart.java");
  expect(drill).toContain("UnsupportedClassVersionError");
  expect(drill).toMatch(/21.*65.*17.*61/);
});
