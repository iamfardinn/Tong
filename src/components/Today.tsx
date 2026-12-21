import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { streakOf, useStore } from "../data/store";
import { dayKey, daysUntil } from "../data/practice";

/** Today at a glance: focus minutes, streak, cards due and the next exam. */
export function TodayStrip() {
  const { lang, num } = useLang();
  const { days, goalMin, cards, exams, tasks } = useStore();
  const bn = lang === "bn";
  const today = dayKey();
  const min = days[today]?.min ?? 0;
  const due = cards.filter((c) => c.due <= today).length;
  const next = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  const left = tasks.filter((t) => !t.done).length;
  const d = next ? daysUntil(next.date) : 0;
  const s = streakOf(days);

  return (
    <div className="today">
      <Link to="/practice/focus"><strong>{num(min)}/{num(goalMin)}</strong><span>{bn ? "মিনিট আজ" : "minutes today"}</span></Link>
      <Link to="/practice"><strong>{num(s)}</strong><span>{bn ? "দিন টানা" : s === 1 ? "day streak" : "days in a row"}</span></Link>
      <Link to="/practice/cards"><strong>{num(due)}</strong><span>{bn ? "কার্ড বাকি" : due === 1 ? "card due" : "cards due"}</span></Link>
      <Link to="/practice/plan">
        {next ? (
          <><strong>{d === 0 ? (bn ? "আজ" : "Today") : num(d)}</strong><span>{d === 0 ? next.name : bn ? `দিন পরে ${next.name}` : `${d === 1 ? "day" : "days"} to ${next.name}`}</span></>
        ) : (
          <><strong>{num(left)}</strong><span>{bn ? "কাজ বাকি" : left === 1 ? "task to do" : "tasks to do"}</span></>
        )}
      </Link>
    </div>
  );
}
