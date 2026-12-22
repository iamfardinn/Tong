import { useState, type FormEvent } from "react";
import { useLang, toAsciiDigits } from "../i18n";
import { IS_LIVE, useStore } from "../data/store";
import { Ronin } from "../components/Ink";
import { Brand } from "../components/Brand";

// Demo sign-in: a name and any 11-digit 01… number, then any 6-digit code.
// For now everyone joins the demo Class 9 at Shapla High School; class codes
// come back later. The real version sends the SMS code through Supabase.
/** Who can join. Checked again on the server once accounts are real. */
const MIN_AGE = 17;
const THIS_YEAR = new Date().getFullYear();

export default function SignIn() {
  const { t, lang, setLang, num } = useLang();
  const { signIn } = useStore();
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [born, setBorn] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);


  function next(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError(t("errName"));
    // live sign-up has no SMS step yet, so it doesn't ask for a number
    if (!IS_LIVE && !/^01\d{9}$/.test(toAsciiDigits(phone).replace(/\D/g, ""))) return setError(t("errPhone"));
    if (!born) return setError(lang === "bn" ? "জন্মের সাল বেছে নাও।" : "Choose the year you were born.");
    if (THIS_YEAR - Number(born) < MIN_AGE) return setError(lang === "bn" ? `ঠেক ${MIN_AGE} বছর বা তার বেশি বয়সীদের জন্য।` : `Thek is for people aged ${MIN_AGE} and over.`);
    setError(null);
    if (!IS_LIVE) return setStep("otp");
    setBusy(true);
    void import("../data/live")
      .then((L) => L.signUp(name.trim(), Number(born), role))
      .then(signIn, () => {
        setBusy(false);
        setError(lang === "bn" ? "অ্যাকাউন্ট খোলা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করো।" : "Couldn't create your account. Check your internet and try again.");
      });
  }

  function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) return setError(t("errOtp"));
    const teacher = role === "teacher";
    signIn({ id: teacher ? "rahman" : "me", name: name.trim(), role, schoolId: "shapla", className: "Class 9", birthYear: Number(born) });
  }

  return (
    <main className="app signin">
      <section className="signin-hero">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <Brand />
          <button className="lang-toggle" style={{ borderColor: "currentColor" }} onClick={() => setLang(lang === "bn" ? "en" : "bn")}>
            {lang === "bn" ? "EN" : "বাং"}
          </button>
        </div>
        <h1 className="display">{lang === "bn" ? "সবাই, এক ঠেকে" : "Your crew. One thek."}</h1>
        <p>{t("tagline")}</p>
        <ul className="hero-features">
          <li>{t("welcome1Title")}</li>
          <li>{t("welcome2Title")}</li>
          <li>{t("welcome3Title")}</li>
        </ul>
        <Ronin />
      </section>

      <div className="signin-side">
      <h2 className="section-title">{t("signInTitle")}</h2>

      {step === "details" ? (
        <form className="form" onSubmit={next} noValidate>
          <label>
            {t("yourName")}
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          </label>
          {!IS_LIVE && <label>
            {t("phone")}
            <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
          </label>}
          <label>
            {lang === "bn" ? "জন্মের সাল" : "Year you were born"}
            <select className="field" value={born} onChange={(e) => setBorn(e.target.value)}>
              <option value="">{lang === "bn" ? "বেছে নাও" : "Choose"}</option>
              {Array.from({ length: 70 }, (_, i) => THIS_YEAR - 10 - i).map((y) => <option key={y} value={y}>{num(y)}</option>)}
            </select>
          </label>
          <div className="seg" role="group" aria-label={t("iAm")}>
            <button type="button" aria-pressed={role === "student"} onClick={() => setRole("student")}>{t("iAmStudent")}</button>
            <button type="button" aria-pressed={role === "teacher"} onClick={() => setRole("teacher")}>{t("iAmTeacher")}</button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-block" type="submit" disabled={busy}>{IS_LIVE ? (busy ? (lang === "bn" ? "খুলছে…" : "Joining…") : lang === "bn" ? "যোগ দাও" : "Join") : t("sendCode")}</button>
        </form>
      ) : (
        <form className="form" onSubmit={verify} noValidate>
          <label>
            {t("otp")}
            <span className="hint">{t("otpDemo")}</span>
            <input
              className="field"
              value={otp}
              onChange={(e) => setOtp(toAsciiDigits(e.target.value).replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              style={{ letterSpacing: ".3em", fontSize: 22 }}
            />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-block" type="submit">{t("verify")}</button>
        </form>
      )}
      </div>
    </main>
  );
}
