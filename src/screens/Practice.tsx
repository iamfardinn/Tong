import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { dayKey, questions } from "../data/practice";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { Kanji, PageHead } from "../components/PageHead";
import { BloomTree } from "../components/BloomTree";
import { TodayStrip } from "../components/Today";
import fuji from "../assets/fuji.webp";
import night from "../assets/night.webp";
import room from "../assets/room.webp";
import torii from "../assets/torii.webp";
import garden from "../assets/garden.webp";

export default function Practice() {
  const { t, lang, num } = useLang();
  const { cards, days, goalMin, tasks, exams, focus, help } = useStore();
  const bn = lang === "bn";
  const today = dayKey();
  const due = cards.filter((c) => c.due <= today).length;
  const left = tasks.filter((x) => !x.done).length;
  const upcoming = exams.filter((e) => e.date >= today).length;

  const stuck = help.filter((h) => h.status === "open").length;

  const doors = [
    { to: "focus", img: night, kanji: "集中", title: t("focusTitle"), sub: focus ? (bn ? "এখন চলছে" : "Running now") : bn ? "টাইমার দিয়ে মন দিয়ে পড়ো" : "Study with a timer, one block at a time" },
    { to: "cards", img: room, kanji: "暗記", title: t("cardsTitle"), sub: due ? (bn ? `আজ ${num(due)}টি কার্ড দেখার আছে` : `${due} to review today`) : bn ? "আজকের সব কার্ড শেষ" : "All done for today" },
    { to: "quiz", img: torii, kanji: "試験", title: t("quizTitle"), sub: bn ? `ব্যাখ্যাসহ ${num(questions.length)}টি প্রশ্ন` : `${questions.length} questions, each explained` },
    { to: "plan", img: garden, kanji: "計画", title: t("planTitle"), sub: bn ? `${num(left)}টি কাজ, ${num(upcoming)}টি পরীক্ষা` : `${left} to do, ${upcoming} ${upcoming === 1 ? "exam" : "exams"}` },
    { to: "/help", img: fuji, kanji: "質問", title: t("helpTitle"), sub: bn ? `${num(stuck)}টি প্রশ্নের উত্তর দরকার` : `${stuck} ${stuck === 1 ? "question needs" : "questions need"} an answer` },
  ];

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <PageHead no="06" kanji="練習" title={t("navPractice")} scene={fuji}><p>{t("practiceSub")}</p></PageHead>
      <TodayStrip />
      <div className="practice">
        <section className="tree-card">
          <BloomTree progress={(days[today]?.min ?? 0) / goalMin} />
          <p>{bn ? `আজ ${num(days[today]?.min ?? 0)} মিনিট পড়েছ। ${num(goalMin)} মিনিটে গাছ ফুলে ভরে যাবে।` : `${days[today]?.min ?? 0} min of focus today. The tree is in full bloom at ${goalMin}.`}</p>
        </section>
        <div className="doors">
          {doors.map((d) => (
            <Link key={d.to} to={d.to.startsWith("/") ? d.to : `/practice/${d.to}`} className="door">
              <img src={d.img} alt="" loading="lazy" width="1200" height="750" />
              <Kanji>{d.kanji}</Kanji>
              <span><strong>{d.title}</strong>{d.sub}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
