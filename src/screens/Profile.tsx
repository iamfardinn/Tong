import { useState, type FormEvent } from "react";
import { authMessage, changePassword } from "../data/auth";
import { MamaFace, useMamaOn } from "../components/Mama";
import { SkyWindow } from "../components/SkyWindow";
import { Link } from "react-router-dom";
import { AVATARS, BATCHES, CITIES, INTERESTS, MAX_INTERESTS, MONTHS, STATUSES, daysIn } from "../data/profile";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { THEMES, loadTheme, themeOf } from "../themes";
import { ProfileCard } from "../components/ProfileCard";
import { levelOf } from "../data/karma";
import { DEFAULT_SOUND, TONES, play } from "../sound";
import { ClassPicker, classComplete, type ClassChoice } from "../components/ClassPicker";

// My profile: the card others see, and the theme picker. A theme re-skins the
// whole app for me straight away; classmates see it on my card.
export default function Profile() {
  const { lang } = useLang();
  const tx = useBi();
  const { me, setTheme } = useStore();
  const bn = lang === "bn";
  if (!me) return null;
  const current = themeOf(me.theme).id;
  const school = sample.schools.find((s) => s.id === me.schoolId)?.name[lang];

  return (
    <main className="profile">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={bn ? "ফিরে যাও" : "Back"}>‹</Link>
        <h1 className="profile-title">{bn ? "আমার প্রোফাইল" : "My profile"}</h1>
      </header>
      <ProfileCard user={me} school={school} />
      <p className="hint profile-hint">{bn ? "যে থিম বাছবে, পুরো অ্যাপ সেই রূপে সাজবে। তোমার প্রোফাইল খুললে বন্ধুরাও এটা দেখবে।" : "Your theme dresses the whole app for you. Friends see it when they open your profile."}</p>
      {(
        <div className="fun-links">
          {me.role !== "teacher" && <Link to="/khata" className="cha-link"><span aria-hidden="true">📒</span><span><b>{bn ? "ধার-বাকি খাতা" : "The udhar book"}</b><small>{bn ? "বন্ধুদের সাথে চা-সিঙ্গারার হিসাব" : "Who owes whom a tea or a singara"}</small></span><span aria-hidden="true">›</span></Link>}
          <Link to="/sky" className="cha-link"><SkyWindow size={30} /><span><b>{bn ? "আকাশ দেখো" : "Same Sky"}</b><small>{bn ? "সারা দেশের আকাশের ছবি, যেকোনো সময়" : "Sky photos from all over the country, any time"}</small></span><span aria-hidden="true">›</span></Link>
        </div>
      )}
      {me.role !== "teacher" && (() => { const l = levelOf(me.chaPoints); return (
        <Link to="/levels" className="cha-link"><span aria-hidden="true">{l.icon}</span><span><b>{bn ? "চা-পয়েন্ট ও লেভেল" : "Cha points & levels"}</b><small>{bn ? `${tx(l.name)} · ফ্রেম আর নামের রং` : `${tx(l.name)} · frames and name colours`}</small></span><span aria-hidden="true">›</span></Link>
      ); })()}
      <SoundSettings />
      {me.role === "student" && <MamaSetting />}
      {me.role === "teacher" && <OfficeHours />}
      <MyClass />
      <Personalise />
      {me.role === "student" && <Birthday />}
      <ChangePassword />
      <h2 className="section-title">{bn ? "থিম বাছো" : "Pick a theme"}</h2>
      <ul className="theme-grid">
        {THEMES.map((t) => (
          <li key={t.id}>
            <button className="theme-pick" data-id={t.id} aria-pressed={current === t.id} onPointerEnter={() => loadTheme(t.id)} onClick={() => setTheme(t.id)}>
              <span className="tp-art" style={t.thumb ? { backgroundImage: `url(${t.thumb})` } : undefined} aria-hidden="true" />
              <b>{tx(t.name)}</b>
              <small>{tx(t.vibe)}</small>
              {current === t.id && <i className="tp-on">{bn ? "চালু" : "On"}</i>}
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}

/** Name, picture, status, bio, interests, city and batch. Saved together. */
function Personalise() {
  const { lang } = useLang();
  const tx = useBi();
  const { me, updateProfile } = useStore();
  const bn = lang === "bn";
  const [d, setD] = useState({ name: me?.name ?? "", avatar: me?.avatar ?? "", status: me?.status ?? "", bio: me?.bio ?? "", interests: me?.interests ?? [], city: me?.city ?? "", batch: me?.batch ?? "" });
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<typeof d>) => { setD({ ...d, ...patch }); setSaved(false); };
  const toggle = (id: string) => set({ interests: d.interests.includes(id) ? d.interests.filter((x) => x !== id) : d.interests.length < MAX_INTERESTS ? [...d.interests, id] : d.interests });
  const save = () => { if (!d.name.trim()) return; updateProfile({ ...d, name: d.name.trim(), bio: d.bio.trim(), status: d.status.trim() }); setSaved(true); };

  return (
    <section className="personal">
      <h2 className="section-title">{bn ? "নিজের মতো করে সাজাও" : "Make it yours"}</h2>
      <div className="form">
        <label>{bn ? "নাম" : "Name"}<input className="field" maxLength={40} value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>

        <fieldset className="pick-row">
          <legend>{bn ? "প্রোফাইল ছবি" : "Profile picture"}</legend>
          <div className="emoji-grid" role="group">
            <button type="button" aria-pressed={!d.avatar} onClick={() => set({ avatar: "" })} aria-label={bn ? "নামের প্রথম অক্ষর" : "First letter"}>{d.name.trim().slice(0, 1) || "?"}</button>
            {AVATARS.map((a) => <button type="button" key={a} aria-pressed={d.avatar === a} onClick={() => set({ avatar: a })}>{a}</button>)}
          </div>
        </fieldset>

        <fieldset className="pick-row">
          <legend>{bn ? "এখন কী করছ?" : "What are you up to?"}</legend>
          <div className="chips-row">
            {STATUSES.map((st) => { const v = tx(st); return <button type="button" key={st.en} aria-pressed={d.status === v} onClick={() => set({ status: d.status === v ? "" : v })}>{v}</button>; })}
          </div>
          <input className="field" maxLength={40} value={d.status} onChange={(e) => set({ status: e.target.value })} placeholder={bn ? "নিজে লেখো, যেমন: ফুচকা খাচ্ছি 😋" : "Or write your own, e.g. eating fuchka 😋"} aria-label={bn ? "স্ট্যাটাস" : "Status"} />
        </fieldset>

        <label>{bn ? "নিজের সম্পর্কে" : "About you"}
          <textarea className="field" rows={2} maxLength={120} value={d.bio} onChange={(e) => set({ bio: e.target.value })} placeholder={bn ? "দুই লাইনে নিজের কথা" : "A line or two about you"} />
          <small className="hint">{d.bio.length}/120</small>
        </label>

        <fieldset className="pick-row">
          <legend>{bn ? `যা ভালো লাগে (${MAX_INTERESTS}টা পর্যন্ত)` : `Things you love (up to ${MAX_INTERESTS})`}</legend>
          <div className="chips-row">
            {INTERESTS.map((i) => <button type="button" key={i.id} aria-pressed={d.interests.includes(i.id)} onClick={() => toggle(i.id)}>{tx(i.label)}</button>)}
          </div>
        </fieldset>

        <div className="two-up">
          <label>{bn ? "বিভাগ" : "Division"}
            <select className="field" value={d.city} onChange={(e) => set({ city: e.target.value })}>
              <option value="">{bn ? "বলব না" : "Rather not say"}</option>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{tx(c.label)}</option>)}
            </select>
          </label>
          <label>{bn ? "ব্যাচ" : "Batch"}
            <select className="field" value={d.batch} onChange={(e) => set({ batch: e.target.value })}>
              <option value="">{bn ? "বলব না" : "Rather not say"}</option>
              {BATCHES.map((b) => <option key={b.en} value={tx(b)}>{tx(b)}</option>)}
            </select>
          </label>
        </div>

        <button className="btn btn-block" type="button" disabled={!d.name.trim()} onClick={save}>{saved ? (bn ? "✓ সেভ হয়েছে" : "✓ Saved") : bn ? "সেভ করো" : "Save"}</button>
      </div>
    </section>
  );
}

/** Class and group: the syllabus, tests, flashcards and help board follow it. */
function MyClass() {
  const { lang } = useLang();
  const { me, updateProfile } = useStore();
  const bn = lang === "bn";
  const [v, setV] = useState<ClassChoice>({ classLevel: me?.classLevel ?? "", group: me?.group ?? "" });
  const [saved, setSaved] = useState(false);
  const changed = v.classLevel !== (me?.classLevel ?? "") || v.group !== (me?.group ?? "");
  return (
    <section className="personal my-class">
      <h2 className="section-title">{bn ? "আমার ক্লাস" : "My class"}</h2>
      <div className="form">
        <p className="hint" style={{ margin: 0 }}>{bn ? "সিলেবাস, পরীক্ষা, ফ্ল্যাশকার্ড আর সাহায্যের প্রশ্ন তোমার ক্লাস অনুযায়ী দেখাবে।" : "Your syllabus, tests, flashcards and help questions follow your class."}</p>
        <ClassPicker value={v} onChange={(x) => { setV(x); setSaved(false); }} />
        <button className="btn btn-block" type="button" disabled={!classComplete(v) || (!changed && !saved)} onClick={() => { updateProfile({ classLevel: v.classLevel, group: v.group }); setSaved(true); }}>
          {saved && !changed ? (bn ? "✓ সেভ হয়েছে" : "✓ Saved") : bn ? "ক্লাস সেভ করো" : "Save class"}
        </button>
      </div>
    </section>
  );
}


/** Notification sound: on/off, which soft sound, how loud, and quiet hours. */
function SoundSettings() {
  const { lang } = useLang();
  const { sound, setSound } = useStore();
  const bn = lang === "bn";
  const p = sound ?? DEFAULT_SOUND;
  return (
    <section className="personal sound-set">
      <h2 className="section-title">🔔 {bn ? "মেসেজের শব্দ" : "Message sound"}</h2>
      <div className="form">
        <label className="cha-toggle"><input type="checkbox" checked={p.on} onChange={(e) => setSound({ on: e.target.checked })} /> {bn ? "নতুন মেসেজ এলে হালকা শব্দ" : "A soft sound for new messages"}</label>
        {p.on && (
          <>
            <div className="tone-pick" role="group" aria-label={bn ? "কোন শব্দ" : "Which sound"}>
              {TONES.map((t) => (
                <button key={t.id} aria-pressed={p.tone === t.id} onClick={() => { setSound({ tone: t.id }); play(t.id, p.volume); }}>
                  <span aria-hidden="true">{t.icon}</span>{t[lang]}<small>{bn ? "▶ শুনে দেখো" : "▶ tap to hear"}</small>
                </button>
              ))}
            </div>
            <label className="vol">{bn ? "আওয়াজ" : "Volume"}
              <input type="range" min={0.15} max={1} step={0.05} value={p.volume} onChange={(e) => setSound({ volume: Number(e.target.value) })} onPointerUp={() => play(p.tone, p.volume)} onKeyUp={() => play(p.tone, p.volume)} />
            </label>
            <label className="cha-toggle"><input type="checkbox" checked={p.quiet} onChange={(e) => setSound({ quiet: e.target.checked })} /> {bn ? "রাত ১২টা থেকে সকাল ৭টা চুপ" : "Silent from 12 am to 7 am"}</label>
            <p className="hint" style={{ margin: 0 }}>{bn ? "যে চ্যাট মিউট করেছ, সেখানে শব্দ হবে না। খোলা চ্যাটে শব্দ আরও আস্তে।" : "Muted chats stay silent. In the chat you have open, the sound is softer."}</p>
          </>
        )}
      </div>
    </section>
  );
}

/** Teachers: messages after 10 pm wait until 7 am (no sound; students are told you'll reply in the morning). */
function OfficeHours() {
  const { lang } = useLang();
  const { me, updateProfile } = useStore();
  const bn = lang === "bn";
  return (
    <section className="personal">
      <h2 className="section-title">🌙 {bn ? "অফিস সময়" : "Office hours"}</h2>
      <div className="form">
        <label className="cha-toggle"><input type="checkbox" checked={!!me?.quietHours} onChange={(e) => updateProfile({ quietHours: e.target.checked })} /> {bn ? "রাত ১০টা থেকে সকাল ৭টা মেসেজ দেখব না" : "I don't read messages from 10 pm to 7 am"}</label>
        <p className="hint" style={{ margin: 0 }}>{bn ? "এই সময়ে মেসেজের শব্দ হবে না। শিক্ষার্থীরা আপনার সাথে চ্যাটে দেখবে যে সকালে উত্তর পাবে। আপনার ফোন নম্বর কাউকে দেখানো হয় না।" : "No message sounds in those hours. Students see in your chat that you'll reply in the morning. Your phone number is never shown to anyone."}</p>
      </div>
    </section>
  );
}

/** Change password: the current one, then the new one twice. */
function ChangePassword() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [open, setOpen] = useState(false);
  const [d, setD] = useState({ now: "", next: "", again: "" });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof d>) => { setD({ ...d, ...patch }); setError(null); setDone(false); };

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!d.now) return setError(bn ? "এখনকার পাসওয়ার্ড দাও।" : "Enter your current password.");
    if (d.next.length < 8) return setError(authMessage("weak-password", bn));
    if (d.next !== d.again) return setError(bn ? "নতুন পাসওয়ার্ড দুইবার একই লেখো।" : "Type the new password the same way twice.");
    setBusy(true);
    changePassword(d.now, d.next).then(
      () => { setBusy(false); setDone(true); setOpen(false); setD({ now: "", next: "", again: "" }); },
      (code) => { setBusy(false); setError(authMessage(code, bn)); },
    );
  }

  return (
    <section className="personal">
      <h2 className="section-title">🔑 {bn ? "পাসওয়ার্ড" : "Password"}</h2>
      {!open ? (
        <div className="form">
          {done && <p className="note" role="status">{bn ? "✓ নতুন পাসওয়ার্ড সেভ হয়েছে। এরপর থেকে এটা দিয়ে লগইন করবে।" : "✓ Your new password is saved. Use it next time you log in."}</p>}
          <button className="btn btn-block btn-ghost" type="button" onClick={() => { setOpen(true); setDone(false); }}>{bn ? "পাসওয়ার্ড বদলাও" : "Change password"}</button>
        </div>
      ) : (
        <form className="form" onSubmit={(e) => { submit(e); }} noValidate>
          <label>{bn ? "এখনকার পাসওয়ার্ড" : "Current password"}<input className="field" type="password" value={d.now} onChange={(e) => set({ now: e.target.value })} autoComplete="current-password" /></label>
          <label>{bn ? "নতুন পাসওয়ার্ড" : "New password"}<input className="field" type="password" value={d.next} onChange={(e) => set({ next: e.target.value })} autoComplete="new-password" placeholder={bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters"} /></label>
          <label>{bn ? "নতুনটা আরেকবার" : "New password again"}<input className="field" type="password" value={d.again} onChange={(e) => set({ again: e.target.value })} autoComplete="new-password" /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-block" type="submit" disabled={busy}>{busy ? (bn ? "একটু দাঁড়াও…" : "Just a moment…") : bn ? "নতুন পাসওয়ার্ড সেভ করো" : "Save new password"}</button>
          <button className="linkish" type="button" onClick={() => { setOpen(false); setD({ now: "", next: "", again: "" }); setError(null); }}>{bn ? "বাদ দাও" : "Cancel"}</button>
          <p className="hint" style={{ margin: 0 }}>{bn ? "এখনকার পাসওয়ার্ড মনে নেই? লগআউট করে লগইন পেজে \"পাসওয়ার্ড ভুলে গেছ?\" চাপো।" : "Don't remember your current one? Log out and tap \"Forgot password?\" on the log-in page."}</p>
        </form>
      )}
    </section>
  );
}

/** টং-এর মামা: on or off. */
function MamaSetting() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [on, setOn] = useMamaOn();
  return (
    <section className="personal">
      <h2 className="section-title mama-title"><MamaFace size={36} /> {bn ? "টং-এর মামা" : "Mama at the stall"}</h2>
      <div className="form">
        <label className="cha-toggle"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /> {bn ? "চ্যাটের উপরে মামার কথা দেখাও" : "Show Mama's little notes above my chats"}</label>
        <p className="hint" style={{ margin: 0 }}>{bn ? "মামা দিনে বড়জোর ৩টা কথা বলে: দিনে একটা প্রশ্ন (বাসা, ঘোরাঘুরি, বন্ধু, পড়া, মন), পুরনো বন্ধুর খোঁজ, পরীক্ষার আগে শুভকামনা, জন্মদিন। একই প্রশ্ন আবার আসে না। তোমার উত্তর শুধু তোমার কাছে থাকে; সে কাউকে কিছু বলে না, নিজে থেকে কিছু পাঠায় না।" : "Mama says at most 3 things a day: one question (home, trips, friends, study, how you are), an old friend to check on, good wishes before an exam, birthdays. He never asks the same question twice. Your answers stay with you; he tells nobody anything and never sends anything by himself."}</p>
      </div>
    </section>
  );
}

/** Birthday: day and month only, off unless the student switches sharing on. */
function Birthday() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me, setBirthday } = useStore();
  const bn = lang === "bn";
  const [day, setDay] = useState(me?.birthday?.day ?? 0);
  const [month, setMonth] = useState(me?.birthday?.month ?? 0);
  const [share, setShare] = useState(!!me?.birthdayShared);
  const [saved, setSaved] = useState(false);
  const ready = day > 0 && month > 0 && day <= daysIn(month);
  const changed = day !== (me?.birthday?.day ?? 0) || month !== (me?.birthday?.month ?? 0) || share !== !!me?.birthdayShared;
  const touch = () => setSaved(false);
  return (
    <section className="personal">
      <h2 className="section-title">🎂 {bn ? "জন্মদিন" : "Birthday"}</h2>
      <div className="form">
        <p className="hint" style={{ margin: 0 }}>{bn ? "শুধু দিন আর মাস, বছর না। চাইলে বন্ধুরা জানবে, আর মামা তাদের মনে করিয়ে দেবে।" : "Day and month only, never the year. If you like, friends get to know, and Mama reminds them."}</p>
        <div className="two-up">
          <label>{bn ? "দিন" : "Day"}
            <select className="field" value={day} onChange={(e) => { setDay(Number(e.target.value)); touch(); }}>
              <option value={0}>{bn ? "বেছে নাও" : "Choose"}</option>
              {Array.from({ length: month ? daysIn(month) : 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{num(d)}</option>)}
            </select>
          </label>
          <label>{bn ? "মাস" : "Month"}
            <select className="field" value={month} onChange={(e) => { const m = Number(e.target.value); setMonth(m); if (m && day > daysIn(m)) setDay(0); touch(); }}>
              <option value={0}>{bn ? "বেছে নাও" : "Choose"}</option>
              {MONTHS.map((m, i) => <option key={m.en} value={i + 1}>{tx(m)}</option>)}
            </select>
          </label>
        </div>
        <label className="cha-toggle"><input type="checkbox" checked={share} onChange={(e) => { setShare(e.target.checked); touch(); }} /> {bn ? "বন্ধুরা আমার জন্মদিন জানুক" : "Let my friends know my birthday"}</label>
        <p className="hint" style={{ margin: 0 }}>{bn ? "বন্ধু মানে যাদের সাথে তোমার আলাদা চ্যাট বা বন্ধু/পড়ার গ্রুপ আছে। আড্ডাখানা, বেনামি রুম বা কোচিং গ্রুপের কেউ দেখবে না।" : "Friends means people you have a one-to-one chat or a friends/study group with. Nobody from the open room, anonymous rooms or coaching groups sees it."}</p>
        <button className="btn btn-block" type="button" disabled={!ready || (!changed && !saved)} onClick={() => { setBirthday({ day, month }, share); setSaved(true); }}>
          {saved && !changed ? (bn ? "✓ সেভ হয়েছে" : "✓ Saved") : bn ? "জন্মদিন সেভ করো" : "Save birthday"}
        </button>
        {me?.birthday && <button className="linkish" type="button" onClick={() => { setBirthday(null, false); setDay(0); setMonth(0); setShare(false); setSaved(false); }}>{bn ? "জন্মদিন মুছে দাও" : "Remove my birthday"}</button>}
      </div>
    </section>
  );
}
