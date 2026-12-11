import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, beforeEach, vi } from "vitest";
import { InterviewListView } from "../InterviewListView";
import type { InterviewQuestion } from "@/lib/interview/types";
import { saveDraft } from "@/lib/interview/draftStore";
import { INTERVIEW_LESSONS, parseInterviewViewParams } from "@/lib/interview/viewState";
import { getAllInterviewQuestions } from "@/lib/interview";

vi.mock("@/components/ui/MermaidRenderer", () => ({ MermaidRenderer: () => null }));
const accountMock = vi.hoisted(() => ({ role: "admin" as "admin" | "user", requestLogin: vi.fn() }));
vi.mock("@/lib/auth/AccountProvider", () => ({
  useAccount: () => ({ user: { id: "test-user", name: "Admin", email: "admin@example.com", role: accountMock.role }, loading: false, requestLogin: accountMock.requestLogin }),
}));

const mockQuestions: InterviewQuestion[] = [
  {
    id: "test-001",
    title: "Sự khác biệt giữa equals() và hashCode()?",
    category: "java-core",
    difficulty: "junior",
    tags: ["Object", "equals"],
    companies: ["FPT Software"],
    summary: "equals so sánh ngữ nghĩa, hashCode sinh mã băm cho HashMap.",
    answerMarkdown: "### Chi tiết câu trả lời về equals và hashCode.",
    keyTakeaways: ["Luôn override cả hai cùng lúc."],
    relatedProblems: [1],
  },
  {
    id: "test-002",
    title: "Từ khóa volatile và JMM trong Java?",
    category: "concurrency",
    difficulty: "senior",
    tags: ["volatile", "concurrency"],
    companies: ["Shopee"],
    summary: "volatile đảm bảo visibility và cấm reordering lệnh.",
    answerMarkdown: "### Chi tiết về volatile và CPU cache barrier.",
    keyTakeaways: ["volatile không đảm bảo tính nguyên tử."],
  },
];

describe("InterviewListView Component", () => {
  beforeEach(() => {
    accountMock.role = "admin";
    accountMock.requestLogin.mockClear();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/interview");
  });

  it("shows each starter session in order with answers hidden and restores the full bank", async () => {
    const questions = getAllInterviewQuestions();
    window.history.replaceState({}, "", "/interview/?edit=true&view=java&recall=answers&difficulty=senior");
    const { container } = render(<InterviewListView initialQuestions={questions} />);
    const ids = () => Array.from(container.querySelectorAll("article[id^='question-']"), node => node.id.slice(9));
    expect(ids()).toEqual(["q-067", "q-091", "q-112", "q-149"]);
    expect(screen.getAllByText(/Xem tóm tắt nhanh/)).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: /Spring và API đơn hàng/ }));
    expect(ids()).toEqual(["q-192", "q-215", "q-190", "q-309"]);
    fireEvent.click(screen.getByRole("button", { name: /Dữ liệu và đặt hàng/ }));
    expect(ids()).toEqual(["q-336", "q-175", "q-410", "q-480"]);
    await waitFor(() => expect(location.search).toContain("view=checkout"));
    expect(location.search).toContain("edit=true");
    fireEvent.click(screen.getByRole("button", { name: "Trở về kho câu hỏi" }));
    expect(ids().length).toBeGreaterThan(4);
    expect(ids().every(id => questions.find(q => q.id === id)?.difficulty === "senior")).toBe(true);
  });

  it("has 22 addressable lessons with five distinct, fully prepared questions each", () => {
    const bank = new Map(getAllInterviewQuestions().map(q => [q.id, q]));
    expect(INTERVIEW_LESSONS).toHaveLength(22);
    const seen = new Set<string>();
    for (const { ids, view } of INTERVIEW_LESSONS) {
      expect(parseInterviewViewParams(new URLSearchParams({ view })).viewMode).toBe(view);
      expect(ids).toHaveLength(5);
      for (const id of ids) {
        const question = bank.get(id)!;
        const drill = question.answerMarkdown.split("\n---\n")[0];
        expect(drill).toContain(question.summary);
        expect(drill).toContain("**Ví dụ**");
        expect(drill).toContain("**Lỗi dễ mắc**");
        expect(drill.match(/\?\*\* .+/g)).toHaveLength(2);
        seen.add(id);
      }
    }
    expect(seen.size).toBe(110);
  });

  it("does not open the editor for ordinary users even if URL requests edit=true", () => {
    accountMock.role = "user";
    window.history.replaceState({}, "", "/interview/?edit=true&editQuestion=test-001");
    render(<InterviewListView initialQuestions={mockQuestions} />);
    expect(screen.queryByRole("button", { name: "Thêm câu hỏi" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Vào chế độ biên tập/ })).toBeNull();
    expect(screen.queryByRole("dialog", { name: /Chỉnh sửa/ })).toBeNull();
  });

  it("does not expose unpublished local drafts to a different signed-in ordinary user", async () => {
    accountMock.role = "user";
    saveDraft({ ...mockQuestions[0], title: "Unpublished admin draft" }, mockQuestions[0]);
    render(<InterviewListView initialQuestions={mockQuestions} />);
    await waitFor(() => expect(screen.getByText(mockQuestions[0].title)).toBeInTheDocument());
    expect(screen.queryByText("Unpublished admin draft")).toBeNull();
  });

  it("guest progress action shows contextual login instead of a dead disabled button", () => {
    accountMock.role = "user";
    render(<InterviewListView initialQuestions={mockQuestions} />);
    const button = screen.getAllByRole("button", { name: "Đánh dấu đã hiểu" })[0];
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(accountMock.requestLogin).toHaveBeenCalledTimes(1);
  });

  it("keeps the tab filter when switching from admin to a regular account", async () => {
    const first = render(<InterviewListView initialQuestions={mockQuestions} />);
    fireEvent.click(screen.getByRole("button", { name: "Junior (Cơ bản)" }));
    await waitFor(() => expect(sessionStorage.getItem("interview_view_state_v1")).toContain("difficulty=junior"));
    first.unmount();

    accountMock.role = "user";
    window.history.replaceState({}, "", "/interview?auth=connected");
    render(<InterviewListView initialQuestions={mockQuestions} />);

    expect(screen.getByRole("button", { name: "Junior (Cơ bản)" })).toHaveClass("bg-emerald-500");
    expect(screen.queryByRole("button", { name: "Thêm câu hỏi" })).toBeNull();
    expect(screen.queryByText("Từ khóa volatile và JMM trong Java?")).toBeNull();
  });

  it("renders the main heading and question count", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    expect(screen.getByRole("heading", { name: /Bộ Câu Hỏi Phỏng Vấn Java/i })).toBeDefined();
    expect(screen.getByText(/2 câu hỏi chọn lọc/i)).toBeDefined();
  });

  it("shows text size controls inside the right study rail and keeps a smaller-screen fallback", () => {
    const { container } = render(<InterviewListView initialQuestions={mockQuestions} />);
    const rail = container.querySelector("aside.sticky");
    expect(rail).toBeInTheDocument();
    expect(rail?.textContent).toContain("Cỡ chữ bài học");
    expect(rail?.querySelector('[role="group"][aria-label="Điều chỉnh cỡ chữ"]')).toBeInTheDocument();

    const headerFallback = container.querySelector("header .\\32 xl\\:hidden");
    expect(headerFallback).toBeInTheDocument();
    expect(headerFallback?.querySelector('[role="group"][aria-label="Điều chỉnh cỡ chữ"]')).toBeInTheDocument();
  });

  it("renders all initial question cards", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    expect(screen.getByText("Sự khác biệt giữa equals() và hashCode()?")).toBeDefined();
    expect(screen.getByText("Từ khóa volatile và JMM trong Java?")).toBeDefined();
  });

  it("filters questions by search query", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    const searchInput = screen.getByPlaceholderText(/Tìm theo câu hỏi/i);
    fireEvent.change(searchInput, { target: { value: "volatile" } });

    expect(screen.getByText("Từ khóa volatile và JMM trong Java?")).toBeDefined();
    expect(screen.queryByText("Sự khác biệt giữa equals() và hashCode()?")).toBeNull();
  });

  it("never renumbers q-010 to #001 when a search leaves one question", () => {
    accountMock.role = "user";
    const questions = [
      { ...mockQuestions[0], id: "q-010", title: "MinIO là gì? Vì sao dùng MinIO?" },
      { ...mockQuestions[1], id: "q-020" },
    ];
    const { container } = render(<InterviewListView initialQuestions={questions} />);
    fireEvent.change(screen.getByPlaceholderText(/Tìm theo câu hỏi/i), { target: { value: "010" } });
    const cards = container.querySelectorAll("article[id^='question-']");
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveAttribute("id", "question-q-010");
    expect(cards[0]).toHaveTextContent("#010");
    expect(cards[0]).not.toHaveTextContent("#001");
  });

  it("opens the exact deep-linked question despite filters and supports Back/Forward", () => {
    accountMock.role = "admin";
    const questions = [
      { ...mockQuestions[0], id: "q-010", title: "MinIO là gì?", difficulty: "senior" as const },
      { ...mockQuestions[1], id: "q-020" },
    ];
    window.history.replaceState({}, "", "/interview/?questionId=q-010&difficulty=junior&edit=true");
    const { container } = render(<InterviewListView initialQuestions={questions} />);
    expect(container.querySelector("#question-q-010")).toBeInTheDocument();
    expect(container.querySelector("#question-q-020")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Quay lại danh sách" }));
    expect(window.location.search).toContain("edit=true");
    expect(window.location.search).not.toContain("questionId");
    expect(container.querySelector("#question-q-010")).not.toBeInTheDocument();
    window.history.pushState({}, "", "/interview/?questionId=q-010&difficulty=junior&edit=true");
    fireEvent.popState(window);
    expect(container.querySelector("#question-q-010")).toBeInTheDocument();
  });

  it("copies a clean canonical question URL without auth or filter values", async () => {
    const questions = [{ ...mockQuestions[0], id: "q-010" }];
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    window.history.replaceState({}, "", "/interview/?auth=connected&edit=true&difficulty=junior");
    render(<InterviewListView initialQuestions={questions} />);
    fireEvent.click(screen.getByRole("button", { name: "Sao chép liên kết câu hỏi" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const url = new URL(writeText.mock.calls[0][0] as string);
    expect(url.pathname).toBe("/interview/");
    expect(url.searchParams.get("questionId")).toBe("q-010");
    expect(url.searchParams.has("auth")).toBe(false);
    expect(url.searchParams.has("difficulty")).toBe(false);
    expect(window.location.search).toContain("edit=true");
  });

  it("shows summary by default and allows toggling full answers", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    // Summary text is visible by default
    expect(screen.getByText(/equals so sánh ngữ nghĩa/i)).toBeDefined();

    // Toggle full answers mode
    const fullModeBtn = screen.getByRole("button", { name: /Đầy đủ/i });
    fireEvent.click(fullModeBtn);
    expect(screen.getAllByText(/Chi tiết câu trả lời/i).length).toBeGreaterThan(0);
  });

  it("toggles full answer expansion", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    const expandButtons = screen.getAllByText(/Xem đáp án chi tiết/i);
    expect(expandButtons.length).toBeGreaterThan(0);

    fireEvent.click(expandButtons[0]);

    expect(screen.getByText("Thu gọn đáp án")).toBeDefined();
  });

  it("shows empty state when no questions match", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    const searchInput = screen.getByPlaceholderText(/Tìm theo câu hỏi/i);
    fireEvent.change(searchInput, { target: { value: "not-found-term-xyz" } });

    expect(screen.getByText("Không tìm thấy câu hỏi phù hợp")).toBeDefined();
  });

  it("opens and closes presentation mode via header button", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    const presentationBtn = screen.getByRole("button", { name: /Trình chiếu \(P\)/i });
    fireEvent.click(presentationBtn);

    expect(screen.getByRole("dialog", { name: /Trình chiếu/i })).toBeDefined();

    // Close presentation mode with Escape
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: /Trình chiếu/i })).toBeNull();
  });

  it("toggles presentation mode using key P", () => {
    render(<InterviewListView initialQuestions={mockQuestions} />);

    fireEvent.keyDown(window, { key: "p" });
    expect(screen.getByRole("dialog", { name: /Trình chiếu/i })).toBeDefined();

    fireEvent.keyDown(window, { key: "p" });
    expect(screen.queryByRole("dialog", { name: /Trình chiếu/i })).toBeNull();
  });

  it("mở lại modal sau reload dùng phần đã lưu thay vì dữ liệu gốc", () => {
    saveDraft({ ...mockQuestions[0], answerMarkdown: "Nội dung đã chỉnh sửa và lưu" }, mockQuestions[0]);
    localStorage.setItem("interview_edit_mode", "true");
    sessionStorage.setItem("interview_editing_id", mockQuestions[0].id);
    render(<InterviewListView initialQuestions={mockQuestions} />);
    expect(screen.getByPlaceholderText("Nhập nội dung câu trả lời chi tiết bằng cú pháp Markdown...")).toHaveValue("Nội dung đã chỉnh sửa và lưu");
  });
});
