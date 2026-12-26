import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { dayLabel } from "../components/ChatRows";
import { VoiceButton } from "../components/VoiceButton";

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
  // ready-made notices: tap one, change a word or two, send. [ ] marks the part to fill in.
  const ideas = bn
    ? [
        { icon: "🚫", label: "ক্লাস বন্ধ", text: "আগামীকাল ক্লাস হবে না। পরের ক্লাস [দিন], [সময়]।" },
        { icon: "📝", label: "পরীক্ষা", text: "[দিন] [বিষয়] পরীক্ষা, [সময়]। [অধ্যায়] পর্যন্ত পড়ে আসবে।" },
        { icon: "💰", label: "বেতন", text: "এই মাসের বেতন জমা দেওয়ার শেষ দিন [তারিখ]।" },
        { icon: "🌙", label: "ঈদের ছুটি", text: "ঈদ উপলক্ষে [তারিখ] থেকে [তারিখ] পর্যন্ত ক্লাস বন্ধ। সবাইকে ঈদ মোবারক!" },
        { icon: "🪔", label: "পূজার ছুটি", text: "পূজা উপলক্ষে [তারিখ] থেকে [তারিখ] পর্যন্ত ক্লাস বন্ধ। সবাইকে শুভেচ্ছা!" },
        { icon: "🇧🇩", label: "বিজয় দিবস", text: "১৬ ডিসেম্বর বিজয় দিবসে ক্লাস বন্ধ। সবাইকে বিজয় দিবসের শুভেচ্ছা!" },
        { icon: "🌺", label: "পহেলা বৈশাখ", text: "পহেলা বৈশাখে ক্লাস বন্ধ। শুভ নববর্ষ!" },
        { icon: "🕓", label: "সময় বদল", text: "[দিন] থেকে ক্লাস [নতুন সময়]-এ হবে।" },
        { icon: "📒", label: "বাড়ির কাজ", text: "সবাই [তারিখ]-এর মধ্যে বাড়ির কাজ জমা দেবে।" },
      ]
    : [
        { icon: "🚫", label: "Class off", text: "No class tomorrow. Next class [day], [time]." },
        { icon: "📝", label: "Exam", text: "[Subject] exam on [day] at [time]. Revise up to [chapter]." },
        { icon: "💰", label: "Fees", text: "Last day to pay this month's fee is [date]." },
        { icon: "🌙", label: "Eid holiday", text: "Classes are off from [date] to [date] for Eid. Eid Mubarak!" },
        { icon: "🪔", label: "Puja holiday", text: "Classes are off from [date] to [date] for Puja. Best wishes!" },
        { icon: "🇧🇩", label: "Victory Day", text: "No class on 16 December, Victory Day. Best wishes!" },
        { icon: "🌺", label: "Pohela Boishakh", text: "No class on Pohela Boishakh. Shubho Noboborsho!" },
        { icon: "🕓", label: "New time", text: "From [day], class will be at [new time]." },
        { icon: "📒", label: "Homework", text: "Everyone hand in your homework by [date]." },
      ];
  const blanks = /\[[^\]]+\]/.test(text);
  return (
    <TeacherPage title={bn ? "নোটিশ" : "Notices"} sub={bn ? "নোটিশ ব্যাচের চ্যাটের উপরে আটকে থাকে, তাই হারায় না।" : "A notice stays pinned at the top of the batch chat, so nobody misses it."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <form className="tk-card form" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (!t) return; postNotice(batch, t); send(batch, `📢 ${t}`); setText(""); setDone(true); setTimeout(() => setDone(false), 3000); }}>
            <label className="tk-label">{bn ? "নোটিশ লিখুন" : "Write a notice"}
              <textarea className="field tk-text" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder={ideas[0].text} />
            </label>
            <VoiceButton onText={(t) => setText((x) => (x ? `${x} ${t}` : t))} />
            <span className="tk-label">{bn ? "তৈরি নোটিশ (চাপলে লেখা বসে যাবে)" : "Ready-made notices (tap to use)"}</span>
            <div className="tk-chips tk-templates">{ideas.map((x) => <button type="button" key={x.label} onClick={() => setText(x.text)}><span aria-hidden="true">{x.icon}</span> {x.label}</button>)}</div>
            {blanks && <p className="tk-due" style={{ margin: 0 }}>✏️ {bn ? "[ ] চিহ্নের জায়গাগুলো বদলে দিন।" : "Replace the parts in [ ] before sending."}</p>}
            <button className="btn tk-big tk-primary" disabled={!text.trim() || blanks}>{bn ? "📢 পুরো ব্যাচকে পাঠান" : "📢 Send to the whole batch"}</button>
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
