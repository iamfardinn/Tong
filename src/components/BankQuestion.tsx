import { useMemo, useState } from "react";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { FORMATS, MULTI_OPTIONS, PART_KIND, fillMatches, type BankQuestion } from "../data/bank";
import { subjectOf } from "../data/syllabus";

const ROMAN = ["i", "ii", "iii", "iv"];
/** The same order every time for one question, so options don't jump around on re-render. */
function stableShuffle<T>(list: T[], seed: string): { item: T; i: number }[] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list.map((item, i) => ({ item, i, k: ((h ^ (i * 2654435761)) >>> 0) % 997 })).sort((a, b) => a.k - b.k).map(({ item, i }) => ({ item, i }));
}

/** One question from the bank, answerable in place, whatever its format. */
export function BankQuestionCard({ q, n }: { q: BankQuestion; n: number }) {
  const { lang, num } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const { logQuiz, addCards } = useStore();
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const [carded, setCarded] = useState(false);
  const fmt = FORMATS.find((f) => f.id === q.format)!;
  const answer = (i: number) => { if (picked !== null) return; setPicked(i); logQuiz(1); };

  const mcqOrder = useMemo(() => (q.format === "mcq" ? stableShuffle(q.options, q.id) : []), [q]);
  const good = <p className="bq-result good" role="status">{bn ? "✓ ঠিক!" : "✓ Right!"}</p>;
  const bad = (right: string) => <p className="bq-result bad" role="status">{bn ? `✗ হয়নি। সঠিক উত্তর: ${right}` : `✗ Not quite. The answer is: ${right}`}</p>;
  const why = "why" in q && q.why ? <p className="bq-why">{tx(q.why)}</p> : null;

  return (
    <article className={`bq bq-${q.format}`}>
      <header className="bq-head">
        <span className="bq-n">{num(n)}</span>
        <span className="bq-fmt">{tx(fmt.label)}</span>
        {q.board && <span className="bq-board">{q.board.board} {num(q.board.year)}</span>}
      </header>

      {q.format === "mcq" && (
        <>
          <p className="bq-q">{tx(q.q)}</p>
          <div className="bq-options">
            {mcqOrder.map(({ item, i }) => (
              <button key={i} disabled={picked !== null} className={picked === null ? "" : i === 0 ? "right" : picked === i ? "wrong" : ""} onClick={() => answer(i)}>{tx(item)}</button>
            ))}
          </div>
          {picked !== null && (picked === 0 ? good : bad(tx(q.options[0])))}
          {picked !== null && why}
        </>
      )}

      {q.format === "multi" && (
        <>
          <p className="bq-q">{tx(q.q)}</p>
          <ol className="bq-statements">{q.statements.map((st, i) => <li key={i}><b>{ROMAN[i]}.</b> {tx(st)}</li>)}</ol>
          <p className="bq-ask">{bn ? "নিচের কোনটি সঠিক?" : "Which is correct?"}</p>
          <div className="bq-options">
            {MULTI_OPTIONS.map((o, i) => (
              <button key={i} disabled={picked !== null} className={picked === null ? "" : i === q.answer ? "right" : picked === i ? "wrong" : ""} onClick={() => answer(i)}>{tx(o)}</button>
            ))}
          </div>
          {picked !== null && (picked === q.answer ? good : bad(tx(MULTI_OPTIONS[q.answer])))}
          {picked !== null && why}
        </>
      )}

      {q.format === "tf" && (
        <>
          <p className="bq-q">{tx(q.q)}</p>
          <div className="bq-options two">
            {[true, false].map((v, i) => (
              <button key={i} disabled={picked !== null} className={picked === null ? "" : v === q.answer ? "right" : picked === i ? "wrong" : ""} onClick={() => answer(i)}>{v ? (bn ? "সত্য" : "True") : bn ? "মিথ্যা" : "False"}</button>
            ))}
          </div>
          {picked !== null && ((picked === 0) === q.answer ? good : bad(q.answer ? (bn ? "সত্য" : "True") : bn ? "মিথ্যা" : "False"))}
          {picked !== null && why}
        </>
      )}

      {q.format === "fill" && (
        <>
          <p className="bq-q">{tx(q.q)}</p>
          <form className="bq-fill-form" onSubmit={(e) => { e.preventDefault(); if (!typed.trim() || checked) return; setChecked(true); logQuiz(1); }}>
            <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={checked} aria-label={bn ? "তোমার উত্তর" : "Your answer"} placeholder={bn ? "উত্তর লেখো" : "Type your answer"} />
            <button className="btn" disabled={!typed.trim() || checked}>{bn ? "মিলিয়ে দেখো" : "Check"}</button>
          </form>
          {checked && (fillMatches(q, typed) ? good : bad(tx(q.answer)))}
        </>
      )}

      {q.format === "short" && (
        <>
          <p className="bq-q">{tx(q.q)}</p>
          {shown[0] ? <p className="bq-answer">{tx(q.answer)}</p> : <button className="btn btn-ghost" onClick={() => setShown({ 0: true })}>{bn ? "উত্তর দেখো" : "Show answer"}</button>}
          {shown[0] && (
            <button className="linkish" disabled={carded} onClick={() => { addCards([{ subject: subjectOf(q.subject)?.topic ?? "physics", front: q.q, back: q.answer, level: q.classLevel }]); setCarded(true); }}>
              {carded ? (bn ? "✓ ফ্ল্যাশকার্ডে যোগ হয়েছে" : "✓ Added to flashcards") : bn ? "+ ফ্ল্যাশকার্ডে রাখো" : "+ Save as a flashcard"}
            </button>
          )}
        </>
      )}

      {q.format === "creative" && (
        <>
          <div className="bq-stem"><small>{bn ? "উদ্দীপক" : "Stimulus"}</small><p>{tx(q.stem)}</p></div>
          <ol className="bq-parts">
            {q.parts.map((p, i) => (
              <li key={p.label}>
                <div className="bq-part-q"><b>{p.label}.</b> <span>{tx(p.q)}</span> <small>{tx(PART_KIND[p.kind])} · {num(p.marks)}</small></div>
                {shown[i] ? <p className="bq-answer">{tx(p.answer)}</p> : <button className="linkish" onClick={() => setShown({ ...shown, [i]: true })}>{bn ? "উত্তর দেখো" : "Show answer"}</button>}
              </li>
            ))}
          </ol>
        </>
      )}
    </article>
  );
}
