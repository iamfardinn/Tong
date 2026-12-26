import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { PayMethod, User } from "../data/types";
import { monthKey, monthName, rollOf, shiftMonth, studentsIn } from "../data/teacher";
import { ExportBar } from "../components/ExportBar";
import { BatchPicker, NoBatches, TeacherPage, taka, useBatches } from "../components/TeacherKit";
import { UserPic } from "../components/Avatar";

export const METHODS: { id: PayMethod; bn: string; en: string }[] = [
  { id: "cash", bn: "ক্যাশ", en: "Cash" },
  { id: "bkash", bn: "বিকাশ", en: "bKash" },
  { id: "nagad", bn: "নগদ", en: "Nagad" },
];

/** Fees: a record of who paid each month. No money moves through the app. */
export default function Fees() {
  const { lang, num } = useLang();
  const { feePlans, feePayments, myChats, userById, setFeePlan, setPaid, openDirect, send, rolls } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [month, setMonth] = useState(monthKey());
  const [editFee, setEditFee] = useState(false);
  const [reminded, setReminded] = useState<string[]>([]);
  const plan = feePlans.find((p) => p.chatId === batch);
  const [amount, setAmount] = useState(String(plan?.amount ?? ""));
  const chat = myChats.find((c) => c.id === batch);
  const students = studentsIn(chat, userById, rolls);
  const paidOf = (u: User) => feePayments.find((p) => p.chatId === batch && p.studentId === u.id && p.month === month);
  const paid = students.filter(paidOf);
  const collected = paid.reduce((a, u) => a + paidOf(u)!.amount, 0);
  const unpaid = students.filter((u) => !paidOf(u));

  const remind = async (u: User) => {
    const id = await openDirect(u.id);
    if (!id) return;
    const text = bn
      ? `প্রিয় ${u.name}, ${chat?.name ?? ""} ব্যাচের ${monthName(month, "bn", num)} মাসের বেতন ${taka(plan?.amount ?? 0, num)} এখনো বাকি আছে। সুবিধামতো দিয়ে দিও। ধন্যবাদ।`
      : `Dear ${u.name}, the ${chat?.name ?? ""} fee for ${monthName(month, "en", String)} (${taka(plan?.amount ?? 0, String)}) is still due. Please pay when you can. Thank you.`;
    send(id, text);
    setReminded((r) => [...r, `${month}:${u.id}`]);
  };

  return (
    <TeacherPage title={bn ? "বেতন" : "Fees"} sub={bn ? "কে বেতন দিল টিক দিন। টাকা অ্যাপের মাধ্যমে যায় না, এটা শুধু হিসাব।" : "Tick who has paid. No money goes through the app; this is just your record."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={(b) => { setBatch(b); setEditFee(false); setAmount(String(feePlans.find((p) => p.chatId === b)?.amount ?? "")); }} />
          {!plan || editFee ? (
            <form className="tk-card form" onSubmit={(e) => { e.preventDefault(); const n = Math.round(Number(amount)); if (n > 0) { setFeePlan(batch, n); setEditFee(false); } }}>
              <label className="tk-label">{bn ? "প্রতি মাসের বেতন (টাকা)" : "Monthly fee (taka)"}
                <input className="field tk-num tk-wide" type="number" inputMode="numeric" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="1500" autoFocus={!!plan} />
              </label>
              <button className="btn tk-big tk-primary" disabled={!(Number(amount) > 0)}>{bn ? "সেভ করুন" : "Save"}</button>
            </form>
          ) : (
            <div className="tk-card tk-fee">
              <span><small>{bn ? "মাসিক বেতন" : "Monthly fee"}</small><b>{taka(plan.amount, num)}</b></span>
              <button className="btn btn-ghost" onClick={() => { setAmount(String(plan.amount)); setEditFee(true); }}>{bn ? "বদলান" : "Change"}</button>
            </div>
          )}
          {plan && (
            <>
              <div className="tk-month">
                <button className="btn btn-ghost" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={bn ? "আগের মাস" : "Previous month"}>‹</button>
                <b>{monthName(month, lang, num)}</b>
                <button className="btn btn-ghost" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={bn ? "পরের মাস" : "Next month"} disabled={month >= monthKey()}>›</button>
              </div>
              <div className="tk-sum">
                <span><small>{bn ? "পাওয়া গেছে" : "Collected"}</small><b>{taka(collected, num)}</b></span>
                <span><small>{bn ? "দিয়েছে" : "Paid"}</small><b>{num(paid.length)}/{num(students.length)}</b></span>
                <span><small>{bn ? "বাকি" : "Due"}</small><b>{taka(unpaid.length * plan.amount, num)}</b></span>
              </div>
              <ul className="tk-list">
                {students.map((u) => {
                  const p = paidOf(u);
                  const done = reminded.includes(`${month}:${u.id}`);
                  return (
                    <li key={u.id} className={p ? "tk-frow paid" : "tk-frow"}>
                      <span className="tk-who"><UserPic user={u} /><b>{rollOf(rolls, batch, u.id) ? `${num(rollOf(rolls, batch, u.id)!)}. ` : ""}{u.name}</b>
                        <small>{p ? `✓ ${bn ? "দিয়েছে" : "Paid"} · ${METHODS.find((m) => m.id === p.method)?.[lang] ?? ""} · ${num(new Date(p.at).getDate())}/${num(new Date(p.at).getMonth() + 1)}` : bn ? "বাকি" : "Not paid"}</small>
                      </span>
                      {p ? (
                        <button className="btn btn-ghost" onClick={() => setPaid(batch, u.id, month, null, 0)}>{bn ? "বাতিল" : "Undo"}</button>
                      ) : (
                        <span className="tk-pay">
                          <span className="tk-label">{bn ? "কীভাবে দিল?" : "Paid by:"}</span>
                          {METHODS.map((m) => <button key={m.id} className="btn" onClick={() => setPaid(batch, u.id, month, m.id, plan.amount)}>{m[lang]}</button>)}
                          <button className="btn btn-ghost" disabled={done} onClick={() => void remind(u)}>{done ? (bn ? "✓ মনে করানো হয়েছে" : "✓ Reminded") : bn ? "মনে করিয়ে দিন" : "Remind"}</button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {unpaid.length > 1 && (
                <button className="btn btn-ghost tk-big" onClick={() => unpaid.filter((u) => !reminded.includes(`${month}:${u.id}`)).forEach((u) => void remind(u))}>
                  {bn ? `বাকি ${num(unpaid.length)} জনকেই মনে করিয়ে দিন` : `Remind all ${unpaid.length} who haven't paid`}
                </button>
              )}
              <p className="tk-hint">{bn ? "মনে করালে শিক্ষার্থী আপনার কাছ থেকে একটা ভদ্র ব্যক্তিগত মেসেজ পায়।" : "A reminder sends the student a polite private message from you."}</p>
              <ExportBar
                title={`${chat?.name ?? ""} — ${bn ? "বেতন" : "Fees"}`} subtitle={`${monthName(month, lang, num)} · ${bn ? "মাসিক" : "Monthly"} ${taka(plan.amount, String)}`} file={`fees-${chat?.name ?? ""}-${month}`}
                header={[bn ? "রোল" : "Roll", bn ? "নাম" : "Name", bn ? "অবস্থা" : "Status", bn ? "কীভাবে" : "Paid by", bn ? "টাকা" : "Amount", bn ? "তারিখ" : "Date"]}
                rows={students.map((u) => { const p = paidOf(u); return [rollOf(rolls, batch, u.id) ?? "", u.name, p ? (bn ? "দিয়েছে" : "Paid") : bn ? "বাকি" : "Not paid", p ? (METHODS.find((m) => m.id === p.method)?.[lang] ?? "") : "", p ? p.amount : "", p ? new Date(p.at).toLocaleDateString("en-GB") : ""]; })}
              />
            </>
          )}
        </>
      )}
    </TeacherPage>
  );
}
