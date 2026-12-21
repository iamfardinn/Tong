import { useState, type FormEvent } from "react";
import { useLang, toAsciiDigits } from "../i18n";
import { useStore, sample } from "../data/store";
import { Mascot } from "../components/Mascot";
import { Kanji } from "../components/PageHead";
import fuji from "../assets/fuji.webp";
import { DuoScene, Petals } from "../components/Scene";

// Demo sign-in: a class code from sample data, any 11-digit 01… number and any
// 6-digit code. The real version sends the SMS code through Supabase phone auth.
export default function SignIn() {
  const { t, lang, setLang } = useLang();
  const { signIn } = useStore();
  const [mode, setMode] = useState<"school" | "independent">("school");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);

  const classInfo = sample.classCodes[code.trim().toUpperCase()];

  function next(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError(t("errName"));
    if (mode === "school" && !classInfo) return setError(t("errClassCode"));
    if (!/^01\d{9}$/.test(toAsciiDigits(phone).replace(/\D/g, ""))) return setError(t("errPhone"));
    setError(null);
    setStep("otp");
  }

  function verify(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) return setError(t("errOtp"));
    const teacher = mode === "school" && classInfo?.role === "teacher";
    signIn({
      id: teacher ? "rahman" : "me",
      name: name.trim(),
      role: teacher ? "teacher" : "student",
      schoolId: mode === "school" ? classInfo!.schoolId : null,
      className: mode === "school" ? classInfo!.className : undefined,
    });
  }

  return (
    <main className="app signin">
      <section className="signin-hero">
        <img className="hero-bg" src={fuji} alt="" width="1760" height="1100" />
        <Petals />
        <Kanji>学び舎</Kanji>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <span className="brand">PoraShona</span>
          <button className="lang-toggle" style={{ borderColor: "currentColor" }} onClick={() => setLang(lang === "bn" ? "en" : "bn")}>
            {lang === "bn" ? "EN" : "বাং"}
          </button>
        </div>
        <h1 className="display">{lang === "bn" ? "একসাথে পড়ি" : "Study together"}</h1>
        <p>{t("tagline")}</p>
        <ul className="hero-features">
          <li>{t("welcome1Title")}</li>
          <li>{t("welcome2Title")}</li>
          <li>{t("welcome3Title")}</li>
        </ul>
        {/* the buddies react: a wince when something is wrong, a think while waiting for the SMS */}
        <Mascot key={error ?? step} mood={error ? "oops" : step === "otp" ? "think" : "cheer"} size={118} className="hero-mascot hop" />
        <DuoScene oops={!!error} className="hero-duo" />
      </section>

      <div className="signin-side">
      <h2 className="section-title">{mode === "school" ? t("signInTitle") : t("joinWithoutSchool")}</h2>

      {step === "details" ? (
        <form className="form" onSubmit={next} noValidate>
          <label>
            {t("yourName")}
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          </label>
          {mode === "school" && (
            <label>
              {t("classCode")}
              <span className="hint">{t("classCodeHint")}. Demo: SHAPLA-9A. {t("teacherDemoCode")}</span>
              <input className="field" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" />
            </label>
          )}
          {mode === "independent" && <p className="hint" style={{ margin: 0 }}>{t("noSchoolNote")}</p>}
          <label>
            {t("phone")}
            <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-block" type="submit">{t("sendCode")}</button>
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setMode(mode === "school" ? "independent" : "school");
              setError(null);
            }}
          >
            {mode === "school" ? t("noSchool") : t("backToClassCode")}
          </button>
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
