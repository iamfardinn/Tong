import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { dayLabel } from "../components/ChatRows";

/** Notices: pinned at the top of the batch chat, so they don't get lost. */
export default function Notices() {
  const { lang } = useLang();
  const { notices, me, postNotice, deleteNotice, send } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const list = notices.filter((n) => n.chatId === batch).sort((a, b) => b.at - a.at);
  const ideas = bn
    ? ["আগামীকাল ক্লাস হবে না।", "শনিবার পরীক্ষা, সকাল ১০টা।", "এই সপ্তাহের বেতন জমা দেওয়ার শেষ দিন বৃহস্পতিবার।"]
    : ["No class tomorrow.", "Exam on Saturday at 10 am.", "Last day to pay this month's fee is Thursday."];
  return (
    <TeacherPage title={bn ? "নোটিশ" : "Notices"} sub={bn ? "নোটিশ ব্যাচের চ্যাটের উপরে আটকে থাকে, তাই হারায় না।" : "A notice stays pinned at the top of the batch chat, so nobody misses it."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <form className="tk-card form" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (!t) return; postNotice(batch, t); send(batch, `📢 ${t}`); setText(""); setDone(true); setTimeout(() => setDone(false), 3000); }}>
            <label className="tk-label">{bn ? "নোটিশ লিখুন" : "Write a notice"}
              <textarea className="field tk-text" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={ideas[0]} />
            </label>
            <div className="tk-chips">{ideas.map((x) => <button type="button" key={x} onClick={() => setText(x)}>{x}</button>)}</div>
            <button className="btn tk-big tk-primary" disabled={!text.trim()}>{bn ? "📢 পুরো ব্যাচকে পাঠান" : "📢 Send to the whole batch"}</button>
            {done && <p className="tk-ok" role="status">✓ {bn ? "পাঠানো হয়েছে। চ্যাটের উপরে আটকে আছে।" : "Sent. It is pinned at the top of the chat."}</p>}
          </form>
          <h2 className="tk-h2">{bn ? "আগের নোটিশ" : "Earlier notices"}</h2>
          {list.length ? (
            <ul className="tk-list">
              {list.map((n, i) => (
                <li key={n.id} className="tk-notice">
                  <p>{i === 0 && <span className="tk-pill done">{bn ? "📌 এখন আটকানো" : "📌 Pinned now"}</span>} {n.text}</p>
                  <small>{dayLabel(n.at, lang)}</small>
                  {n.teacherId === me?.id && <button className="linkish" onClick={() => deleteNotice(n.id)}>{bn ? "সরিয়ে দিন" : "Remove"}</button>}
                </li>
              ))}
            </ul>
          ) : <p className="tk-none">{bn ? "এখনো কোনো নোটিশ নেই।" : "No notices yet."}</p>}
        </>
      )}
    </TeacherPage>
  );
}
