import { useState } from "react";
import { Link } from "react-router-dom";
import { AVATARS, BATCHES, CITIES, INTERESTS, MAX_INTERESTS, STATUSES } from "../data/profile";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { THEMES, loadTheme, themeOf } from "../themes";
import { ProfileCard } from "../components/ProfileCard";
import { EARN, FRAMES, LEVELS, NAME_COLORS, levelOf, nextLevel } from "../data/karma";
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
      {me.role !== "teacher" && <ChaPoints />}
      <MyClass />
      <Personalise />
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

/** Cha points: my level, how far to the next, how to earn, and what I've unlocked. */
function ChaPoints() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me, updateProfile } = useStore();
  const bn = lang === "bn";
  if (!me) return null;
  const pts = me.chaPoints ?? 0;
  const lvl = levelOf(pts);
  const next = nextLevel(pts);
  const pct = next ? Math.round(((pts - lvl.min) / (next.min - lvl.min)) * 100) : 100;
  const lock = (need: number) => (lvl.n < need ? (bn ? ` · লেভেল ${num(need)}` : ` · level ${need}`) : "");
  return (
    <section className="personal cha">
      <h2 className="section-title">☕ {bn ? "চা-পয়েন্ট" : "Cha points"}</h2>
      <div className="form">
      <div className="cha-head">
        <span className="cha-icon" aria-hidden="true">{lvl.icon}</span>
        <span>
          <b>{tx(lvl.name)}</b>
          <small>{bn ? `লেভেল ${num(lvl.n)} · ${num(pts)} পয়েন্ট` : `Level ${lvl.n} · ${pts} points`}</small>
        </span>
      </div>
      <div className="cha-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={bn ? "পরের লেভেল পর্যন্ত" : "Progress to the next level"}><i style={{ width: `${pct}%` }} /></div>
      <p className="hint" style={{ margin: 0 }}>{next ? (bn ? `${tx(next.name)} ${next.icon} হতে আর ${num(next.min - pts)} পয়েন্ট` : `${next.min - pts} more points to ${tx(next.name)} ${next.icon}`) : bn ? "সর্বোচ্চ লেভেল! 👑" : "Top level! 👑"}</p>

      <details className="cha-how">
        <summary>{bn ? "কীভাবে পয়েন্ট পাবে" : "How to earn points"}</summary>
        <ul>{EARN.map((e) => <li key={e.what.en}><b>{num(e.pts)}</b> {tx(e.what)}</li>)}</ul>
        <p className="hint">{bn ? "বেনামে পাঠানো মেসেজে পয়েন্ট নেই, যাতে পয়েন্ট দেখে কেউ বুঝতে না পারে কে লিখেছে।" : "Anonymous messages earn nothing, so nobody can work out who wrote them from your points."}</p>
        <ol className="cha-levels">{LEVELS.map((l) => <li key={l.n} className={l.n === lvl.n ? "now" : undefined}>{l.icon} {tx(l.name)} <small>{num(l.min)}+</small></li>)}</ol>
      </details>

      <span className="pi-label">{bn ? "ছবির ফ্রেম" : "Picture frame"}</span>
      <div className="chips-row cha-pick" role="group" aria-label={bn ? "ছবির ফ্রেম" : "Picture frame"}>
        {FRAMES.map((f) => <button key={f.id} aria-pressed={(me.frame ?? "none") === f.id} disabled={lvl.n < f.level} onClick={() => updateProfile({ frame: f.id })}>{lvl.n < f.level ? "🔒 " : ""}{tx(f.name)}{lock(f.level)}</button>)}
      </div>
      <span className="pi-label">{bn ? "গ্রুপে নামের রং" : "Name colour in groups"}</span>
      <div className="chips-row cha-pick" role="group" aria-label={bn ? "নামের রং" : "Name colour"}>
        {NAME_COLORS.map((c) => <button key={c.id} className={`nc-chip nc-${c.id}`} aria-pressed={(me.nameColor ?? "auto") === c.id} disabled={lvl.n < c.level} onClick={() => updateProfile({ nameColor: c.id })}>{lvl.n < c.level ? "🔒 " : ""}{tx(c.name)}{lock(c.level)}</button>)}
      </div>
      <label className="cha-toggle"><input type="checkbox" checked={me.showLevel !== false} onChange={(e) => updateProfile({ showLevel: e.target.checked })} /> {bn ? "নামের পাশে আমার লেভেল দেখাও" : "Show my level badge next to my name"}</label>
      <p className="hint" style={{ margin: 0 }}>{bn ? "অন্যরা শুধু তোমার লেভেল দেখে, পয়েন্টের সংখ্যা না।" : "Others see your level, not your points."}</p>
      </div>
    </section>
  );
}
