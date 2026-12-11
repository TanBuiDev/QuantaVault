"use client";

import { useSearchParams } from "next/navigation";
import { Bookmark, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { useAccount } from "@/lib/auth/AccountProvider";
import { useInterviewProgress } from "@/lib/interview/progress";
import { useScrollRestoration } from "@/hooks/useScrollRestoration";
import { getUrlParams } from "@/lib/utils/urlParams";
import { MarkdownContent } from "@/features/practice/MarkdownContent";

type Lesson = {
  label: string;
  questions: { id: string; title: string; drill: string; extra?: string }[];
};

const levels = [
  { label: "P0 · Nền tảng", start: 0, end: 8 },
  { label: "P1 · Đào sâu", start: 8, end: 16 },
  { label: "P2 · Điểm cộng", start: 16, end: 22 },
];
const action = "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted-strong)] hover:bg-[var(--surface-hover)] aria-pressed:bg-[var(--primary-soft)] aria-pressed:text-[var(--primary-strong)] disabled:opacity-40";

export function InterviewStudyPlan({ lessons }: { lessons: Lesson[] }) {
  const params = useSearchParams();
  const index = Number(params.get("lesson")) - 1;
  const current = Number.isInteger(index) && lessons[index] ? index : 0;
  const lesson = lessons[current];
  const openId = params.get("question");
  const { user, loading, requestLogin } = useAccount();
  const progress = useInterviewProgress();
  const canSave = progress.hydrated && !loading && !!user && progress.canTrackProgress;
  useScrollRestoration("interview_practice_scroll", progress.hydrated);

  function navigate(next: number, question?: string) {
    if (!lessons[next]) return;
    const search = getUrlParams();
    if (question) search.set("question", question);
    else search.delete("question");
    if (next === 0) search.delete("lesson");
    else search.set("lesson", String(next + 1));
    const url = window.location.pathname + (search.size ? "?" + search : "");
    if (next === current) {
      window.history.replaceState(null, "", url);
      return;
    }
    window.history.pushState(null, "", url);
    window.scrollTo(0, 0);
  }

  return (
    <div data-interview-practice className="@container w-full min-w-0 space-y-4 overflow-x-clip sm:space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--primary-strong)]">Java Backend · Fresher / Junior</p>
        <h1 className="text-[clamp(1.75rem,2.5cqi,2.75rem)] font-bold leading-tight tracking-tight">110 câu, 22 buổi</h1>
        <p className="text-sm text-[var(--muted-strong)]">Mỗi buổi 5 câu. Thử trả lời trong 60 giây rồi mở từng câu để đối chiếu.</p>
      </header>
      <nav aria-label="Mức độ ôn tập" className="grid min-w-0 w-full grid-cols-3 gap-1.5 @2xl:gap-3">
        {levels.map(({ label, start, end }) => {
          const group = lessons.slice(start, end);
          const ids = group.flatMap(item => item.questions.map(q => q.id));
          const next = canSave ? group.findIndex(item => item.questions.some(q => !progress.isLearned(q.id))) : 0;
          const active = current >= start && current < end;
          return (
            <button key={label} type="button" aria-pressed={active} onClick={() => navigate(start + Math.max(next, 0))}
              className="flex w-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-1 py-3 text-xs font-semibold text-[var(--muted-strong)] hover:bg-[var(--surface-hover)] aria-pressed:border-[var(--primary)] aria-pressed:bg-[var(--primary-soft)] aria-pressed:text-[var(--primary-strong)] @2xl:flex-row @2xl:justify-between @2xl:px-4 @2xl:text-sm @5xl:px-6 @5xl:py-4 @5xl:text-base">
              <span>{label}</span>
              <span className="text-xs font-normal tabular-nums @5xl:text-sm">{canSave ? ids.filter(progress.isLearned).length + "/" : ""}{ids.length} câu</span>
            </button>
          );
        })}
      </nav>
      <section aria-label="Buổi học" className="w-full min-w-0 space-y-3 @5xl:space-y-4">
        <div className="flex min-w-0 items-center gap-1 @2xl:gap-3">
          <button type="button" className={action} aria-label="Buổi trước" disabled={current === 0} onClick={() => navigate(current - 1)}>
            <ChevronLeft size={18} />
          </button>
          <select aria-label="Chọn buổi học" className="min-w-0 w-full flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-3 font-semibold text-[var(--foreground)]"
            value={current} onChange={event => navigate(Number(event.target.value))}>
            {lessons.map((item, i) => <option key={item.label} value={i}>Buổi {i + 1} · {item.label}</option>)}
          </select>
          <button type="button" className={action} aria-label="Buổi tiếp theo" disabled={current === lessons.length - 1} onClick={() => navigate(current + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
        {progress.storageError && <p role="alert">Không thể lưu tiến độ. Hãy kiểm tra dung lượng và quyền lưu trữ.</p>}
        {lesson.questions.map(({ id, title, drill, extra }, i) => {
          const open = id === openId;
          const followUp = drill.indexOf("### Hỏi sâu thêm");
          const learned = canSave && progress.isLearned(id);
          const review = canSave && progress.isReview(id);
          const bookmarked = canSave && progress.isBookmarked(id);
          return (
            <article key={id} id={"question-" + id} className="min-w-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <h2>
                <button type="button" aria-expanded={open} aria-controls={"answer-" + id}
                  onClick={() => navigate(current, open ? undefined : id)}
                  className="flex w-full min-w-0 items-center gap-3 px-4 py-4 text-left hover:bg-[var(--surface-hover)] @2xl:px-6 @2xl:py-5 @5xl:gap-5 @5xl:py-6">
                  <span className="font-mono text-sm text-[var(--muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 text-[clamp(1rem,1.3cqi,1.375rem)] font-semibold leading-relaxed [overflow-wrap:anywhere]">{title}</span>
                  {learned && <CheckCircle2 aria-label="Đã hiểu" size={16} className="text-emerald-500" />}
                  {review && <RotateCcw aria-label="Cần ôn lại" size={16} className="text-amber-500" />}
                  {bookmarked && <Bookmark aria-label="Đã đánh dấu" size={16} />}
                  <ChevronDown size={18} className={open ? "rotate-180" : ""} />
                </button>
              </h2>
              <div hidden={!open} id={"answer-" + id} className="min-w-0 space-y-4 border-t border-[var(--border)] p-4 sm:p-6">
                {open && <>
                  {followUp > 0 ? (
                    <div className="grid min-w-0 gap-5 @5xl:grid-cols-2 @5xl:gap-8">
                      <div className="w-full min-w-0"><MarkdownContent markdown={drill.slice(0, followUp)} fullWidth /></div>
                      <div className="w-full min-w-0 border-[var(--border)] @5xl:border-l @5xl:pl-8">
                        <MarkdownContent markdown={drill.slice(followUp)} fullWidth />
                      </div>
                    </div>
                  ) : <MarkdownContent markdown={drill} fullWidth />}
                  {extra && <MarkdownContent markdown={extra} fullWidth />}
                  {/* The bank reads questionId from window.location on mount. */}
                  <a href={"/interview/?questionId=" + id} className="inline-block text-sm font-semibold text-[var(--primary-strong)] hover:underline">
                    Xem giải thích trong kho câu hỏi
                  </a>
                  <div className="flex flex-wrap gap-1 border-t border-[var(--border)] pt-3">
                    <button type="button" className={action} aria-pressed={learned} onClick={() => canSave ? progress.toggleLearned(id) : requestLogin()}>
                      <CheckCircle2 size={16} /> Đã hiểu
                    </button>
                    <button type="button" className={action} aria-pressed={review} onClick={() => canSave ? progress.toggleReview(id) : requestLogin()}>
                      <RotateCcw size={16} /> Cần ôn lại
                    </button>
                    <button type="button" className={action} aria-pressed={bookmarked} onClick={() => canSave ? progress.toggleBookmark(id) : requestLogin()}>
                      <Bookmark size={16} /> Đánh dấu
                    </button>
                  </div>
                </>}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
