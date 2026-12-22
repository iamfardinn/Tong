import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { questions, type Question } from "../data/practice";
import type { SubjectId } from "../data/types";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { Mascot } from "../components/Mascot";
import { subjectIds } from "../components/SubjectPicker";
import torii from "../assets/torii.webp";

const LENGTH = 8;
function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
interface Item { q: Question; order: number[]; picked?: number } // order: option indexes as shown; 0 is the right one

export default function Quiz() {
  const { t, lang, num } = useLang();
  const tx = useBi();
  const navigate = useNavigate();
  const { logQuiz, addCards, cards } = useStore();
  const [run, setRun] = useState<Item[] | null>(null);
  const [at, setAt] = useState(0);
  const bn = lang === "bn";

  function start(subject: SubjectId | "all") {
    setRun(shuffle(questions.filter((q) => subject === "all" || q.subject === subject)).slice(0, LENGTH).map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) })));
    setAt(0);
  }
  function pick(i: number) {
    if (!run || run[at].picked !== undefined) return;
    setRun(run.map((x, k) => (k === at ? { ...x, picked: i } : x)));
    logQuiz(1);
  }

  const item = run?.[at];
  const score = run?.filter((x) => x.picked === 0).length ?? 0;
  const wrong = run?.filter((x) => x.picked !== undefined && x.picked !== 0) ?? [];
  const toAdd = wrong.filter((x) => !cards.some((c) => tx(c.front) === tx(x.q.q)));

  return (
    <main className="page-pad">
      <TopBar />
      <PageHead no="06" kanji="試験" title={t("quizTitle")} scene={torii}>
        <Link to="/practice" className="crumb">‹ {t("navPractice")}</Link>
      </PageHead>

      {!run && (
        <>
          <h2 className="section-title">{bn ? "কোন বিষয়?" : "Which subject?"}</h2>
          <div className="picks">
            <button onClick={() => start("all")}><b>{bn ? "সব মিলিয়ে" : "Mixed"}</b>{bn ? `${num(LENGTH)}টি প্রশ্ন` : `${LENGTH} questions`}</button>
            {subjectIds.map((s) => {
              const n = Math.min(LENGTH, questions.filter((q) => q.subject === s).length);
              return <button key={s} onClick={() => start(s)}><b>{sample.subjects[s][lang]}</b>{bn ? `${num(n)}টি প্রশ্ন` : `${n} questions`}</button>;
            })}
          </div>
          <p className="demo-note">{bn ? "নমুনা প্রশ্ন। আসল ব্যবহারের আগে শিক্ষক যাচাই করবেন।" : "Sample questions. A teacher should check them before real use."}</p>
        </>
      )}

      {item && (
        <section className="quiz" key={item.q.id}>
          <div className="quiz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={run!.length} aria-valuenow={at + 1}><i style={{ width: `${((at + 1) / run!.length) * 100}%` }} /></div>
          <p className="kicker">{num(at + 1)}/{num(run!.length)} · {sample.subjects[item.q.subject][lang]}</p>
          <h2>{tx(item.q.q)}</h2>
          <div className="options">
            {item.order.map((i) => {
              const done = item.picked !== undefined;
              const state = !done ? "" : i === 0 ? " right" : i === item.picked ? " wrong" : " rest";
              return (
                <button key={i} className={`option${state}`} aria-disabled={done} onClick={() => pick(i)}>
                  {tx(item.q.options[i])}
                  {state === " right" && <span>✓</span>}
                  {state === " wrong" && <span>×</span>}
                </button>
              );
            })}
          </div>
          {item.picked !== undefined && (
            <div className="why" role="status">
              <Mascot face mood={item.picked === 0 ? "cheer" : "oops"} size={64} className="hop" />
              <p><b>{item.picked === 0 ? (bn ? "ঠিক!" : "Correct!") : bn ? "এবার হয়নি।" : "Not this time."}</b> {tx(item.q.why)}</p>
              <button className="btn" autoFocus onClick={() => setAt(at + 1)}>{at + 1 === run!.length ? (bn ? "ফল দেখো" : "See result") : t("next")}</button>
            </div>
          )}
        </section>
      )}

      {run && !item && (
        <section className="tree-card solo" role="status">
          <Mascot mood={score / run.length >= 0.5 ? "cheer" : "think"} size={150} className="hop" />
          <p className="score">{num(score)}/{num(run.length)}</p>
          <p>{score === run.length ? (bn ? "সব ঠিক! দারুণ।" : "All correct. Brilliant!") : bn ? "ভুলগুলো কার্ড বানিয়ে রাখো, কাল আবার দেখবে।" : "Turn the ones you missed into flashcards and see them again."}</p>
          {wrong.length > 0 && (
            <ul className="missed">
              {wrong.map((x) => (
                <li key={x.q.id}><b>{tx(x.q.q)}</b> {tx(x.q.options[0])}
                  <button className="linkish" onClick={() => navigate("/chats/ai", { state: { question: tx(x.q.q) } })}>{bn ? "টিউটরকে জিজ্ঞেস করো" : "Ask the tutor"}</button>
                </li>
              ))}
            </ul>
          )}
          <div className="tags">
            {wrong.length > 0 && (
              <button className="btn" disabled={!toAdd.length} onClick={() => addCards(toAdd.map(({ q }) => ({ subject: q.subject, front: q.q, back: { bn: `${pickLang(q.options[0], "bn")}. ${pickLang(q.why, "bn")}`, en: `${pickLang(q.options[0], "en")}. ${pickLang(q.why, "en")}` } })))}>
                {toAdd.length ? (bn ? `${num(toAdd.length)}টি কার্ড বানাও` : `Make ${toAdd.length} ${toAdd.length === 1 ? "card" : "cards"}`) : bn ? "কার্ডে আছে" : "In your cards"}
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => setRun(null)}>{bn ? "আবার খেলি" : "Try another"}</button>
          </div>
        </section>
      )}
    </main>
  );
}

const pickLang = (x: string | { bn: string; en: string }, l: "bn" | "en") => (typeof x === "string" ? x : x[l]);
