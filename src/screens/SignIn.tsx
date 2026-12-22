import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { DEMO_ACCOUNTS, authMessage, logIn, signUpStudent } from "../data/auth";
import { ClassPicker, classComplete, type ClassChoice } from "../components/ClassPicker";
import { IS_LIVE, useStore } from "../data/store";
import { Ronin } from "../components/Ink";
import { Brand } from "../components/Brand";

// Two portals. Students (the main page) log in or make an account with email and
// password. Teachers (/teacher) only log in: their accounts are made by the owner,
// and this page turns away anyone else.
/** Who can join. Checked again by the database. */
const MIN_AGE = 17;
const THIS_YEAR = new Date().getFullYear();

export default function SignIn({ portal = "student" }: { portal?: "student" | "teacher" }) {
  const { t, lang, setLang, num } = useLang();
  const { signIn } = useStore();
  const bn = lang === "bn";
  const teacher = portal === "teacher";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [cls, setCls] = useState<ClassChoice>({ classLevel: "", group: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = !teacher && mode === "signup";

  function submit(e: FormEvent) {
    e.preventDefault();
    setNote(null);
    if (signup) {
      if (!name.trim()) return setError(t("errName"));
      if (!born) return setError(bn ? "জন্মের সাল বেছে নাও।" : "Choose the year you were born.");
      if (THIS_YEAR - Number(born) < MIN_AGE) return setError(bn ? `টং ${MIN_AGE} বছর বা তার বেশি বয়সীদের জন্য।` : `Tong is for people aged ${MIN_AGE} and over.`);
      if (!classComplete(cls)) return setError(bn ? "তোমার ক্লাস (আর নবম থেকে বিভাগ) বেছে নাও।" : "Choose your class (and your group, from Class 9).");
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(bn ? "সঠিক ইমেইল দাও।" : "Enter a valid email.");
    if (!password) return setError(bn ? "পাসওয়ার্ড দাও।" : "Enter your password.");
    setError(null);
    setBusy(true);
    const go = signup ? signUpStudent({ name: name.trim(), birthYear: Number(born), email, password, classLevel: cls.classLevel, group: cls.group || undefined }) : logIn(email, password, portal);
    go.then(signIn, (code) => {
      setBusy(false);
      if (code === "confirm-email") { setMode("login"); setNote(authMessage(code, bn)); return; }
      setError(authMessage(code, bn));
    });
  }

  const tab = (m: "login" | "signup", label: string) => (
    <button type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(null); setNote(null); }}>{label}</button>
  );

  return (
    <main className="app signin">
      <section className="signin-hero">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <Brand />
          <button className="lang-toggle" style={{ borderColor: "currentColor" }} onClick={() => setLang(lang === "bn" ? "en" : "bn")}>
            {lang === "bn" ? "EN" : "বাং"}
          </button>
        </div>
        <h1 className="display">{teacher ? (bn ? "শিক্ষকদের টং" : "Teachers' tong") : bn ? "চলো, টং-এ।" : "Meet at the tong."}</h1>
        <p>{t("tagline")}</p>
        <ul className="hero-features">
          <li>{t("welcome1Title")}</li>
          <li>{t("welcome2Title")}</li>
          <li>{t("welcome3Title")}</li>
        </ul>
        <Ronin />
      </section>

      <div className="signin-side">
      {teacher && <p className="portal-badge">{bn ? "শিক্ষক পোর্টাল" : "Teacher portal"}</p>}
      <h2 className="section-title">{teacher ? (bn ? "শিক্ষক লগইন" : "Teacher log in") : signup ? (bn ? "নতুন অ্যাকাউন্ট" : "Create your account") : bn ? "লগইন করো" : "Log in"}</h2>
      {!teacher && <div className="auth-tabs" role="tablist">{tab("login", bn ? "লগইন" : "Log in")}{tab("signup", bn ? "নতুন অ্যাকাউন্ট" : "Sign up")}</div>}

      <form className="form" onSubmit={submit} noValidate>
        {signup && (
          <>
            <label>{t("yourName")}<input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
            <label>
              {bn ? "জন্মের সাল" : "Year you were born"}
              <select className="field" value={born} onChange={(e) => setBorn(e.target.value)}>
                <option value="">{bn ? "বেছে নাও" : "Choose"}</option>
                {Array.from({ length: 70 }, (_, i) => THIS_YEAR - 10 - i).map((y) => <option key={y} value={y}>{num(y)}</option>)}
              </select>
            </label>
            <ClassPicker value={cls} onChange={setCls} />
          </>
        )}
        <label>{bn ? "ইমেইল" : "Email"}<input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="you@example.com" /></label>
        <label>{bn ? "পাসওয়ার্ড" : "Password"}<input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? (bn ? "কমপক্ষে ৮ অক্ষর" : "At least 8 characters") : ""} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        {note && <p className="note" role="status">{note}</p>}
        <button className="btn btn-block" type="submit" disabled={busy}>
          {busy ? (bn ? "একটু দাঁড়াও…" : "Just a moment…") : signup ? (bn ? "অ্যাকাউন্ট খোলো" : "Create account") : bn ? "লগইন" : "Log in"}
        </button>
        {!IS_LIVE && (
          <p className="hint demo-accounts">
            {bn ? "ডেমো অ্যাকাউন্ট" : "Demo account"}: <b>{(teacher ? DEMO_ACCOUNTS.teacher : DEMO_ACCOUNTS.student).email}</b> / <b>{(teacher ? DEMO_ACCOUNTS.teacher : DEMO_ACCOUNTS.student).password}</b>
          </p>
        )}
        {teacher && <p className="hint">{bn ? "শিক্ষকের অ্যাকাউন্ট টং-এর অ্যাডমিন বানিয়ে দেন। অ্যাকাউন্ট না থাকলে অ্যাডমিনকে জানাও।" : "Teacher accounts are made by Tong's admin. Ask them if you don't have one."}</p>}
        <Link className="linkish portal-switch" to={teacher ? "/" : "/teacher"} onClick={() => { setError(null); setNote(null); }}>
          {teacher ? (bn ? "← শিক্ষার্থী? এখানে লগইন করো" : "← Student? Log in here") : bn ? "শিক্ষক? শিক্ষক পোর্টালে যাও →" : "Teacher? Go to the teacher portal →"}
        </Link>
      </form>
      </div>
    </main>
  );
}
