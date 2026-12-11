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
      expect(drill).toContain("**Ví dụ**");
      expect(drill).toContain("**Lỗi dễ mắc**");
      expect(drill.match(/\?\*\* .+/g)).toHaveLength(2);
      seen.add(id);
    }
  }
  expect(seen.size).toBe(110);
});
