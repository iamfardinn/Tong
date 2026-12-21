import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { addDays, dayKey, pad } from "../data/practice";
import type { SubjectId } from "../data/types";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { BloomTree } from "../components/BloomTree";
import { Mascot } from "../components/Mascot";
import { SubjectPicker } from "../components/SubjectPicker";
import { useNow } from "../components/useNow";
import night from "../assets/night.webp";

export default function Focus() {
  const { t, lang, num } = useLang();
  const { focus, focusDone, startFocus, stopFocus, clearFocusDone, days, goalMin, setGoal } = useStore();
  const [mins, setMins] = useState(25);
  const [subject, setSubject] = useState<SubjectId>("physics");
  const now = useNow();
  const bn = lang === "bn";
  const today = dayKey();
  const min = days[today]?.min ?? 0;
  const left = focus ? Math.max(0, focus.endsAt - now) : 0;
  const total = focus ? focus.endsAt - focus.startedAt : 1;
  const sec = Math.ceil(left / 1000);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const top = Math.max(goalMin, ...week.map((k) => days[k]?.min ?? 0));
  const day = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(bn ? "bn-BD" : "en-GB", { weekday: "short" }); };

  return (
    <main className="page-pad">
      <TopBar />
      <PageHead no="06" kanji="集中" title={t("focusTitle")} scene={night}>
        <Link to="/practice" className="crumb">‹ {t("navPractice")}</Link>
      </PageHead>

      <div className="practice">
        <section className="tree-card">
          {focus ? (
            <>
              <div className="ring" style={{ "--p": 1 - left / total } as CSSProperties} role="timer" aria-label={bn ? "বাকি সময়" : "Time left"}>
                <span>{num(pad(Math.floor(sec / 60)))}:{num(pad(sec % 60))}</span>
                <small>{sample.subjects[focus.subject][lang]}</small>
              </div>
              <p>{bn ? "ফোন উল্টে রেখে পড়ো। অ্যাপ বন্ধ করলেও সময় চলবে।" : "Put the phone face down. The timer keeps going even if you close the app."}</p>
              <button className="btn btn-ghost" onClick={stopFocus}>{bn ? "এখানেই থামো" : "Stop here"}</button>
            </>
          ) : focusDone > 0 ? (
            <div role="status" className="done">
              <Mascot mood="cheer" size={150} className="hop" />
              <h2>{bn ? `${num(focusDone)} মিনিট শেষ!` : `${focusDone} minutes done!`}</h2>
              <p>{bn ? "৫ মিনিট উঠে হাঁটো, পানি খাও। তারপর আবার।" : "Walk around for 5 minutes and drink some water. Then go again."}</p>
              <button className="btn" onClick={clearFocusDone}>{bn ? "আরেকটা শুরু করি" : "Plan another block"}</button>
            </div>
          ) : (
            <form className="form focus-form" onSubmit={(e) => { e.preventDefault(); startFocus(mins, subject); }}>
              <SubjectPicker value={subject} onChange={setSubject} />
              <div className="seg" role="group" aria-label={t("minutes")}>
                {[15, 25, 45, 60].map((m) => <button type="button" key={m} aria-pressed={mins === m} onClick={() => setMins(m)}>{num(m)} {t("minutes")}</button>)}
              </div>
              <button className="btn btn-block">{t("start")}</button>
            </form>
          )}
        </section>

        <section className="tree-card">
          <BloomTree progress={min / goalMin} />
          <p>{bn ? `আজ ${num(min)}/${num(goalMin)} মিনিট` : `${min} of ${goalMin} minutes today`}</p>
          <div className="seg" role="group" aria-label={bn ? "দিনের লক্ষ্য" : "Daily goal"}>
            {[30, 60, 120, 180].map((g) => <button key={g} aria-pressed={goalMin === g} onClick={() => setGoal(g)}>{num(g)}</button>)}
          </div>
          <small>{bn ? "দিনের লক্ষ্য, মিনিটে" : "Daily goal, in minutes"}</small>
        </section>
      </div>

      <h2 className="section-title">{bn ? "এই সপ্তাহ" : "This week"}</h2>
      <ol className="week">
        {week.map((k) => (
          <li key={k}>
            <span className="week-num">{num(days[k]?.min ?? 0)}</span>
            <span className="week-bar"><i style={{ height: `${((days[k]?.min ?? 0) / top) * 100}%` }} /></span>
            <span>{day(k)}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
