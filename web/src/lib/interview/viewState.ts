import { INTERVIEW_CATEGORIES, type InterviewFilterState } from "@/lib/interview/types";
import { INTERVIEW_TOPIC_MAP } from "@/lib/interview/topics";
import { getUrlParams } from "@/lib/utils/urlParams";

/** Session-only view preference, separate from account progress and admin drafts. */
export const INTERVIEW_VIEW_STORAGE_KEY = "interview_view_state_v1";

export const STARTER_SESSIONS = [
  { view: "java", label: "Java và giỏ hàng", ids: ["q-067", "q-091", "q-112", "q-149"] },
  { view: "spring", label: "Spring và API đơn hàng", ids: ["q-192", "q-215", "q-190", "q-309"] },
  { view: "checkout", label: "Dữ liệu và đặt hàng", ids: ["q-336", "q-175", "q-410", "q-480"] },
] as const;

export const INTERVIEW_LESSONS = [
  { view: "lesson-1", label: "Java nền tảng", ids: ["q-042", "q-046", "q-051", "q-052", "q-054"] },
  { view: "lesson-2", label: "Chuỗi và hướng đối tượng", ids: ["q-087", "q-061", "q-057", "q-067", "q-077"] },
  { view: "lesson-3", label: "SOLID và Collections", ids: ["q-081", "q-108", "q-111", "q-091", "q-112"] },
  { view: "lesson-4", label: "Sắp xếp và xử lý dữ liệu", ids: ["q-118", "q-149", "q-153", "q-132", "q-134"] },
  { view: "lesson-5", label: "Spring và kiến trúc ứng dụng", ids: ["q-007", "q-192", "q-195", "q-199", "q-022"] },
  { view: "lesson-6", label: "Giao dịch và SQL", ids: ["q-190", "q-325", "q-328", "q-330", "q-336"] },
  { view: "lesson-7", label: "Dữ liệu và ORM", ids: ["q-339", "q-299", "q-308", "q-309", "q-211"] },
  { view: "lesson-8", label: "Quyền truy cập và dự án CoVie", ids: ["q-232", "q-215", "q-001", "q-003", "q-014"] },
  { view: "lesson-9", label: "Giá trị và kiểu dữ liệu", ids: ["q-049", "q-088", "q-089", "q-099", "q-106"] },
  { view: "lesson-10", label: "Cấu trúc dữ liệu", ids: ["q-110", "q-116", "q-120", "q-123", "q-125"] },
  { view: "lesson-11", label: "Stream và Optional", ids: ["q-139", "q-136", "q-143", "q-144", "q-148"] },
  { view: "lesson-12", label: "Bộ nhớ và đa luồng", ids: ["q-156", "q-158", "q-159", "q-174", "q-175"] },
  { view: "lesson-13", label: "Cấu hình Spring", ids: ["q-198", "q-201", "q-203", "q-204", "q-205"] },
  { view: "lesson-14", label: "Xử lý request", ids: ["q-218", "q-219", "q-221", "q-222", "q-224"] },
  { view: "lesson-15", label: "Ghi dữ liệu an toàn", ids: ["q-303", "q-305", "q-307", "q-356", "q-410"] },
  { view: "lesson-16", label: "Kiểm thử và xử lý lỗi", ids: ["q-465", "q-472", "q-476", "q-479", "q-480"] },
  { view: "lesson-17", label: "Thiết kế và mở rộng", ids: ["q-017", "q-084", "q-086", "q-025", "q-097"] },
  { view: "lesson-18", label: "Xử lý đồng thời", ids: ["q-122", "q-176", "q-178", "q-182", "q-184"] },
  { view: "lesson-19", label: "PostgreSQL chuyên sâu", ids: ["q-351", "q-359", "q-365", "q-366", "q-318"] },
  { view: "lesson-20", label: "Cache và sự kiện", ids: ["q-417", "q-418", "q-422", "q-425", "q-440"] },
  { view: "lesson-21", label: "Công cụ phát triển", ids: ["q-485", "q-487", "q-493", "q-495", "q-498"] },
  { view: "lesson-22", label: "Thực hành viết mã", ids: ["q-519", "q-521", "q-524", "q-527", "q-529"] },
] as const;

export const INTERVIEW_SESSIONS = [...STARTER_SESSIONS, ...INTERVIEW_LESSONS];

export type InterviewViewState = {
  filter: InterviewFilterState;
  currentPage: number;
  pageSize: number | "all";
  recallMode: "summaries" | "answers";
  viewMode: "list" | "path" | typeof INTERVIEW_SESSIONS[number]["view"];
};

export const DEFAULT_INTERVIEW_FILTER: InterviewFilterState = {
  search: "",
  category: "all",
  topic: "all",
  difficulty: "all",
  priority: "all",
  status: "all",
  company: "all",
};

const VIEW_PARAM_KEYS = ["search", "q", "category", "topic", "difficulty", "priority", "status", "company", "page", "size", "recall", "view"];
const DIFFICULTIES = ["all", "fresher", "junior", "middle", "senior"];
const PRIORITIES = ["all", "p1", "p2", "p3"];
const STATUSES = ["all", "not_started", "learned", "review", "bookmarked"];
const PAGE_SIZES = [15, 30, 50, 100];

export function parseInterviewViewParams(params: URLSearchParams): InterviewViewState {
  const category = params.get("category") || "all";
  const topic = params.get("topic") || "all";
  const difficulty = params.get("difficulty") || "all";
  const priority = params.get("priority") || "all";
  const status = params.get("status") || "all";
  const size = params.get("size");
  const parsedSize = size && /^\d+$/.test(size) ? Number(size) : 15;
  const rawPage = params.get("page");
  const parsedPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 1;

  return {
    filter: {
      search: params.get("search") || params.get("q") || "",
      category: category === "all" || Object.prototype.hasOwnProperty.call(INTERVIEW_CATEGORIES, category)
        ? category as InterviewFilterState["category"] : "all",
      topic: topic === "all" || Object.prototype.hasOwnProperty.call(INTERVIEW_TOPIC_MAP, topic)
        ? topic : "all",
      difficulty: DIFFICULTIES.includes(difficulty) ? difficulty as InterviewFilterState["difficulty"] : "all",
      priority: PRIORITIES.includes(priority) ? priority as NonNullable<InterviewFilterState["priority"]> : "all",
      status: STATUSES.includes(status) ? status as InterviewFilterState["status"] : "all",
      company: params.get("company") || "all",
    },
    currentPage: Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1,
    pageSize: size === "all" ? "all" : PAGE_SIZES.includes(parsedSize) ? parsedSize : 15,
    recallMode: params.get("recall") === "answers" ? "answers" : "summaries",
    viewMode: params.get("view") === "path" ? "path" : INTERVIEW_SESSIONS.find(session => session.view === params.get("view"))?.view ?? "list",
  };
}

/** Explicit URL view params take priority; edit/auth params alone don't override remembered filters. */
export function getInterviewViewState(): InterviewViewState {
  const url = getUrlParams();
  if (VIEW_PARAM_KEYS.some((key) => url.has(key))) return parseInterviewViewParams(url);
  if (typeof window !== "undefined") {
    try {
      const saved = window.sessionStorage.getItem(INTERVIEW_VIEW_STORAGE_KEY);
      if (saved) return parseInterviewViewParams(new URLSearchParams(saved));
    } catch {
      // Storage can be disabled; URL filtering remains functional.
    }
  }
  return parseInterviewViewParams(url);
}

/** Persist the same non-default state that is encoded in the view's URL. */
export function saveInterviewViewState(view: InterviewViewState): void {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  const { filter, currentPage, pageSize, recallMode, viewMode } = view;
  if (filter.search) params.set("search", filter.search);
  if (filter.category !== "all") params.set("category", filter.category);
  if (filter.topic && filter.topic !== "all") params.set("topic", filter.topic);
  if (filter.difficulty !== "all") params.set("difficulty", filter.difficulty);
  if (filter.priority && filter.priority !== "all") params.set("priority", filter.priority);
  if (filter.status !== "all") params.set("status", filter.status);
  if (filter.company !== "all") params.set("company", filter.company);
  if (currentPage > 1) params.set("page", String(currentPage));
  if (pageSize !== 15) params.set("size", String(pageSize));
  if (recallMode !== "summaries") params.set("recall", recallMode);
  if (viewMode !== "list") params.set("view", viewMode);
  try {
    const value = params.toString();
    if (value) window.sessionStorage.setItem(INTERVIEW_VIEW_STORAGE_KEY, value);
    else window.sessionStorage.removeItem(INTERVIEW_VIEW_STORAGE_KEY);
  } catch {
    // Browsers with blocked storage should still allow normal navigation.
  }
}

export function clearInterviewViewState(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(INTERVIEW_VIEW_STORAGE_KEY);
  } catch {
    // Ignore optional storage errors.
  }
}
