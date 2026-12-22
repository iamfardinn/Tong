import { useState } from "react";
import { Link } from "react-router-dom";
import { classLabel, useLang } from "../i18n";
import { useStore, sample } from "../data/store";
import { useEscape } from "./useEscape";

export function TopBar() {
  const { t, lang, setLang } = useLang();
  const { me, signOut } = useStore();
  const [menu, setMenu] = useState(false);
  const [sure, setSure] = useState(false);
  useEscape(() => setMenu(false), menu);
  const school = sample.schools.find((s) => s.id === me?.schoolId);

  return (
    <header className="topbar">
      <Link to="/" className="brand">Pora<i>Shona</i></Link>
      <span className="brand-rule" aria-hidden="true" />
      <span className="brand-sub">{school ? school.name[lang] : me?.name}</span>
      <span className="spacer" />
      <button className="lang-toggle" onClick={() => setLang(lang === "bn" ? "en" : "bn")} aria-label={t("language")}>
        {lang === "bn" ? "EN" : "বাং"}
      </button>
      <button className="me-btn" onClick={() => { setSure(false); setMenu(true); }} aria-label={me?.name} aria-haspopup="dialog">
        {me?.name.slice(0, 1)}
      </button>

      {menu && (
        <div className="sheet-backdrop" onClick={() => setMenu(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="me-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title" id="me-title">{me?.name}</h2>
            <div className="form">
              <p className="hint" style={{ margin: 0 }}>
                {school ? `${school.name[lang]}, ${classLabel(me?.className, lang)}` : t("noSchoolNote")}
              </p>
              <div className="seg" role="group" aria-label={t("language")}>
                <button aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>বাংলা</button>
                <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
              </div>
              <Link to="/profile" className="btn btn-block" onClick={() => setMenu(false)}>{lang === "bn" ? "আমার প্রোফাইল ও থিম" : "My profile & themes"}</Link>
              {sure && <p className="error" role="alert" style={{ margin: 0 }}>{t("signOutSure")}</p>}
              <button className="btn btn-ghost btn-block" onClick={() => (sure ? signOut() : setSure(true))}>{t("signOut")}</button>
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
