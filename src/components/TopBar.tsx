import { useState } from "react";
import { Link } from "react-router-dom";
import { classLabel, useLang } from "../i18n";
import { useStore, sample } from "../data/store";
import { useEscape } from "./useEscape";
import { Brand } from "./Brand";
import { useClassLabel } from "./ClassPicker";

export function TopBar() {
  const { t, lang, setLang } = useLang();
  const { me, signOut, studySynced } = useStore();
  const myClass = useClassLabel();
  const [menu, setMenu] = useState(false);
  const [sure, setSure] = useState(false);
  useEscape(() => setMenu(false), menu);
  const school = sample.schools.find((s) => s.id === me?.schoolId);

  return (
    <header className="topbar">
      <Link to="/" className="brand-link" aria-label="টং"><Brand /></Link>
      <span className="spacer" />
      {/* themes are easy to miss in the menu, so they get their own button */}
      <Link to="/profile" className="theme-btn" aria-label={lang === "bn" ? "থিম ও প্রোফাইল" : "Themes & profile"} title={lang === "bn" ? "থিম ও প্রোফাইল" : "Themes & profile"}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.400 0 2-1 2-2 0-1.500-1.500-1.800-1.500-3.200 0-1.200 1-1.800 2.200-1.800H17a4 4 0 0 0 4-4c0-3.900-4-7-9-7z" /><circle cx="7.500" cy="11" r="1.200" fill="currentColor" /><circle cx="10" cy="7" r="1.200" fill="currentColor" /><circle cx="15" cy="7.500" r="1.200" fill="currentColor" /></svg>
        <span>{lang === "bn" ? "থিম" : "Themes"}</span>
      </Link>
      <button className="lang-toggle" onClick={() => setLang(lang === "bn" ? "en" : "bn")} aria-label={t("language")}>
        {lang === "bn" ? "EN" : "বাং"}
      </button>
      <button className="me-btn" onClick={() => { setSure(false); setMenu(true); }} aria-label={me?.name} aria-haspopup="dialog">
        {me?.avatar || me?.name.slice(0, 1)}
      </button>

      {menu && (
        <div className="sheet-backdrop" onClick={() => setMenu(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="me-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title" id="me-title">{me?.name}</h2>
            <div className="form">
              <p className="hint" style={{ margin: 0 }}>
                {[
                  me?.role === "teacher" ? (lang === "bn" ? "শিক্ষক" : "Teacher") : lang === "bn" ? "শিক্ষার্থী" : "Student",
                  myClass(me?.classLevel, me?.group) || (school ? `${school.name[lang]}, ${classLabel(me?.className, lang)}` : ""),
                ].filter(Boolean).join(" · ")}
              </p>
              <div className="seg" role="group" aria-label={t("language")}>
                <button aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>বাংলা</button>
                <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
              </div>
              <Link to="/profile" className="btn btn-block" onClick={() => setMenu(false)}>{lang === "bn" ? "আমার প্রোফাইল ও থিম" : "My profile & themes"}</Link>
              {sure && <p className={studySynced ? "hint" : "error"} role="alert" style={{ margin: 0 }}>{studySynced ? (lang === "bn" ? "নিশ্চিত? আবার \"সাইন আউট\" চাপো। কিছুই মুছবে না, সব অনলাইনে রাখা আছে। আবার লগইন করলেই পাবে।" : "Sure? Tap Sign out again. Nothing is deleted: everything is saved online for when you log back in.") : t("signOutSure")}</p>}
              <button className="btn btn-ghost btn-block" onClick={() => (sure ? signOut() : setSure(true))}>{t("signOut")}</button>
              <small className="build-stamp">{lang === "bn" ? "ভার্সন" : "Version"} {__BUILD__}</small>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function OfflineBanner() {
  const { t } = useLang();
  const { online } = useStore();
  return online ? null : <p className="offline" role="status">{t("offlineBanner")}</p>;
}
