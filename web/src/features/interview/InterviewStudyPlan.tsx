import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { INTERVIEW_LESSONS, STARTER_SESSIONS, type InterviewViewState } from "@/lib/interview/viewState";

type View = InterviewViewState["viewMode"];
const levels = [
  { title: "P0 · Nền tảng", lessons: INTERVIEW_LESSONS.slice(0, 8) },
  { title: "P1 · Đào sâu", lessons: INTERVIEW_LESSONS.slice(8, 16) },
  { title: "P2 · Điểm cộng", lessons: INTERVIEW_LESSONS.slice(16) },
];

export function InterviewStudyPlan({ view, onSelect, learned }: {
  view: View;
  onSelect: (view: View) => void;
  learned?: (id: string) => boolean;
}) {
  const index = INTERVIEW_LESSONS.findIndex(item => item.view === view);
  const current = INTERVIEW_LESSONS[index];
  const quick = STARTER_SESSIONS.find(item => item.view === view);
  const progress = (ids: readonly string[]) => learned
    ? ids.filter(learned).length + "/" + ids.length
    : ids.length + " câu";
  return (
    <section aria-label="Ôn phỏng vấn Java Backend" className="min-w-0 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-[var(--foreground)]">Java Backend Fresher / Junior · 22 buổi</h2>
        {(current || quick) && (
          <button type="button" className="text-sm font-semibold text-[var(--primary)] hover:underline" onClick={() => onSelect("list")}>
            Trở về kho câu hỏi
          </button>
        )}
      </div>
      <p className="text-sm text-[var(--muted-strong)]">
        {current || quick ? "Thử trả lời mỗi câu trong 60 giây, nêu ví dụ rồi mở đáp án để luyện hai câu hỏi sâu."
          : "Chọn P0 để bắt đầu với 5 câu. Lộ trình gồm 110 câu, chia mức riêng cho Fresher / Junior. Các bộ lọc bên dưới áp dụng cho toàn bộ kho."}
      </p>
      <div className="grid gap-2 md:grid-cols-3">
        {levels.map(({ title, lessons }) => {
          const selected = lessons.find(item => item.view === view);
          const next = selected ?? lessons.find(item => !learned || item.ids.some(id => !learned(id))) ?? lessons[0];
          return (
            <button key={title} type="button" aria-pressed={!!selected} onClick={() => onSelect(next.view)}
              className="flex min-w-0 w-full flex-wrap items-center justify-between gap-1 rounded-xl border border-[var(--border)] p-3 text-left text-sm font-bold text-[var(--foreground)] hover:border-[var(--primary)] aria-pressed:border-[var(--primary)] aria-pressed:bg-[var(--primary)]/10">
              {title}
              <span className="text-xs font-medium text-[var(--muted-strong)]">{progress(lessons.flatMap(item => [...item.ids]))}</span>
            </button>
          );
        })}
      </div>
      {current ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label="Buổi trước" disabled={index === 0} onClick={() => onSelect(INTERVIEW_LESSONS[index - 1].view)}
            className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-30"><ChevronLeft size={18} /></button>
          <select aria-label="Chọn buổi học" value={current.view} onChange={event => onSelect(INTERVIEW_LESSONS[event.target.selectedIndex].view)}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-sm font-semibold text-[var(--foreground)]">
            {INTERVIEW_LESSONS.map((item, i) => (
              <option key={item.view} value={item.view}>Buổi {i + 1} · {item.label}</option>
            ))}
          </select>
          <button type="button" aria-label="Buổi tiếp theo" disabled={index === INTERVIEW_LESSONS.length - 1} onClick={() => onSelect(INTERVIEW_LESSONS[index + 1].view)}
            className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-30"><ChevronRight size={18} /></button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-[var(--muted-strong)]">Ôn nhanh · 4 câu mỗi chủ đề</span>
          {STARTER_SESSIONS.map(item => (
            <button key={item.view} type="button" aria-pressed={quick === item} onClick={() => onSelect(item.view)}
              className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline aria-pressed:underline">
              {item.label} <ArrowRight size={14} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
