import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { GAPS, dayKey, levelOf } from "../data/practice";
import type { SubjectId } from "../data/types";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { Sensei } from "../components/Ink";
import { SubjectPicker } from "../components/SubjectPicker";

export default function Cards() {
  const { t, lang, num } = useLang();
  const tx = useBi();
  const { cards, gradeCard, addCards, removeCard, me } = useStore();
  const [everyClass, setEveryClass] = useState(false);
  const mine = (c: { level?: string }) => everyClass || !me?.classLevel || levelOf(c) === me.classLevel;
  const [queue, setQueue] = useState<string[] | null>(null); // card ids left in this review
  const [flipped, setFlipped] = useState(false);
  const [subject, setSubject] = useState<SubjectId>("physics");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const bn = lang === "bn";
  const today = dayKey();
  const due = cards.filter((c) => c.due <= today && mine(c));
  const card = queue?.length ? cards.find((c) => c.id === queue[0]) : undefined;

  function grade(g: "again" | "good" | "easy") {
    if (!card || !queue) return;
    gradeCard(card.id, g);
    // a missed card comes round again before the review ends
    setQueue(g === "again" ? [...queue.slice(1), card.id] : queue.slice(1));
    setFlipped(false);
  }

  // Laptops: space turns the card, 1–3 grade it.
  useEffect(() => {
    if (!card) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, button, a")) return;
      if (e.key === " ") { e.preventDefault(); setFlipped((f) => !f); }
      const g = ({ 1: "again", 2: "good", 3: "easy" } as const)[e.key as "1" | "2" | "3"];
      if (flipped && g) grade(g);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  function add(e: FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    addCards([{ subject, front: front.trim(), back: back.trim() }]);
    setFront("");
    setBack("");
  }

  const gap = (box: number) => (GAPS[box] === 0 ? (bn ? "আবার এখনই" : "again now") : bn ? `${num(GAPS[box])} দিন পর` : `in ${GAPS[box]} ${GAPS[box] === 1 ? "day" : "days"}`);

  return (
    <main className="page-pad">
      <TopBar />
      <PageHead kanji="暗記" title={t("cardsTitle")}>
        <Link to="/practice" className="crumb">‹ {t("navPractice")}</Link>
      </PageHead>
      {me?.classLevel && !card && (
        <label className="every-class">
          <input type="checkbox" checked={everyClass} onChange={(e) => setEveryClass(e.target.checked)} />
          {bn ? "সব ক্লাসের কার্ড দেখাও" : "Show cards from every class"}
        </label>
      )}

      {card ? (
        <section className="review">
          <p className="byline">{bn ? `আর ${num(queue!.length)}টি বাকি` : `${queue!.length} left`}</p>
          <button key={card.id + queue!.length} className={`flash${flipped ? " flipped" : ""}`} onClick={() => setFlipped(!flipped)} aria-live="polite">
            <span className="flash-in">
              <span className="face" aria-hidden={flipped}><em>{sample.subjects[card.subject][lang]}</em><b>{tx(card.front)}</b><small>{bn ? "উত্তর দেখতে চাপো" : "Tap to see the answer"}</small></span>
              <span className="face back" aria-hidden={!flipped}><em>{bn ? "উত্তর" : "Answer"}</em><b>{tx(card.back)}</b></span>
            </span>
          </button>
          <div className="grades" aria-hidden={!flipped} style={{ visibility: flipped ? "visible" : "hidden" }}>
            <button onClick={() => grade("again")}><b>{bn ? "ভুলে গেছি" : "Forgot"}</b>{gap(0)}</button>
            <button onClick={() => grade("good")}><b>{bn ? "পেরেছি" : "Got it"}</b>{gap(Math.min(GAPS.length - 1, card.box + 1))}</button>
            <button onClick={() => grade("easy")}><b>{bn ? "একদম সহজ" : "Easy"}</b>{gap(Math.min(GAPS.length - 1, card.box + 2))}</button>
          </div>
        </section>
      ) : (
        <section className="tree-card solo">
          <Sensei size={130} mood={queue ? "win" : "still"} />
          <p>
            {due.length
              ? bn ? `আজ ${num(due.length)}টি কার্ড দেখার আছে। ভুলে যাওয়ার ঠিক আগে কার্ড ফিরে আসে।` : `${due.length} ${due.length === 1 ? "card" : "cards"} to review. Each card returns just before you'd forget it.`
              : bn ? "আজকের সব কার্ড শেষ। কাল আবার দেখা হবে!" : "All cards done for today. See you tomorrow!"}
          </p>
          {due.length > 0 && <button className="btn" onClick={() => { setQueue(due.map((c) => c.id)); setFlipped(false); }}>{bn ? "রিভিউ শুরু" : "Start review"}</button>}
        </section>
      )}

      {!card && (
        <>
          <h2 className="section-title">{bn ? "নিজের কার্ড বানাও" : "Make your own card"}</h2>
          <form className="form card-form" onSubmit={add}>
            <SubjectPicker value={subject} onChange={setSubject} />
            <label>{bn ? "প্রশ্ন" : "Question"}<input className="field" value={front} onChange={(e) => setFront(e.target.value)} /></label>
            <label>{bn ? "উত্তর" : "Answer"}<input className="field" value={back} onChange={(e) => setBack(e.target.value)} /></label>
            <button className="btn" disabled={!front.trim() || !back.trim()}>{bn ? "কার্ড যোগ করো" : "Add card"}</button>
          </form>

          <h2 className="section-title">{bn ? `সব কার্ড (${num(cards.length)})` : `All cards (${cards.length})`}</h2>
          <ul className="list">
            {[...cards].reverse().map((c) => (
              <li key={c.id} className="row">
                <span className="main">
                  <span className="kicker">{sample.subjects[c.subject][lang]}</span>
                  <span className="title">{tx(c.front)}</span>
                  <span className="byline">{tx(c.back)}</span>
                </span>
                <button className="del" onClick={() => removeCard(c.id)} aria-label={`${bn ? "মুছো" : "Delete"}: ${tx(c.front)}`}>×</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
